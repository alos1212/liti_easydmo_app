import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table'
import {
  Check,
  KeyRound,
  PencilLine,
  Plus,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/hooks/use-auth'
import { useServiceAction } from '@/hooks/use-service-action'
import { hasAnyPermission, hasPermission } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { accessService } from '@/services/access/access-service'
import type {
  AccessPermission,
  AccessRole,
} from '@/services/access/types'
import { ApiError } from '@/services/http/api-client'

const ROLE_VIEW_PERMISSION = 'roles.view'
const ROLE_CREATE_PERMISSION = 'roles.create'
const ROLE_PERMISSION_UPDATE_PERMISSION = 'roles.permissions.update'
const PERMISSION_VIEW_PERMISSION = 'permissions.view'

type RoleFormState = {
  name: string
  description: string
}

type PermissionModuleGroup = {
  key: string
  label: string
  permissions: AccessPermission[]
}

const primaryCardClass = 'border-[color:var(--theme-primary)] bg-white shadow-sm'
const outlineButtonClass =
  'border-[color:var(--theme-primary)] text-[var(--theme-primary)] hover:bg-[var(--theme-primary-soft)]'
const primaryButtonClass = 'bg-[var(--theme-primary)] text-[var(--theme-primary-foreground)] hover:opacity-95'
const secondaryButtonClass = 'bg-[var(--theme-secondary)] text-[var(--theme-secondary-foreground)] hover:opacity-95'

export function RolesPage() {
  const { user, refreshSession } = useAuth()
  const t = content
  const [roles, setRoles] = useState<AccessRole[]>([])
  const [permissions, setPermissions] = useState<AccessPermission[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null)
  const [selectedPermissionNames, setSelectedPermissionNames] = useState<string[]>([])
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [roleForm, setRoleForm] = useState<RoleFormState>({
    name: '',
    description: '',
  })
  const [newRolePermissions, setNewRolePermissions] = useState<string[]>([])
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'name', desc: false },
  ])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const createRoleAction = useServiceAction(accessService.createRole)
  const syncPermissionsAction = useServiceAction(accessService.syncRolePermissions)

  const canViewRoles = hasPermission(user, ROLE_VIEW_PERMISSION)
  const canCreateRoles = hasPermission(user, ROLE_CREATE_PERMISSION)
  const canViewPermissions = hasPermission(user, PERMISSION_VIEW_PERMISSION)
  const canUpdateRolePermissions = hasPermission(user, ROLE_PERMISSION_UPDATE_PERMISSION)
  const hasManagementAccess = hasAnyPermission(user, [
    ROLE_VIEW_PERMISSION,
    ROLE_CREATE_PERMISSION,
    PERMISSION_VIEW_PERMISSION,
    ROLE_PERMISSION_UPDATE_PERMISSION,
  ])

  const permissionGroups = useMemo(
    () => groupPermissionsByModule(permissions),
    [permissions],
  )

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  )

  const editingRole = useMemo(
    () => roles.find((role) => role.id === editingRoleId) ?? null,
    [editingRoleId, roles],
  )

  const selectedRoleModules = useMemo(
    () => getRoleModules(selectedRole?.permissions ?? []),
    [selectedRole],
  )

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!hasManagementAccess) {
        setRoles([])
        setPermissions([])
        setSelectedRoleId(null)
        setEditingRoleId(null)
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setLoadError(null)

      try {
        const [nextRoles, nextPermissions] = await Promise.all([
          canViewRoles ? accessService.listRoles() : Promise.resolve([]),
          canViewPermissions ? accessService.listPermissions() : Promise.resolve([]),
        ])

        if (!isMounted) {
          return
        }

        setRoles(nextRoles)
        setPermissions(nextPermissions)
        setSelectedRoleId((currentRoleId) =>
          resolveNextRoleId(nextRoles, currentRoleId),
        )
      } catch (error) {
        if (isMounted) {
          setLoadError(resolveErrorMessage(error, t.messages.unexpected))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void bootstrap()

    return () => {
      isMounted = false
    }
  }, [canViewPermissions, canViewRoles, hasManagementAccess, t.messages.unexpected])

  async function refreshCatalog() {
    if (!hasManagementAccess) {
      return
    }

    setIsRefreshing(true)
    setLoadError(null)
    setSuccessMessage(null)

    try {
      const [nextRoles, nextPermissions] = await Promise.all([
        canViewRoles ? accessService.listRoles() : Promise.resolve([]),
        canViewPermissions ? accessService.listPermissions() : Promise.resolve([]),
      ])

      setRoles(nextRoles)
      setPermissions(nextPermissions)
      setSelectedRoleId((currentRoleId) =>
        resolveNextRoleId(nextRoles, currentRoleId),
      )
      setSuccessMessage(t.messages.catalogRefreshed)
    } catch (error) {
      setLoadError(resolveErrorMessage(error, t.messages.unexpected))
    } finally {
      setIsRefreshing(false)
    }
  }

  function handleCreateDialogChange(open: boolean) {
    setCreateDialogOpen(open)

    if (!open) {
      createRoleAction.clearError()
      setRoleForm({
        name: '',
        description: '',
      })
      setNewRolePermissions([])
    }
  }

  const openEditDialog = useCallback((role: AccessRole) => {
    setSelectedRoleId(role.id)
    setEditingRoleId(role.id)
    setSelectedPermissionNames(role.permissions.map((permission) => permission.name))
    syncPermissionsAction.clearError()
    setEditDialogOpen(true)
  }, [syncPermissionsAction])

  function handleEditDialogChange(open: boolean) {
    setEditDialogOpen(open)

    if (!open) {
      setEditingRoleId(null)
      setSelectedPermissionNames([])
      syncPermissionsAction.clearError()
    }
  }

  async function handleCreateRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canCreateRoles) {
      return
    }

    setSuccessMessage(null)

    const createdRole = await createRoleAction.execute({
      name: roleForm.name.trim(),
      description: roleForm.description.trim() || undefined,
      permissions: newRolePermissions,
    })

    if (!createdRole) {
      return
    }

    setRoles((currentRoles) => [...currentRoles, createdRole])
    setSelectedRoleId(createdRole.id)
    handleCreateDialogChange(false)
    setSuccessMessage(t.messages.roleCreated)
  }

  async function handleSavePermissions() {
    if (!editingRole || !canUpdateRolePermissions) {
      return
    }

    setSuccessMessage(null)

    const response = await syncPermissionsAction.execute(editingRole.id, {
      permissions: selectedPermissionNames,
    })

    if (!response) {
      return
    }

    setRoles((currentRoles) =>
      currentRoles.map((role) => {
        if (role.id !== editingRole.id) {
          return role
        }

        return {
          ...role,
          permissions: hydratePermissions(response.permissions, permissions, role.permissions),
        }
      }),
    )

    if (user?.roles.includes(editingRole.name)) {
      await refreshSession()
    }

    handleEditDialogChange(false)
    setSuccessMessage(t.messages.permissionsUpdated)
  }

  const columns = useMemo<ColumnDef<AccessRole>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t.table.role,
        cell: ({ row }) => {
          const role = row.original

          return (
            <div className="space-y-1">
              <p className="font-semibold text-[var(--theme-primary)]">{role.name}</p>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--theme-primary)]">
                {role.permissions.length} {t.table.permissionsAssigned}
              </p>
            </div>
          )
        },
      },
      {
        accessorKey: 'description',
        header: t.table.description,
        cell: ({ row }) => (
          <p className="max-w-md whitespace-normal text-sm leading-6 text-[#475569]">
            {row.original.description || t.notAvailable}
          </p>
        ),
      },
      {
        id: 'modules',
        header: t.table.modules,
        cell: ({ row }) => {
          const modules = getRoleModules(row.original.permissions)

          return (
            <div className="flex flex-wrap gap-2 whitespace-normal">
              {modules.length > 0 ? (
                modules.map((moduleName) => (
                  <ModuleBadge
                    key={moduleName}
                    label={moduleName}
                  />
                ))
              ) : (
                <span className="text-sm text-[#64748b]">{t.noPermissionsAssigned}</span>
              )}
            </div>
          )
        },
      },
      {
        id: 'action',
        header: '',
        cell: ({ row }) => {
          const role = row.original

          return (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className={outlineButtonClass}
                onClick={() => openEditDialog(role)}
                disabled={!canViewPermissions || !canUpdateRolePermissions}
              >
                <PencilLine className="size-4" />
                {t.table.edit}
              </Button>
            </div>
          )
        },
      },
    ],
    [canUpdateRolePermissions, canViewPermissions, openEditDialog, t],
  )

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: roles,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (!hasManagementAccess) {
    return (
      <AccessStateCard
        title={t.accessDeniedTitle}
        description={t.accessDeniedBody}
      />
    )
  }

  return (
    <>
      <div className="space-y-6">
        <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className={primaryCardClass}>
            <CardHeader className="space-y-3">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                {t.eyebrow}
              </p>
              <CardTitle className="text-3xl text-[var(--theme-primary)]">{t.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-6 text-[#475569]">
              <p>{t.description}</p>
              <div className="grid gap-3 md:grid-cols-3">
                <PermissionStateCard
                  title={t.permissionCards.viewRoles}
                  enabled={canViewRoles}
                  stateLabel={canViewRoles ? t.stateEnabled : t.stateLocked}
                />
                <PermissionStateCard
                  title={t.permissionCards.createRoles}
                  enabled={canCreateRoles}
                  stateLabel={canCreateRoles ? t.stateEnabled : t.stateLocked}
                />
                <PermissionStateCard
                  title={t.permissionCards.assignPermissions}
                  enabled={canUpdateRolePermissions}
                  stateLabel={canUpdateRolePermissions ? t.stateEnabled : t.stateLocked}
                />
              </div>
              {loadError ? (
                <StatusBanner
                  tone="error"
                  message={loadError}
                />
              ) : null}
              {successMessage ? (
                <StatusBanner
                  tone="success"
                  message={successMessage}
                />
              ) : null}
            </CardContent>
          </Card>

          <Card
            className="border-[color:var(--theme-primary)] bg-[var(--theme-primary)] text-[var(--theme-primary-foreground)] shadow-xl"
            style={{ boxShadow: '0 18px 40px var(--theme-primary-shadow)' }}
          >
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary-title)]">
                  {t.catalogTitle}
                </p>
                <CardTitle className="text-xl text-[var(--theme-primary-title)]">{t.catalogBody}</CardTitle>
              </div>
              <Button
                type="button"
                variant="outline"
                className="border-[color:var(--theme-secondary-border)] bg-white/5 text-[var(--theme-primary-foreground)] hover:bg-white/10"
                onClick={() => void refreshCatalog()}
                disabled={isRefreshing || isLoading}
              >
                <RefreshCcw className={cn('size-4', (isRefreshing || isLoading) && 'animate-spin')} />
                {t.refresh}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[color:color-mix(in_srgb,var(--theme-primary-foreground)_78%,transparent)]">
              <p>{t.catalogDescription}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <CatalogMetric
                  label={t.livePermissionsLabel}
                  value={String(permissions.length)}
                />
                <CatalogMetric
                  label={t.liveModulesLabel}
                  value={String(permissionGroups.length)}
                />
              </div>
              <p className="text-sm text-[color:color-mix(in_srgb,var(--theme-primary-foreground)_78%,transparent)]">
                {t.livePermissionsDescription}
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className={primaryCardClass}>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                  {t.tableSectionEyebrow}
                </p>
                <CardTitle className="text-xl text-[var(--theme-primary)]">{t.tableSectionTitle}</CardTitle>
              </div>
              <Button
                type="button"
                className={primaryButtonClass}
                onClick={() => setCreateDialogOpen(true)}
                disabled={!canCreateRoles}
              >
                <Plus className="size-4" />
                {t.openCreateAction}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {!canViewRoles ? (
                <InlineState
                  title={t.rolesLockedTitle}
                  description={t.rolesLockedBody}
                />
              ) : isLoading ? (
                <InlineState
                  title={t.loadingTitle}
                  description={t.loadingRoles}
                />
              ) : roles.length === 0 ? (
                <InlineState
                  title={t.emptyRolesTitle}
                  description={t.emptyRolesBody}
                />
              ) : (
                <Table>
                  <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow
                        key={headerGroup.id}
                        className="border-[color:var(--theme-primary-border)]"
                      >
                        {headerGroup.headers.map((header) => (
                          <TableHead
                            key={header.id}
                            className="text-[#475569]"
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.map((row) => {
                      const role = row.original
                      const isSelected = role.id === selectedRoleId

                      return (
                        <TableRow
                          key={row.id}
                          className={cn(
                            'cursor-pointer border-[color:var(--theme-primary-border)]',
                            isSelected && 'bg-[#ffffff] hover:bg-[#ffffff]',
                          )}
                          data-state={isSelected ? 'selected' : undefined}
                          onClick={() => setSelectedRoleId(role.id)}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell
                              key={cell.id}
                              className="whitespace-normal"
                            >
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </TableCell>
                          ))}
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card className={primaryCardClass}>
            <CardHeader className="space-y-2">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                {t.summaryEyebrow}
              </p>
              <CardTitle className="text-xl text-[var(--theme-primary)]">{t.summaryTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedRole ? (
                <InlineState
                  title={t.noRoleSelectedTitle}
                  description={t.noRoleSelectedBody}
                />
              ) : (
                <>
                  <div className="rounded-3xl border border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary)]">
                      {t.selectedRoleLabel}
                    </p>
                    <p className="mt-2 text-xl font-semibold text-[var(--theme-primary)]">
                      {selectedRole.name}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[#475569]">
                      {selectedRole.description || t.notAvailable}
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <CatalogMetric
                      label={t.summaryPermissionsLabel}
                      value={String(selectedRole.permissions.length)}
                      dark={false}
                    />
                    <CatalogMetric
                      label={t.summaryModulesLabel}
                      value={String(selectedRoleModules.length)}
                      dark={false}
                    />
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-medium text-[var(--theme-primary)]">{t.summaryModulesTitle}</p>
                    {selectedRoleModules.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedRoleModules.map((moduleName) => (
                          <ModuleBadge
                            key={moduleName}
                            label={moduleName}
                          />
                        ))}
                      </div>
                    ) : (
                      <InlineState
                        title={t.noPermissionsAssigned}
                        description={t.summaryModulesEmpty}
                      />
                    )}
                  </div>

                  <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
                    <p className="font-medium text-[var(--theme-primary)]">{t.editNoticeTitle}</p>
                    <p className="mt-1 text-sm leading-6 text-[#475569]">{t.editNoticeBody}</p>
                  </div>

                  <Button
                    type="button"
                    className={cn('w-full', secondaryButtonClass)}
                    onClick={() => openEditDialog(selectedRole)}
                    disabled={!canViewPermissions || !canUpdateRolePermissions}
                  >
                    <ShieldCheck className="size-4" />
                    {t.openEditAction}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <Dialog
        open={createDialogOpen}
        onOpenChange={handleCreateDialogChange}
      >
        <DialogContent className="max-w-6xl gap-0 overflow-hidden p-0">
          <form
            className="flex max-h-[85vh] flex-col"
            onSubmit={(event) => void handleCreateRole(event)}
          >
            <DialogHeader className="border-b border-[color:var(--theme-primary)] bg-[#ffffff] px-6 py-5">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                {t.createDialogEyebrow}
              </p>
              <DialogTitle>{t.createSectionTitle}</DialogTitle>
              <DialogDescription>{t.createDialogDescription}</DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 gap-0 xl:grid-cols-[0.95fr_1.05fr]">
              <div className="space-y-4 border-b border-[color:var(--theme-primary)] px-6 py-5 xl:border-r xl:border-b-0">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--theme-primary)]" htmlFor="role-name">
                    {t.roleNameLabel}
                  </label>
                  <Input
                    id="role-name"
                    value={roleForm.name}
                    onChange={(event) => {
                      createRoleAction.clearError()
                      setRoleForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }}
                    className="border-[color:var(--theme-primary)] bg-[#ffffff] text-[var(--theme-primary)]"
                    placeholder={t.roleNamePlaceholder}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--theme-primary)]" htmlFor="role-description">
                    {t.roleDescriptionLabel}
                  </label>
                  <textarea
                    id="role-description"
                    value={roleForm.description}
                    onChange={(event) => {
                      createRoleAction.clearError()
                      setRoleForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }}
                    rows={4}
                    className="w-full rounded-xl border border-[color:var(--theme-primary)] bg-[#ffffff] px-3 py-2 text-sm text-[var(--theme-primary)] outline-none transition focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary-border)]"
                    placeholder={t.roleDescriptionPlaceholder}
                  />
                </div>

                <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
                  <p className="font-medium text-[var(--theme-primary)]">{t.moduleGroupingTitle}</p>
                  <p className="mt-1 text-sm leading-6 text-[#475569]">{t.moduleGroupingBody}</p>
                </div>

                {createRoleAction.error ? (
                  <StatusBanner
                    tone="error"
                    message={createRoleAction.error}
                  />
                ) : null}
              </div>

              <div className="min-h-0 overflow-y-auto px-6 py-5">
                {canViewPermissions ? (
                  <PermissionModuleSelector
                    groups={permissionGroups}
                    selectedPermissions={newRolePermissions}
                    emptyMessage={t.emptyPermissionCatalog}
                    moduleLabel={t.moduleLabel}
                    selectAllLabel={t.selectAll}
                    clearLabel={t.clear}
                    onToggle={(permissionName) => {
                      createRoleAction.clearError()
                      setNewRolePermissions((current) =>
                        togglePermission(current, permissionName),
                      )
                    }}
                    onToggleModule={(permissionNames, mode) => {
                      createRoleAction.clearError()
                      setNewRolePermissions((current) =>
                        togglePermissionGroup(current, permissionNames, mode),
                      )
                    }}
                  />
                ) : (
                  <InlineState
                    title={t.permissionsLockedTitle}
                    description={t.permissionsLockedBody}
                  />
                )}
              </div>
            </div>

            <DialogFooter className="border-t border-[color:var(--theme-primary)] bg-white px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className={outlineButtonClass}
                onClick={() => handleCreateDialogChange(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="submit"
                className={primaryButtonClass}
                disabled={createRoleAction.isLoading}
              >
                <Plus className="size-4" />
                {t.createRoleAction}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editDialogOpen}
        onOpenChange={handleEditDialogChange}
      >
        <DialogContent className="max-w-6xl gap-0 overflow-hidden p-0">
          <div className="flex max-h-[85vh] flex-col">
            <DialogHeader className="border-b border-[color:var(--theme-primary)] bg-[#ffffff] px-6 py-5">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                {t.editDialogEyebrow}
              </p>
              <DialogTitle>{t.editDialogTitle}</DialogTitle>
              <DialogDescription>{t.editDialogDescription}</DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 gap-0 xl:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-4 border-b border-[color:var(--theme-primary)] px-6 py-5 xl:border-r xl:border-b-0">
                {!editingRole ? (
                  <InlineState
                    title={t.noRoleSelectedTitle}
                    description={t.noRoleSelectedBody}
                  />
                ) : (
                  <>
                    <div className="rounded-3xl border border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary)]">
                        {t.selectedRoleLabel}
                      </p>
                      <p className="mt-2 text-xl font-semibold text-[var(--theme-primary)]">
                        {editingRole.name}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#475569]">
                        {editingRole.description || t.notAvailable}
                      </p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <CatalogMetric
                        label={t.summaryPermissionsLabel}
                        value={String(selectedPermissionNames.length)}
                        dark={false}
                      />
                      <CatalogMetric
                        label={t.summaryModulesLabel}
                        value={String(getSelectedModuleCount(permissionGroups, selectedPermissionNames))}
                        dark={false}
                      />
                    </div>

                    <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
                      <p className="font-medium text-[var(--theme-primary)]">{t.editNoticeTitle}</p>
                      <p className="mt-1 text-sm leading-6 text-[#475569]">{t.editNoticeBody}</p>
                    </div>

                    {syncPermissionsAction.error ? (
                      <StatusBanner
                        tone="error"
                        message={syncPermissionsAction.error}
                      />
                    ) : null}
                  </>
                )}
              </div>

              <div className="min-h-0 overflow-y-auto px-6 py-5">
                {!canViewPermissions ? (
                  <InlineState
                    title={t.permissionsLockedTitle}
                    description={t.permissionsLockedBody}
                  />
                ) : (
                  <PermissionModuleSelector
                    groups={permissionGroups}
                    selectedPermissions={selectedPermissionNames}
                    emptyMessage={t.emptyPermissionCatalog}
                    moduleLabel={t.moduleLabel}
                    selectAllLabel={t.selectAll}
                    clearLabel={t.clear}
                    onToggle={(permissionName) => {
                      syncPermissionsAction.clearError()
                      setSelectedPermissionNames((current) =>
                        togglePermission(current, permissionName),
                      )
                    }}
                    onToggleModule={(permissionNames, mode) => {
                      syncPermissionsAction.clearError()
                      setSelectedPermissionNames((current) =>
                        togglePermissionGroup(current, permissionNames, mode),
                      )
                    }}
                  />
                )}
              </div>
            </div>

            <DialogFooter className="border-t border-[color:var(--theme-primary)] bg-white px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className={outlineButtonClass}
                onClick={() => handleEditDialogChange(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="button"
                className={secondaryButtonClass}
                disabled={syncPermissionsAction.isLoading || !canUpdateRolePermissions || !editingRole}
                onClick={() => void handleSavePermissions()}
              >
                <ShieldCheck className="size-4" />
                {t.savePermissionsAction}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function PermissionModuleSelector({
  groups,
  selectedPermissions,
  emptyMessage,
  moduleLabel,
  selectAllLabel,
  clearLabel,
  onToggle,
  onToggleModule,
}: {
  groups: PermissionModuleGroup[]
  selectedPermissions: string[]
  emptyMessage: string
  moduleLabel: string
  selectAllLabel: string
  clearLabel: string
  onToggle: (permissionName: string) => void
  onToggleModule: (permissionNames: string[], mode: 'add' | 'remove') => void
}) {
  if (groups.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4 text-sm text-[#64748b]">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const selectedCount = group.permissions.filter((permission) =>
          selectedPermissions.includes(permission.name),
        ).length

        return (
          <section
            key={group.key}
            className="rounded-3xl border border-[color:var(--theme-primary)] bg-[#ffffff]"
          >
            <div className="flex flex-col gap-3 border-b border-[color:var(--theme-primary-border)] px-4 py-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary)]">
                  {moduleLabel}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-[var(--theme-primary)]">{group.label}</h3>
                  <span className="rounded-full border border-[color:var(--theme-primary)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--theme-primary)]">
                    {selectedCount}/{group.permissions.length}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={outlineButtonClass}
                  onClick={() => onToggleModule(group.permissions.map((permission) => permission.name), 'add')}
                >
                  {selectAllLabel}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={outlineButtonClass}
                  onClick={() => onToggleModule(group.permissions.map((permission) => permission.name), 'remove')}
                >
                  {clearLabel}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 px-4 py-4 md:grid-cols-2">
              {group.permissions.map((permission) => {
                const isSelected = selectedPermissions.includes(permission.name)

                return (
                  <button
                    key={permission.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggle(permission.name)}
                    className={cn(
                      'flex w-full items-start justify-between gap-3 rounded-3xl border px-4 py-4 text-left transition',
                      isSelected
                        ? 'border-[color:var(--theme-primary)] bg-white ring-2 ring-[color:var(--theme-secondary-border)]'
                        : 'border-[color:var(--theme-primary)] bg-white hover:border-[color:var(--theme-primary)]',
                    )}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--theme-primary)]">{permission.name}</p>
                      <p className="text-sm leading-6 text-[#475569]">
                        {permission.description || formatPermissionName(permission.name)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border',
                        isSelected
                          ? 'border-[color:var(--theme-secondary)] bg-[var(--theme-secondary)] text-[var(--theme-secondary-foreground)]'
                          : 'border-[color:var(--theme-primary)] bg-white text-transparent',
                      )}
                    >
                      <Check className="size-3.5" />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function PermissionStateCard({
  title,
  enabled,
  stateLabel,
}: {
  title: string
  enabled: boolean
  stateLabel: string
}) {
  return (
    <div className="rounded-3xl border border-[color:var(--theme-primary)] bg-[#ffffff] px-4 py-4">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'flex size-9 items-center justify-center rounded-2xl',
            enabled
              ? 'bg-[var(--theme-secondary)] text-[var(--theme-secondary-foreground)]'
              : 'bg-[#e2e8f0] text-[#64748b]',
          )}
        >
          <KeyRound className="size-4" />
        </div>
        <div>
          <p className="font-medium text-[var(--theme-primary)]">{title}</p>
          <p className="text-sm text-[#475569]">{stateLabel}</p>
        </div>
      </div>
    </div>
  )
}

function CatalogMetric({
  label,
  value,
  dark = true,
}: {
  label: string
  value: string
  dark?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-3xl border px-4 py-4',
        dark
          ? 'border-[color:var(--theme-secondary-border)] bg-white/5'
          : 'border-[color:var(--theme-primary)] bg-[#ffffff]',
      )}
    >
      <p
        className={cn(
          'text-xs uppercase tracking-[0.2em]',
          dark ? 'text-[var(--theme-primary-title)]' : 'text-[var(--theme-primary)]',
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          'mt-2 text-xl font-semibold',
          dark ? 'text-[var(--theme-primary-title)]' : 'text-[var(--theme-primary)]',
        )}
      >
        {value}
      </p>
    </div>
  )
}

function ModuleBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-[color:var(--theme-primary)] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[var(--theme-primary)]">
      {label}
    </span>
  )
}

function InlineState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary)] bg-[var(--theme-primary-soft)] px-4 py-4">
      <p className="font-medium text-[var(--theme-primary)]">{title}</p>
      <p className="mt-1 text-sm leading-6 text-[#475569]">{description}</p>
    </div>
  )
}

