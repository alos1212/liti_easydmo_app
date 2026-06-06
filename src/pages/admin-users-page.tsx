import {
  type Dispatch,
  type FormEvent,
  type PropsWithChildren,
  type SetStateAction,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Building2,
  Mail,
  PencilLine,
  Plus,
  RefreshCcw,
  ShieldCheck,
  UserRound,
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
  AccessRole,
  DmoRecord,
  ManagedUser,
} from '@/services/access/types'
import { ApiError } from '@/services/http/api-client'

const USER_VIEW_PERMISSION = 'users.view'
const USER_CREATE_PERMISSION = 'users.create'
const USER_UPDATE_PERMISSION = 'users.update'
const ROLE_VIEW_PERMISSION = 'roles.view'
const DMO_VIEW_PERMISSION = 'dmos.view'

type UserFormState = {
  name: string
  username: string
  email: string
  password: string
  password_confirmation: string
  roles: string[]
  dmo_id: string
}

export function AdminUsersPage() {
  const { user, refreshSession } = useAuth()
  const t = content
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [roles, setRoles] = useState<AccessRole[]>([])
  const [dmos, setDmos] = useState<DmoRecord[]>([])
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [editingUserId, setEditingUserId] = useState<number | null>(null)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [formState, setFormState] = useState<UserFormState>(createEmptyUserForm())
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const createUserAction = useServiceAction(accessService.createAdminUser)
  const updateUserAction = useServiceAction(accessService.updateAdminUser)

  const canViewUsers = hasPermission(user, USER_VIEW_PERMISSION)
  const canCreateUsers = hasPermission(user, USER_CREATE_PERMISSION)
  const canUpdateUsers = hasPermission(user, USER_UPDATE_PERMISSION)
  const canViewRoles = hasPermission(user, ROLE_VIEW_PERMISSION)
  const canViewDmos = hasPermission(user, DMO_VIEW_PERMISSION)
  const hasManagementAccess = hasAnyPermission(user, [
    USER_VIEW_PERMISSION,
    USER_CREATE_PERMISSION,
    USER_UPDATE_PERMISSION,
  ])

  const selectedUser = useMemo(
    () => users.find((candidate) => candidate.id === selectedUserId) ?? null,
    [users, selectedUserId],
  )

  const editingUser = useMemo(
    () => users.find((candidate) => candidate.id === editingUserId) ?? null,
    [editingUserId, users],
  )

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!hasManagementAccess) {
        setUsers([])
        setRoles([])
        setDmos([])
        setSelectedUserId(null)
        setIsLoading(false)
        return
      }

      if (!canViewUsers) {
        setUsers([])
        setRoles([])
        setDmos([])
        setSelectedUserId(null)
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setLoadError(null)

      try {
        const [nextUsers, nextRoles, nextDmos] = await Promise.all([
          accessService.listAdminUsers(),
          canViewRoles ? accessService.listRoles() : Promise.resolve([]),
          canViewDmos ? accessService.listDmos() : Promise.resolve([]),
        ])

        if (!isMounted) {
          return
        }

        setUsers(nextUsers)
        setRoles(nextRoles)
        setDmos(nextDmos)
        setSelectedUserId((currentId) => resolveNextUserId(nextUsers, currentId))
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
  }, [canViewDmos, canViewRoles, canViewUsers, hasManagementAccess, t.messages.unexpected])

  async function refreshCatalog() {
    if (!canViewUsers) {
      return
    }

    setIsRefreshing(true)
    setLoadError(null)
    setSuccessMessage(null)

    try {
      const [nextUsers, nextRoles, nextDmos] = await Promise.all([
        accessService.listAdminUsers(),
        canViewRoles ? accessService.listRoles() : Promise.resolve([]),
        canViewDmos ? accessService.listDmos() : Promise.resolve([]),
      ])

      setUsers(nextUsers)
      setRoles(nextRoles)
      setDmos(nextDmos)
      setSelectedUserId((currentId) => resolveNextUserId(nextUsers, currentId))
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
      createUserAction.clearError()
      setFormState(createEmptyUserForm())
    }
  }

  function handleEditDialogChange(open: boolean) {
    setEditDialogOpen(open)

    if (!open) {
      updateUserAction.clearError()
      setEditingUserId(null)
      setFormState(createEmptyUserForm())
    }
  }

  function openEditDialog(targetUser: ManagedUser) {
    setEditingUserId(targetUser.id)
    setSelectedUserId(targetUser.id)
    setFormState({
      name: targetUser.name,
      username: targetUser.username,
      email: targetUser.email,
      password: '',
      password_confirmation: '',
      roles: targetUser.roles,
      dmo_id: targetUser.dmo ? String(targetUser.dmo.id) : '',
    })
    updateUserAction.clearError()
    setEditDialogOpen(true)
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canCreateUsers) {
      return
    }

    setSuccessMessage(null)

    const createdUser = await createUserAction.execute(toCreateUserPayload(formState))

    if (!createdUser) {
      return
    }

    const nextUsers = sortUsers([...users, createdUser])
    setUsers(nextUsers)
    setSelectedUserId(createdUser.id)
    handleCreateDialogChange(false)
    setSuccessMessage(t.messages.created)
  }

  async function handleUpdateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editingUser || !canUpdateUsers) {
      return
    }

    setSuccessMessage(null)

    const updatedUser = await updateUserAction.execute(editingUser.id, toUpdateUserPayload(formState))

    if (!updatedUser) {
      return
    }

    const nextUsers = sortUsers(
      users.map((currentUser) => (currentUser.id === updatedUser.id ? updatedUser : currentUser)),
    )

    setUsers(nextUsers)
    setSelectedUserId(updatedUser.id)

    if (user?.id === updatedUser.id) {
      await refreshSession()
    }

    handleEditDialogChange(false)
    setSuccessMessage(t.messages.updated)
  }

  if (!hasManagementAccess) {
    return (
      <SettingsStateCard
        title={t.accessDeniedTitle}
        description={t.accessDeniedBody}
      />
    )
  }

  return (
    <>
      <div className="space-y-6">
        <section className="grid gap-4 xl:grid-cols-[1.12fr_0.88fr]">
          <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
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
                  title={t.permissionCards.view}
                  enabled={canViewUsers}
                  stateLabel={canViewUsers ? t.enabled : t.locked}
                />
                <PermissionStateCard
                  title={t.permissionCards.create}
                  enabled={canCreateUsers}
                  stateLabel={canCreateUsers ? t.enabled : t.locked}
                />
                <PermissionStateCard
                  title={t.permissionCards.update}
                  enabled={canUpdateUsers}
                  stateLabel={canUpdateUsers ? t.enabled : t.locked}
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
            className="text-white shadow-xl"
            style={{
              borderColor: 'var(--theme-primary)',
              backgroundColor: 'var(--theme-primary)',
              boxShadow: '0 20px 45px var(--theme-primary-shadow)',
            }}
          >
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary-title)]">
                  {t.catalogTitle}
                </p>
                <CardTitle className="text-xl text-[var(--theme-primary-title)]">{t.catalogSubtitle}</CardTitle>
              </div>
              <Button
                type="button"
                variant="outline"
                className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                onClick={() => void refreshCatalog()}
                disabled={isRefreshing || isLoading || !canViewUsers}
              >
                <RefreshCcw className={cn('size-4', (isRefreshing || isLoading) && 'animate-spin')} />
                {t.refresh}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-300">
              <p>{t.catalogDescription}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <MetricCard
                  label={t.metrics.totalUsers}
                  value={String(users.length)}
                  dark
                />
                <MetricCard
                  label={t.metrics.totalDmos}
                  value={String(dmos.length)}
                  dark
                />
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/6 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary-title)]">
                  {t.availableRolesLabel}
                </p>
                <p className="mt-2 text-base font-medium text-[var(--theme-primary-title)]">
                  {roles.length > 0 ? roles.map((role) => role.name).join(', ') : t.noRolesLoaded}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.18fr_0.82fr]">
          <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                  {t.tableEyebrow}
                </p>
                <CardTitle className="text-xl text-[var(--theme-primary)]">{t.tableTitle}</CardTitle>
              </div>
              <Button
                type="button"
                className="text-white"
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary-foreground)',
                }}
                onClick={() => handleCreateDialogChange(true)}
                disabled={!canCreateUsers}
              >
                <Plus className="size-4" />
                {t.createAction}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {!canViewUsers ? (
                <InlineState
                  title={t.lockedTableTitle}
                  description={t.lockedTableBody}
                />
              ) : isLoading ? (
                <InlineState
                  title={t.loadingTitle}
                  description={t.loadingBody}
                />
              ) : users.length === 0 ? (
                <InlineState
                  title={t.emptyTitle}
                  description={t.emptyBody}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#d8e1f3]">
                      <TableHead className="text-[#475569]">{t.columns.user}</TableHead>
                      <TableHead className="text-[#475569]">{t.columns.email}</TableHead>
                      <TableHead className="text-[#475569]">{t.columns.dmo}</TableHead>
                      <TableHead className="text-[#475569]">{t.columns.roles}</TableHead>
                      <TableHead className="text-right text-[#475569]">{t.columns.action}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((managedUser) => {
                      const isSelected = managedUser.id === selectedUserId

                      return (
                        <TableRow
                          key={managedUser.id}
                          className={cn(
                            'cursor-pointer border-[#e3ebf7]',
                            isSelected && 'bg-[var(--theme-primary-soft)]',
                          )}
                          onClick={() => setSelectedUserId(managedUser.id)}
                        >
                          <TableCell className="whitespace-normal">
                            <div className="space-y-1">
                              <p className="font-semibold text-[var(--theme-primary)]">{managedUser.name}</p>
                              <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">
                                @{managedUser.username}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-normal text-sm text-[#475569]">
                            {managedUser.email}
                          </TableCell>
                          <TableCell className="whitespace-normal text-sm text-[#475569]">
                            {managedUser.dmo?.name || t.unassignedDmo}
                          </TableCell>
                          <TableCell className="whitespace-normal">
                            <div className="flex flex-wrap gap-2">
                              {managedUser.roles.map((roleName) => (
                                <RoleBadge
                                  key={`${managedUser.id}-${roleName}`}
                                  label={roleName}
                                />
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                              onClick={(event) => {
                                event.stopPropagation()
                                openEditDialog(managedUser)
                              }}
                              disabled={!canUpdateUsers}
                            >
                              <PencilLine className="size-4" />
                              {t.editAction}
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
            <CardHeader className="space-y-2">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[var(--theme-primary)]">
                {t.previewEyebrow}
              </p>
              <CardTitle className="text-xl text-[var(--theme-primary)]">{t.previewTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedUser ? (
                <InlineState
                  title={t.noSelectionTitle}
                  description={t.noSelectionBody}
                />
              ) : (
                <>
                  <div className="rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary)]">
                      {t.summaryLabels.user}
                    </p>
                    <p className="mt-2 text-xl font-semibold text-[var(--theme-primary)]">
                      {selectedUser.name}
                    </p>
                    <p className="mt-1 text-sm text-[#475569]">@{selectedUser.username}</p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <MetricCard
                      label={t.metrics.roles}
                      value={String(selectedUser.roles.length)}
                    />
                    <MetricCard
                      label={t.metrics.permissions}
                      value={String(selectedUser.permissions.length)}
                    />
                  </div>

                  <div className="space-y-3 rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4">
                    <DetailRow
                      icon={Mail}
                      label={t.summaryLabels.email}
                      value={selectedUser.email}
                    />
                    <DetailRow
                      icon={Building2}
                      label={t.summaryLabels.dmo}
                      value={selectedUser.dmo?.name || t.unassignedDmo}
                    />
                    <DetailRow
                      icon={ShieldCheck}
                      label={t.summaryLabels.roles}
                      value={selectedUser.roles.join(', ') || t.noRolesLoaded}
                    />
                  </div>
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
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t.createDialogTitle}</DialogTitle>
            <DialogDescription>{t.createDialogDescription}</DialogDescription>
          </DialogHeader>

          <form
            className="space-y-6"
            onSubmit={(event) => void handleCreateUser(event)}
          >
            <AdminUserFormFields
              state={formState}
              onChange={setFormState}
              roles={roles}
              dmos={dmos}
              requirePassword
            />

            {createUserAction.error ? (
              <StatusBanner
                tone="error"
                message={createUserAction.error}
              />
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                onClick={() => handleCreateDialogChange(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="submit"
                disabled={createUserAction.isLoading}
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary-foreground)',
                }}
              >
                {createUserAction.isLoading ? t.saving : t.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editDialogOpen}
        onOpenChange={handleEditDialogChange}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t.editDialogTitle}</DialogTitle>
            <DialogDescription>{t.editDialogDescription}</DialogDescription>
          </DialogHeader>

          <form
            className="space-y-6"
            onSubmit={(event) => void handleUpdateUser(event)}
          >
            <AdminUserFormFields
              state={formState}
              onChange={setFormState}
              roles={roles}
              dmos={dmos}
              requirePassword={false}
            />

            {updateUserAction.error ? (
              <StatusBanner
                tone="error"
                message={updateUserAction.error}
              />
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                onClick={() => handleEditDialogChange(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="submit"
                disabled={updateUserAction.isLoading}
                style={{
                  backgroundColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary-foreground)',
                }}
              >
                {updateUserAction.isLoading ? t.saving : t.update}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

type AdminUserFormFieldsProps = {
  state: UserFormState
  onChange: Dispatch<SetStateAction<UserFormState>>
  roles: AccessRole[]
  dmos: DmoRecord[]
  requirePassword: boolean
}

function AdminUserFormFields({
  state,
  onChange,
  roles,
  dmos,
  requirePassword,
}: AdminUserFormFieldsProps) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <FieldBlock label={content.form.name}>
          <Input
            value={state.name}
            onChange={(event) => onChange((current) => ({ ...current, name: event.target.value }))}
            required
            className="border-[#cbd5e1]"
          />
        </FieldBlock>

        <FieldBlock label={content.form.username}>
          <Input
            value={state.username}
            onChange={(event) => onChange((current) => ({ ...current, username: event.target.value }))}
            required
            className="border-[#cbd5e1]"
          />
        </FieldBlock>

        <FieldBlock label={content.form.email}>
          <Input
            type="email"
            value={state.email}
            onChange={(event) => onChange((current) => ({ ...current, email: event.target.value }))}
            required
            className="border-[#cbd5e1]"
          />
        </FieldBlock>

        <FieldBlock label={content.form.dmo}>
          <select
            value={state.dmo_id}
            onChange={(event) => onChange((current) => ({ ...current, dmo_id: event.target.value }))}
            className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
          >
            <option value="">{content.form.noDmo}</option>
            {dmos.map((dmo) => (
              <option
                key={dmo.id}
                value={String(dmo.id)}
              >
                {dmo.name}
              </option>
            ))}
          </select>
        </FieldBlock>

        <FieldBlock label={requirePassword ? content.form.password : content.form.passwordOptional}>
          <Input
            type="password"
            value={state.password}
            onChange={(event) => onChange((current) => ({ ...current, password: event.target.value }))}
            required={requirePassword}
            className="border-[#cbd5e1]"
          />
        </FieldBlock>

        <FieldBlock label={requirePassword ? content.form.passwordConfirmation : content.form.passwordConfirmationOptional}>
          <Input
            type="password"
            value={state.password_confirmation}
            onChange={(event) => onChange((current) => ({
              ...current,
              password_confirmation: event.target.value,
            }))}
            required={requirePassword}
            className="border-[#cbd5e1]"
          />
        </FieldBlock>
      </div>

      <div className="grid gap-2">
        <p className="text-sm font-medium text-[var(--theme-primary)]">{content.form.roles}</p>
        <div className="grid gap-3 rounded-3xl border border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-4 py-4 md:grid-cols-2">
          {roles.length > 0 ? (
            roles.map((role) => (
              <label
                key={role.id}
                className="flex items-start gap-3 rounded-2xl border border-white/60 bg-white px-3 py-3 text-sm text-[#475569]"
              >
                <input
                  type="checkbox"
                  checked={state.roles.includes(role.name)}
                  onChange={(event) => onChange((current) => ({
                    ...current,
                    roles: toggleRole(current.roles, role.name, event.target.checked),
                  }))}
                />
                <span>
                  <span className="block font-medium text-[var(--theme-primary)]">{role.name}</span>
                  <span className="mt-1 block text-xs leading-5 text-[#64748b]">
                    {role.description || content.noRoleDescription}
                  </span>
                </span>
              </label>
            ))
          ) : (
            <p className="text-sm text-[#475569]">{content.noRolesLoaded}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function FieldBlock({
  label,
  children,
}: PropsWithChildren<{ label: string }>) {
  return (
    <label className="grid gap-2 text-sm font-medium text-[var(--theme-primary)]">
      <span>{label}</span>
      {children}
    </label>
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
    <div className="rounded-3xl border border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-4 py-4">
      <p className="text-sm font-medium text-[var(--theme-primary)]">{title}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[#64748b]">
        {stateLabel}
      </p>
      <div
        className="mt-3 h-2 rounded-full"
        style={{ backgroundColor: enabled ? 'var(--theme-secondary)' : '#cbd5e1' }}
      />
    </div>
  )
}

function SettingsStateCard({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[var(--theme-primary)]">{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm leading-6 text-[#475569]">
        {description}
      </CardContent>
    </Card>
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
    <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-4 py-5">
      <p className="font-medium text-[var(--theme-primary)]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[#475569]">{description}</p>
    </div>
  )
}

function StatusBanner({
  tone,
  message,
}: {
  tone: 'error' | 'success'
  message: string
}) {
  const isError = tone === 'error'

  return (
    <div
      className="rounded-2xl border px-4 py-3 text-sm"
      style={{
        borderColor: isError ? 'rgba(220, 38, 38, 0.18)' : 'var(--theme-secondary-border)',
        backgroundColor: isError ? 'rgba(220, 38, 38, 0.06)' : 'var(--theme-secondary-soft)',
        color: isError ? '#991b1b' : 'var(--theme-primary)',
      }}
    >
      {message}
    </div>
  )
}

function MetricCard({
  label,
  value,
  dark = false,
}: {
  label: string
  value: string
  dark?: boolean
}) {
  return (
    <div
      className="rounded-3xl border px-4 py-4"
      style={{
        borderColor: dark ? 'rgba(255, 255, 255, 0.12)' : 'var(--theme-primary-border)',
        backgroundColor: dark ? 'rgba(255, 255, 255, 0.05)' : 'white',
      }}
    >
      <p className={cn('text-xs uppercase tracking-[0.18em]', dark ? 'text-slate-300' : 'text-[#64748b]')}>
        {label}
      </p>
      <p className={cn('mt-2 text-lg font-semibold', dark ? 'text-white' : 'text-[var(--theme-primary)]')}>
        {value}
      </p>
    </div>
  )
}

function RoleBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-3 py-1 text-xs font-medium text-[var(--theme-primary)]">
      {label}
    </span>
  )
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserRound
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-9 items-center justify-center rounded-2xl bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
        <Icon className="size-4" />
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
        <p className="mt-1 text-sm leading-6 text-[#475569]">{value}</p>
      </div>
    </div>
  )
}

function createEmptyUserForm(): UserFormState {
  return {
    name: '',
    username: '',
    email: '',
    password: '',
    password_confirmation: '',
    roles: [],
    dmo_id: '',
  }
}

function toCreateUserPayload(formState: UserFormState) {
  return {
    name: formState.name.trim(),
    username: formState.username.trim(),
    email: formState.email.trim(),
    password: formState.password,
    password_confirmation: formState.password_confirmation,
    roles: formState.roles,
    dmo_id: formState.dmo_id ? Number(formState.dmo_id) : null,
  }
}

function toUpdateUserPayload(formState: UserFormState) {
  const payload = {
    name: formState.name.trim(),
    username: formState.username.trim(),
    email: formState.email.trim(),
    roles: formState.roles,
    dmo_id: formState.dmo_id ? Number(formState.dmo_id) : null,
  } as {
    name: string
    username: string
    email: string
    roles: string[]
    dmo_id: number | null
    password?: string
    password_confirmation?: string
  }

  if (formState.password.trim()) {
    payload.password = formState.password
    payload.password_confirmation = formState.password_confirmation
  }

  return payload
}

function toggleRole(currentRoles: string[], roleName: string, checked: boolean) {
  if (checked) {
    return currentRoles.includes(roleName) ? currentRoles : [...currentRoles, roleName]
  }

  return currentRoles.filter((currentRole) => currentRole !== roleName)
}

function sortUsers(users: ManagedUser[]) {
  return [...users].sort((left, right) => left.name.localeCompare(right.name, 'es'))
}

function resolveNextUserId(users: ManagedUser[], currentId: number | null) {
  if (currentId && users.some((candidate) => candidate.id === currentId)) {
    return currentId
  }

  return users[0]?.id ?? null
}

function resolveErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return fallback
}

const content = {
  eyebrow: 'Configuracion / Administradores',
  title: 'Gestion de usuarios administrativos',
  description:
    'Crea usuarios, asigna roles operativos y define a que DMO pertenece cada persona para controlar branding, permisos y contexto institucional.',
  catalogTitle: 'Cobertura actual',
  catalogSubtitle: 'Usuarios, roles y DMO disponibles para asignacion.',
  catalogDescription:
    'Esta vista centraliza la creacion de usuarios administrativos y su vinculacion directa con el DMO correspondiente.',
  refresh: 'Actualizar',
  createAction: 'Nuevo usuario',
  editAction: 'Editar',
  enabled: 'Habilitado',
  locked: 'Bloqueado',
  loadingTitle: 'Cargando usuarios',
  loadingBody: 'Se esta consultando el catalogo de administradores y sus asignaciones.',
  emptyTitle: 'Sin usuarios administrativos',
  emptyBody: 'Crea el primer usuario para empezar a asignar roles y DMO.',
  lockedTableTitle: 'Listado no disponible',
  lockedTableBody: 'Tu perfil no tiene permiso para consultar usuarios administrativos.',
  noSelectionTitle: 'Sin seleccion',
  noSelectionBody: 'Selecciona un usuario para revisar sus roles y el DMO asociado.',
  unassignedDmo: 'Sin DMO asignado',
  noRolesLoaded: 'No hay roles cargados.',
  noRoleDescription: 'Sin descripcion registrada.',
  accessDeniedTitle: 'Acceso restringido',
  accessDeniedBody:
    'No cuentas con permisos para administrar usuarios. Solicita acceso desde el modulo de roles.',
  previewEyebrow: 'Resumen',
  previewTitle: 'Ficha del usuario',
  tableEyebrow: 'Usuarios',
  tableTitle: 'Administradores y equipo configurado',
  createDialogTitle: 'Crear usuario administrativo',
  createDialogDescription: 'Define credenciales, roles y el DMO al que pertenece el usuario.',
  editDialogTitle: 'Actualizar usuario administrativo',
  editDialogDescription: 'Modifica datos, roles y asignacion institucional del usuario seleccionado.',
  cancel: 'Cancelar',
  save: 'Guardar',
  saving: 'Guardando...',
  update: 'Actualizar',
  availableRolesLabel: 'Roles disponibles',
  permissionCards: {
    view: 'Ver usuarios',
    create: 'Crear usuarios',
    update: 'Actualizar usuarios',
  },
  metrics: {
    totalUsers: 'Usuarios',
    totalDmos: 'DMO',
    roles: 'Roles asignados',
    permissions: 'Permisos efectivos',
  },
  columns: {
    user: 'Usuario',
    email: 'Correo',
    dmo: 'DMO',
    roles: 'Roles',
    action: 'Accion',
  },
  summaryLabels: {
    user: 'Usuario seleccionado',
    email: 'Correo',
    dmo: 'DMO',
    roles: 'Roles',
  },
  form: {
    name: 'Nombre completo',
    username: 'Usuario',
    email: 'Correo',
    password: 'Contrasena',
    passwordOptional: 'Nueva contrasena',
    passwordConfirmation: 'Confirmar contrasena',
    passwordConfirmationOptional: 'Confirmar nueva contrasena',
    dmo: 'DMO asignado',
    noDmo: 'Sin DMO',
    roles: 'Roles del usuario',
  },
  messages: {
    created: 'Usuario creado correctamente.',
    updated: 'Usuario actualizado correctamente.',
    catalogRefreshed: 'Catalogo actualizado.',
    unexpected: 'No fue posible cargar la informacion de usuarios.',
  },
} as const