function AccessStateCard({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Card className={primaryCardClass}>
      <CardHeader>
        <CardTitle className="text-2xl text-[var(--theme-primary)]">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="max-w-2xl text-sm leading-6 text-[#475569]">{description}</p>
      </CardContent>
    </Card>
  )
}

function StatusBanner({
  tone,
  message,
}: {
  tone: 'success' | 'error'
  message: string
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border px-4 py-3 text-sm',
        tone === 'success'
          ? 'border-[color:var(--theme-secondary-border)] bg-[var(--theme-secondary-soft)] text-[var(--theme-primary)]'
          : 'border-[#e7b4b4] bg-[#fff1f1] text-[#9f2c2c]',
      )}
    >
      {message}
    </div>
  )
}

function resolveNextRoleId(roles: AccessRole[], currentRoleId: number | null) {
  if (currentRoleId && roles.some((role) => role.id === currentRoleId)) {
    return currentRoleId
  }

  return roles[0]?.id ?? null
}

function togglePermission(currentPermissions: string[], permissionName: string) {
  return currentPermissions.includes(permissionName)
    ? currentPermissions.filter((currentPermission) => currentPermission !== permissionName)
    : [...currentPermissions, permissionName]
}

function togglePermissionGroup(
  currentPermissions: string[],
  permissionNames: string[],
  mode: 'add' | 'remove',
) {
  if (mode === 'remove') {
    return currentPermissions.filter((permissionName) => !permissionNames.includes(permissionName))
  }

  return Array.from(new Set([...currentPermissions, ...permissionNames]))
}

function hydratePermissions(
  permissionNames: string[],
  catalog: AccessPermission[],
  fallbackPermissions: AccessPermission[],
) {
  return permissionNames.map((permissionName) => {
    const catalogPermission = catalog.find((permission) => permission.name === permissionName)

    if (catalogPermission) {
      return catalogPermission
    }

    return (
      fallbackPermissions.find((permission) => permission.name === permissionName) ?? {
        id: Number.NaN,
        name: permissionName,
        description: null,
      }
    )
  })
}

function groupPermissionsByModule(permissions: AccessPermission[]): PermissionModuleGroup[] {
  const modules = new Map<string, AccessPermission[]>()

  permissions.forEach((permission) => {
    const moduleKey = getPermissionModuleKey(permission.name)
    const currentModulePermissions = modules.get(moduleKey) ?? []
    currentModulePermissions.push(permission)
    modules.set(moduleKey, currentModulePermissions)
  })

  return Array.from(modules.entries())
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .map(([key, modulePermissions]) => ({
      key,
      label: formatModuleLabel(key),
      permissions: [...modulePermissions].sort((left, right) => left.name.localeCompare(right.name)),
    }))
}

function getRoleModules(permissions: AccessPermission[]) {
  return Array.from(
    new Set(permissions.map((permission) => formatModuleLabel(getPermissionModuleKey(permission.name)))),
  ).sort((left, right) => left.localeCompare(right))
}

function getSelectedModuleCount(
  groups: PermissionModuleGroup[],
  selectedPermissions: string[],
) {
  return groups.filter((group) =>
    group.permissions.some((permission) => selectedPermissions.includes(permission.name)),
  ).length
}

function getPermissionModuleKey(permissionName: string) {
  const [moduleKey] = permissionName.split('.')

  return moduleKey || 'general'
}

function formatModuleLabel(moduleKey: string) {
  return moduleKey
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function formatPermissionName(permissionName: string) {
  return permissionName
    .split('.')
    .map((segment) =>
      segment
        .split(/[_-]/)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' '),
    )
    .join(' / ')
}

function resolveErrorMessage(error: unknown, fallbackMessage: string) {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return fallbackMessage
}

const content = {
  eyebrow: 'Configuracion / Roles',
  title: 'Roles y asignacion de permisos',
  description:
    'Categoriza permisos por modulo y gestiona la creacion del rol o la edicion de permisos desde popups puntuales en lugar de formularios largos en la pagina.',
  catalogTitle: 'Catalogo de autorizacion',
  catalogBody: 'Estructura activa de acceso',
  catalogDescription:
    'El catalogo de permisos se agrupa por prefijo de modulo para que las futuras areas sigan siendo legibles cuando la plataforma crezca.',
  livePermissionsLabel: 'Permisos disponibles',
  liveModulesLabel: 'Modulos detectados',
  livePermissionsDescription:
    'Esta vista lee el catalogo del backend y organiza cada permiso bajo su modulo correspondiente.',
  refresh: 'Actualizar',
  tableSectionEyebrow: 'Autorizacion / Roles',
  tableSectionTitle: 'Catalogo actual de roles',
  summaryEyebrow: 'Autorizacion / Resumen',
  summaryTitle: 'Resumen del rol seleccionado',
  createSectionTitle: 'Crear un nuevo rol',
  createDialogEyebrow: 'Autorizacion / Crear rol',
  createDialogDescription:
    'Define el perfil del rol y asigna sus permisos iniciales por modulo desde un solo popup.',
  editDialogEyebrow: 'Autorizacion / Editar permisos',
  editDialogTitle: 'Editar permisos asignados',
  editDialogDescription:
    'Ajusta el mapa de permisos del rol seleccionado por modulo sin salir de la seccion de roles.',
  roleNameLabel: 'Nombre del rol',
  roleNamePlaceholder: 'operations_manager',
  roleDescriptionLabel: 'Descripcion',
  roleDescriptionPlaceholder: 'Acceso operativo para gerentes que supervisan flujos internos.',
  selectedRoleLabel: 'Rol seleccionado',
  summaryPermissionsLabel: 'Permisos asignados',
  summaryModulesLabel: 'Modulos cubiertos',
  summaryModulesTitle: 'Cobertura por modulo',
  summaryModulesEmpty: 'Este rol todavia no tiene permisos asignados en ningun modulo.',
  moduleGroupingTitle: 'Agrupacion por modulo',
  moduleGroupingBody:
    'Los permisos se agrupan automaticamente por su prefijo de modulo, por ejemplo roles.*, users.* o finance.*.',
  editNoticeTitle: 'Alcance actual del backend',
  editNoticeBody:
    'El backend ya soporta crear roles y actualizar permisos asignados. Editar el nombre o la descripcion del rol todavia requiere un endpoint dedicado.',
  noRoleSelectedTitle: 'Selecciona un rol',
  noRoleSelectedBody: 'Elige un rol de la tabla para revisar su cobertura por modulo o editar sus permisos.',
  createLockedTitle: 'La creacion de roles esta bloqueada',
  createLockedBody: 'Esta cuenta necesita el permiso roles.create para crear nuevos roles.',
  rolesLockedTitle: 'Listado de roles no disponible',
  rolesLockedBody: 'Esta cuenta necesita el permiso roles.view para leer el catalogo de roles.',
  permissionsLockedTitle: 'Catalogo de permisos no disponible',
  permissionsLockedBody: 'Esta cuenta necesita el permiso permissions.view para leer el catalogo de permisos.',
  accessDeniedTitle: 'Acceso denegado',
  accessDeniedBody:
    'Esta seccion requiere al menos un permiso de autorizacion relacionado con roles o permisos.',
  loadingTitle: 'Cargando datos de autorizacion',
  loadingRoles: 'Leyendo roles y permisos desde la capa de servicios del backend.',
  emptyRolesTitle: 'Todavia no hay roles',
  emptyRolesBody: 'Abre el popup de creacion para registrar el primer rol.',
  emptyPermissionCatalog: 'No hay permisos disponibles en el catalogo actual.',
  notAvailable: 'No hay descripcion disponible.',
  noPermissionsAssigned: 'No tiene permisos asignados.',
  moduleLabel: 'Modulo',
  selectAll: 'Seleccionar todo',
  clear: 'Limpiar',
  cancel: 'Cancelar',
  openCreateAction: 'Crear rol',
  openEditAction: 'Editar permisos',
  createRoleAction: 'Crear rol',
  savePermissionsAction: 'Guardar permisos asignados',
  stateEnabled: 'Activo',
  stateLocked: 'Bloqueado',
  permissionCards: {
    viewRoles: 'Ver roles',
    createRoles: 'Crear roles',
    assignPermissions: 'Asignar permisos',
  },
  table: {
    role: 'Rol',
    description: 'Descripcion',
    modules: 'Modulos',
    permissionsAssigned: 'asignados',
    edit: 'Editar',
  },
  messages: {
    roleCreated: 'Rol creado correctamente.',
    permissionsUpdated: 'Permisos del rol actualizados correctamente.',
    catalogRefreshed: 'Catalogo de autorizacion actualizado.',
    unexpected: 'Ocurrio un error inesperado. Intenta de nuevo.',
  },
} as const
