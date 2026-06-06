import {
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type PropsWithChildren,
  type ReactNode,
  type SetStateAction,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Globe,
  ImageIcon,
  Mail,
  MapPinned,
  PencilLine,
  Phone,
  Plus,
  RefreshCcw,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
  DmoRecord,
  LocationOption,
  ManagedUser,
} from '@/services/access/types'
import { ApiError } from '@/services/http/api-client'

const DMO_VIEW_PERMISSION = 'dmos.view'
const DMO_CREATE_PERMISSION = 'dmos.create'
const DMO_UPDATE_PERMISSION = 'dmos.update'
const USER_VIEW_PERMISSION = 'users.view'

const ENTITY_TYPES = [
  'DMO',
  'Secretaria de Turismo',
  'Municipio',
  'Region turistica',
  'Autoridad territorial',
  'Otra entidad gestora',
] as const

const DETAIL_TABS = [
  'information',
  'users',
  'destinations',
  'companies',
] as const

type DetailTabKey = (typeof DETAIL_TABS)[number]
type DmoFormMode = 'create' | 'edit'

type DmoFormState = {
  name: string
  entity_type: string
  continent_id: string
  country_id: string
  state_id: string
  city_id: string
  contact_email: string
  contact_phone: string
  website: string
  primary_color: string
  secondary_color: string
  title_color: string
  description: string
  logo: File | null
  icon: File | null
  remove_logo: boolean
  remove_icon: boolean
}

export function DmoListPage() {
  const { user } = useAuth()
  const t = content.list
  const [dmos, setDmos] = useState<DmoRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const canViewDmos = hasPermission(user, DMO_VIEW_PERMISSION)
  const canCreateDmos = hasPermission(user, DMO_CREATE_PERMISSION)
  const canUpdateDmos = hasPermission(user, DMO_UPDATE_PERMISSION)
  const hasManagementAccess = hasAnyPermission(user, [
    DMO_VIEW_PERMISSION,
    DMO_CREATE_PERMISSION,
    DMO_UPDATE_PERMISSION,
  ])

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!hasManagementAccess || !canViewDmos) {
        setDmos([])
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setLoadError(null)

      try {
        const nextDmos = await accessService.listDmos()

        if (isMounted) {
          setDmos(nextDmos)
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(resolveErrorMessage(error, content.shared.messages.unexpected))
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
  }, [canViewDmos, hasManagementAccess])

  async function refreshCatalog() {
    if (!canViewDmos) {
      return
    }

    setIsRefreshing(true)
    setLoadError(null)
    setSuccessMessage(null)

    try {
      const nextDmos = await accessService.listDmos()
      setDmos(nextDmos)
      setSuccessMessage(content.shared.messages.catalogRefreshed)
    } catch (error) {
      setLoadError(resolveErrorMessage(error, content.shared.messages.unexpected))
    } finally {
      setIsRefreshing(false)
    }
  }

  if (!hasManagementAccess) {
    return (
      <SettingsStateCard
        title={content.shared.accessDeniedTitle}
        description={content.shared.accessDeniedBody}
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.pageTitle}
        description={t.pageDescription}
        actions={canCreateDmos && canViewDmos ? (
          <Button asChild style={primaryButtonStyle}>
            <Link to="/settings/dmo/new">
              <Plus className="size-4" />
              {content.shared.createAction}
            </Link>
          </Button>
        ) : null}
      />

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

      <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-xl text-[var(--theme-primary)]">{t.sectionTitle}</CardTitle>
            <CardDescription>{t.sectionDescription}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
            onClick={() => void refreshCatalog()}
            disabled={isRefreshing || isLoading || !canViewDmos}
          >
            <RefreshCcw className={cn('size-4', (isRefreshing || isLoading) && 'animate-spin')} />
            {content.shared.refresh}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {!canViewDmos ? (
            <InlineState
              title={content.shared.lockedTableTitle}
              description={content.shared.lockedTableBody}
            />
          ) : isLoading ? (
            <InlineState
              title={content.shared.loadingTitle}
              description={content.shared.loadingBody}
            />
          ) : dmos.length === 0 ? (
            <InlineState
              title={content.shared.emptyTitle}
              description={content.shared.emptyBody}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-[#d8e1f3]">
                  <TableHead className="text-[#475569]">{content.shared.columns.name}</TableHead>
                  <TableHead className="text-[#475569]">{content.shared.columns.location}</TableHead>
                  <TableHead className="text-[#475569]">{content.shared.columns.brand}</TableHead>
                  <TableHead className="text-right text-[#475569]">{content.shared.columns.action}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dmos.map((dmo) => (
                  <TableRow key={dmo.id} className="border-[#e3ebf7]">
                    <TableCell className="whitespace-normal">
                      <div className="space-y-1">
                        <p className="font-semibold text-[var(--theme-primary)]">{dmo.name}</p>
                        <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">
                          {dmo.entity_type}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal text-sm text-[#475569]">
                      {formatDmoGeography(dmo) || content.shared.notAvailable}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex items-center gap-2">
                        <ColorSwatch color={dmo.primary_color} />
                        <ColorSwatch color={dmo.secondary_color} />
                        <ColorSwatch color={dmo.title_color} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          asChild
                          type="button"
                          variant="outline"
                          className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                        >
                          <Link to={`/settings/dmo/${dmo.id}`}>
                            <ArrowRight className="size-4" />
                            {t.detailAction}
                          </Link>
                        </Button>
                        {canUpdateDmos ? (
                          <Button
                            asChild
                            type="button"
                            variant="outline"
                            className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                          >
                            <Link to={`/settings/dmo/${dmo.id}/edit`}>
                              <PencilLine className="size-4" />
                              {content.shared.editAction}
                            </Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                            disabled
                          >
                            <PencilLine className="size-4" />
                            {content.shared.editAction}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function DmoDetailPage() {
  const { user } = useAuth()
  const { dmoId } = useParams()
  const t = content.detail
  const [dmo, setDmo] = useState<DmoRecord | null>(null)
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [activeTab, setActiveTab] = useState<DetailTabKey>('information')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const canViewDmos = hasPermission(user, DMO_VIEW_PERMISSION)
  const canUpdateDmos = hasPermission(user, DMO_UPDATE_PERMISSION)
  const canViewUsers = hasPermission(user, USER_VIEW_PERMISSION)
  const parsedDmoId = parseDmoId(dmoId)

  const dmoUsers = useMemo(
    () => users.filter((managedUser) => managedUser.dmo?.id === dmo?.id),
    [dmo?.id, users],
  )

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!canViewDmos || parsedDmoId === null) {
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setLoadError(null)

      try {
        const [nextDmo, nextUsers] = await Promise.all([
          accessService.getDmo(parsedDmoId),
          canViewUsers ? accessService.listAdminUsers() : Promise.resolve([]),
        ])

        if (!isMounted) {
          return
        }

        setDmo(nextDmo)
        setUsers(nextUsers)
      } catch (error) {
        if (isMounted) {
          setLoadError(resolveErrorMessage(error, content.shared.messages.unexpected))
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
  }, [canViewDmos, canViewUsers, parsedDmoId])

  if (!canViewDmos) {
    return (
      <SettingsStateCard
        title={content.shared.accessDeniedTitle}
        description={content.shared.accessDeniedBody}
      />
    )
  }

  if (parsedDmoId === null) {
    return (
      <SettingsStateCard
        title={t.invalidTitle}
        description={t.invalidDescription}
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={dmo?.name ?? t.pageTitle}
        description={dmo ? t.pageDescriptionAssigned : t.pageDescription}
        actions={(
          <div className="flex items-center gap-2">
            <Button
              asChild
              type="button"
              variant="outline"
              className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
            >
              <Link to="/settings/dmo">
                <ArrowLeft className="size-4" />
                {t.backAction}
              </Link>
            </Button>
            {dmo && canUpdateDmos ? (
              <Button asChild style={primaryButtonStyle}>
                <Link to={`/settings/dmo/${dmo.id}/edit`}>
                  <PencilLine className="size-4" />
                  {content.shared.editAction}
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      />

      {loadError ? (
        <StatusBanner
          tone="error"
          message={loadError}
        />
      ) : null}

      {isLoading ? (
        <InlineState
          title={content.shared.loadingTitle}
          description={content.shared.loadingBody}
        />
      ) : dmo ? (
        <>
          <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl text-[var(--theme-primary)]">{t.summaryTitle}</CardTitle>
              <CardDescription>{t.summaryDescription}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-primary)]">
                      {dmo.entity_type}
                    </p>
                    <p className="text-xl font-semibold text-[var(--theme-primary)]">{dmo.name}</p>
                    <p className="text-sm leading-6 text-[#475569]">
                      {dmo.description || content.shared.noDescription}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-start gap-3">
                    <BrandAssetThumb
                      label={content.shared.assets.logo}
                      src={dmo.logo_url}
                      alt={dmo.name}
                    />
                    <BrandAssetThumb
                      label={content.shared.assets.icon}
                      src={dmo.icon_url}
                      alt={dmo.name}
                    />
                    <div className="flex items-center gap-2">
                      <ColorSwatch color={dmo.primary_color} />
                      <ColorSwatch color={dmo.secondary_color} />
                      <ColorSwatch color={dmo.title_color} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label={content.shared.metrics.users}
                  value={String(dmoUsers.length)}
                />
                <MetricCard
                  label={content.shared.metrics.primaryColor}
                  value={dmo.primary_color}
                />
                <MetricCard
                  label={content.shared.metrics.secondaryColor}
                  value={dmo.secondary_color}
                />
                <MetricCard
                  label={content.shared.metrics.titleColor}
                  value={dmo.title_color}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl text-[var(--theme-primary)]">{t.tabsTitle}</CardTitle>
              <CardDescription>{t.tabsDescription}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {DETAIL_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={cn(
                      'rounded-full border px-3 py-2 text-sm font-medium transition-colors',
                      activeTab === tab
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-foreground)]'
                        : 'bg-white text-[var(--theme-primary)]',
                    )}
                    style={{ borderColor: 'var(--theme-primary)' }}
                    onClick={() => setActiveTab(tab)}
                  >
                    {content.shared.tabs[tab]}
                  </button>
                ))}
              </div>

              {activeTab === 'information' ? (
                <>
                  <SectionIntro
                    title={t.informationSectionTitle}
                    description={t.informationSectionDescription}
                  />
                  <div className="space-y-3 rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4">
                    <DetailRow
                      icon={MapPinned}
                      label={content.shared.detailLabels.location}
                      value={formatDmoGeography(dmo)}
                    />
                    <DetailRow
                      icon={Mail}
                      label={content.shared.detailLabels.email}
                      value={dmo.contact_email}
                    />
                    <DetailRow
                      icon={Phone}
                      label={content.shared.detailLabels.phone}
                      value={dmo.contact_phone}
                    />
                    <DetailRow
                      icon={Globe}
                      label={content.shared.detailLabels.website}
                      value={dmo.website}
                    />
                  </div>
                  <InlineState
                    title={content.shared.informationTitle}
                    description={content.shared.informationBody}
                  />
                </>
              ) : null}

              {activeTab === 'users' ? (
                <>
                  <SectionIntro
                    title={t.usersSectionTitle}
                    description={t.usersSectionDescription}
                  />
                  {!canViewUsers ? (
                    <InlineState
                      title={content.shared.usersLockedTitle}
                      description={content.shared.usersLockedBody}
                    />
                  ) : dmoUsers.length === 0 ? (
                    <InlineState
                      title={content.shared.emptyUsersTitle}
                      description={content.shared.emptyUsersBody}
                    />
                  ) : (
                    <div className="space-y-3">
                      {dmoUsers.map((managedUser) => (
                        <div
                          key={managedUser.id}
                          className="rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex size-10 items-center justify-center rounded-2xl bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
                              <UserRound className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-[var(--theme-primary)]">{managedUser.name}</p>
                              <p className="text-sm text-[#475569]">{managedUser.email}</p>
                              <p className="text-sm text-[#64748b]">@{managedUser.username}</p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {managedUser.roles.map((role) => (
                                  <span
                                    key={`${managedUser.id}-${role}`}
                                    className="rounded-full border border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-3 py-1 text-xs font-medium text-[var(--theme-primary)]"
                                  >
                                    {role}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : null}

              {activeTab === 'destinations' ? (
                <>
                  <SectionIntro
                    title={t.destinationsSectionTitle}
                    description={t.destinationsSectionDescription}
                  />
                  <InlineState
                    title={content.shared.destinationsTitle}
                    description={content.shared.destinationsBody}
                  />
                </>
              ) : null}

              {activeTab === 'companies' ? (
                <>
                  <SectionIntro
                    title={t.companiesSectionTitle}
                    description={t.companiesSectionDescription}
                  />
                  <InlineState
                    title={content.shared.companiesTitle}
                    description={content.shared.companiesBody}
                  />
                </>
              ) : null}
            </CardContent>
          </Card>
        </>
      ) : (
        <SettingsStateCard
          title={t.notFoundTitle}
          description={t.notFoundDescription}
        />
      )}
    </div>
  )
}

export function DmoCreatePage() {
  return <DmoFormPage mode="create" />
}

export function DmoEditPage() {
  return <DmoFormPage mode="edit" />
}

function DmoFormPage({ mode }: { mode: DmoFormMode }) {
  const navigate = useNavigate()
  const { dmoId } = useParams()
  const { user, refreshSession } = useAuth()
  const isEditMode = mode === 'edit'
  const t = isEditMode ? content.form.edit : content.form.create
  const [formState, setFormState] = useState<DmoFormState>(createEmptyFormState())
  const [continents, setContinents] = useState<LocationOption[]>([])
  const [countries, setCountries] = useState<LocationOption[]>([])
  const [stateOptions, setStateOptions] = useState<LocationOption[]>([])
  const [cities, setCities] = useState<LocationOption[]>([])
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null)
  const [currentIconUrl, setCurrentIconUrl] = useState<string | null>(null)
  const [currentDmoId, setCurrentDmoId] = useState<number | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const createDmoAction = useServiceAction(accessService.createDmo)
  const updateDmoAction = useServiceAction(accessService.updateDmo)

  const canViewDmos = hasPermission(user, DMO_VIEW_PERMISSION)
  const canCreateDmos = hasPermission(user, DMO_CREATE_PERMISSION)
  const canUpdateDmos = hasPermission(user, DMO_UPDATE_PERMISSION)
  const parsedDmoId = parseDmoId(dmoId)
  const hasFormAccess = isEditMode
    ? canViewDmos && canUpdateDmos && parsedDmoId !== null
    : canViewDmos && canCreateDmos

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!hasFormAccess) {
        setIsBootstrapping(false)
        return
      }

      setIsBootstrapping(true)
      setLoadError(null)

      try {
        const nextContinents = await accessService.listContinents()

        if (!isMounted) {
          return
        }

        setContinents(nextContinents)

        if (!isEditMode || parsedDmoId === null) {
          setIsBootstrapping(false)
          return
        }

        const nextDmo = await accessService.getDmo(parsedDmoId)

        if (!isMounted) {
          return
        }

        setCurrentDmoId(nextDmo.id)
        setCurrentLogoUrl(nextDmo.logo_url)
        setCurrentIconUrl(nextDmo.icon_url)
        setFormState(createFormStateFromDmo(nextDmo))
      } catch (error) {
        if (isMounted) {
          setLoadError(resolveErrorMessage(error, content.shared.messages.unexpected))
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false)
        }
      }
    }

    void bootstrap()

    return () => {
      isMounted = false
    }
  }, [hasFormAccess, isEditMode, parsedDmoId])

  useEffect(() => {
    let isMounted = true

    if (!formState.continent_id) {
      setCountries([])
      setStateOptions([])
      setCities([])
      return () => {
        isMounted = false
      }
    }

    async function loadCountries() {
      try {
        const nextCountries = await accessService.listCountries(Number(formState.continent_id))

        if (isMounted) {
          setCountries(nextCountries)
        }
      } catch {
        if (isMounted) {
          setCountries([])
        }
      }
    }

    void loadCountries()

    return () => {
      isMounted = false
    }
  }, [formState.continent_id])

  useEffect(() => {
    let isMounted = true

    if (!formState.country_id) {
      setStateOptions([])
      setCities([])
      return () => {
        isMounted = false
      }
    }

    async function loadStates() {
      try {
        const nextStates = await accessService.listStates(Number(formState.country_id))

        if (isMounted) {
          setStateOptions(nextStates)
        }
      } catch {
        if (isMounted) {
          setStateOptions([])
        }
      }
    }

    void loadStates()

    return () => {
      isMounted = false
    }
  }, [formState.country_id])

  useEffect(() => {
    let isMounted = true

    if (!formState.state_id) {
      setCities([])
      return () => {
        isMounted = false
      }
    }

    async function loadCities() {
      try {
        const nextCities = await accessService.listCities(Number(formState.state_id))

        if (isMounted) {
          setCities(nextCities)
        }
      } catch {
        if (isMounted) {
          setCities([])
        }
      }
    }

    void loadCities()

    return () => {
      isMounted = false
    }
  }, [formState.state_id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!hasFormAccess) {
      return
    }

    if (isEditMode) {
      if (parsedDmoId === null) {
        return
      }

      const updatedDmo = await updateDmoAction.execute(parsedDmoId, toDmoPayload(formState))

      if (!updatedDmo) {
        return
      }

      if (user?.dmo?.id === updatedDmo.id) {
        await refreshSession()
      }

      navigate(`/settings/dmo/${updatedDmo.id}`, { replace: true })
      return
    }

    const createdDmo = await createDmoAction.execute(toDmoPayload(formState))

    if (!createdDmo) {
      return
    }

    navigate(`/settings/dmo/${createdDmo.id}`, { replace: true })
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null

    setFormState((currentState) => ({
      ...currentState,
      logo: file,
      remove_logo: false,
    }))
  }

  function handleIconChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null

    setFormState((currentState) => ({
      ...currentState,
      icon: file,
      remove_icon: false,
    }))
  }

  if (isEditMode && parsedDmoId === null) {
    return (
      <SettingsStateCard
        title={content.detail.invalidTitle}
        description={content.detail.invalidDescription}
      />
    )
  }

  if (isEditMode && !isBootstrapping && currentDmoId === null && loadError) {
    return (
      <SettingsStateCard
        title={content.detail.notFoundTitle}
        description={content.detail.notFoundDescription}
      />
    )
  }

  if (!hasFormAccess) {
    return (
      <SettingsStateCard
        title={content.shared.accessDeniedTitle}
        description={content.shared.accessDeniedBody}
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.pageTitle}
        description={t.pageDescription}
        actions={(
          <Button
            asChild
            type="button"
            variant="outline"
            className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
          >
            <Link to={isEditMode && currentDmoId ? `/settings/dmo/${currentDmoId}` : '/settings/dmo'}>
              <ArrowLeft className="size-4" />
              {t.backAction}
            </Link>
          </Button>
        )}
      />

      {loadError ? (
        <StatusBanner
          tone="error"
          message={loadError}
        />
      ) : null}

      {isBootstrapping ? (
        <InlineState
          title={content.shared.loadingTitle}
          description={content.shared.loadingBody}
        />
      ) : (
        <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-[var(--theme-primary)]">{t.sectionTitle}</CardTitle>
            <CardDescription>{t.sectionDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={(event) => void handleSubmit(event)}>
              <DmoFormFields
                state={formState}
                onChange={setFormState}
                onLogoChange={handleLogoChange}
                onIconChange={handleIconChange}
                currentLogoUrl={currentLogoUrl}
                currentIconUrl={currentIconUrl}
                continents={continents}
                countries={countries}
                stateOptions={stateOptions}
                cities={cities}
              />

              {createDmoAction.error ? (
                <StatusBanner
                  tone="error"
                  message={createDmoAction.error}
                />
              ) : null}
              {updateDmoAction.error ? (
                <StatusBanner
                  tone="error"
                  message={updateDmoAction.error}
                />
              ) : null}

              <div className="flex items-center justify-end gap-2">
                <Button
                  asChild
                  type="button"
                  variant="outline"
                  className="border-[color:var(--theme-primary)] text-[var(--theme-primary)]"
                >
                  <Link to={isEditMode && currentDmoId ? `/settings/dmo/${currentDmoId}` : '/settings/dmo'}>
                    {content.shared.cancel}
                  </Link>
                </Button>
                <Button
                  type="submit"
                  style={primaryButtonStyle}
                  disabled={createDmoAction.isLoading || updateDmoAction.isLoading}
                >
                  {createDmoAction.isLoading || updateDmoAction.isLoading
                    ? content.shared.saving
                    : isEditMode
                      ? content.shared.update
                      : content.shared.save}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

type DmoFormFieldsProps = {
  state: DmoFormState
  onChange: Dispatch<SetStateAction<DmoFormState>>
  onLogoChange: (event: ChangeEvent<HTMLInputElement>) => void
  onIconChange: (event: ChangeEvent<HTMLInputElement>) => void
  currentLogoUrl?: string | null
  currentIconUrl?: string | null
  continents: LocationOption[]
  countries: LocationOption[]
  stateOptions: LocationOption[]
  cities: LocationOption[]
}

function DmoFormFields({
  state,
  onChange,
  onLogoChange,
  onIconChange,
  currentLogoUrl,
  currentIconUrl,
  continents,
  countries,
  stateOptions,
  cities,
}: DmoFormFieldsProps) {
  return (
    <div className="space-y-6">
      <FormSection
        title={content.form.sections.identityTitle}
        description={content.form.sections.identityDescription}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldBlock label={content.shared.form.name}>
            <Input
              value={state.name}
              onChange={(event) => onChange((current) => ({ ...current, name: event.target.value }))}
              required
              className="border-[#cbd5e1]"
            />
          </FieldBlock>

          <FieldBlock label={content.shared.form.entityType}>
            <select
              value={state.entity_type}
              onChange={(event) => onChange((current) => ({ ...current, entity_type: event.target.value }))}
              className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
              required
            >
              {ENTITY_TYPES.map((entityType) => (
                <option key={entityType} value={entityType}>
                  {entityType}
                </option>
              ))}
            </select>
          </FieldBlock>

          <FieldBlock label={content.shared.form.description} className="md:col-span-2">
            <textarea
              value={state.description}
              onChange={(event) => onChange((current) => ({ ...current, description: event.target.value }))}
              className="min-h-28 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--theme-primary)]"
            />
          </FieldBlock>
        </div>
      </FormSection>

      <FormSection
        title={content.form.sections.locationTitle}
        description={content.form.sections.locationDescription}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldBlock label={content.shared.form.continent}>
            <select
              value={state.continent_id}
              onChange={(event) => onChange((current) => ({
                ...current,
                continent_id: event.target.value,
                country_id: '',
                state_id: '',
                city_id: '',
              }))}
              className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
            >
              <option value="">{content.shared.form.selectContinent}</option>
              {continents.map((continent) => (
                <option key={continent.id} value={String(continent.id)}>
                  {continent.name}
                </option>
              ))}
            </select>
          </FieldBlock>

          <FieldBlock label={content.shared.form.country}>
            <select
              value={state.country_id}
              onChange={(event) => onChange((current) => ({
                ...current,
                country_id: event.target.value,
                state_id: '',
                city_id: '',
              }))}
              className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)] disabled:bg-[#f8fafc]"
              disabled={!state.continent_id}
            >
              <option value="">{content.shared.form.selectCountry}</option>
              {countries.map((country) => (
                <option key={country.id} value={String(country.id)}>
                  {country.name}
                </option>
              ))}
            </select>
          </FieldBlock>

          <FieldBlock label={content.shared.form.state}>
            <select
              value={state.state_id}
              onChange={(event) => onChange((current) => ({
                ...current,
                state_id: event.target.value,
                city_id: '',
              }))}
              className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)] disabled:bg-[#f8fafc]"
              disabled={!state.country_id}
            >
              <option value="">{content.shared.form.selectState}</option>
              {stateOptions.map((stateOption) => (
                <option key={stateOption.id} value={String(stateOption.id)}>
                  {stateOption.name}
                </option>
              ))}
            </select>
          </FieldBlock>

          <FieldBlock label={content.shared.form.city}>
            <select
              value={state.city_id}
              onChange={(event) => onChange((current) => ({ ...current, city_id: event.target.value }))}
              className="flex h-8 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-sm outline-none focus:border-[var(--theme-primary)] disabled:bg-[#f8fafc]"
              disabled={!state.state_id}
            >
              <option value="">{content.shared.form.selectCity}</option>
              {cities.map((city) => (
                <option key={city.id} value={String(city.id)}>
                  {city.name}
                </option>
              ))}
            </select>
          </FieldBlock>
        </div>
      </FormSection>

      <FormSection
        title={content.form.sections.contactTitle}
        description={content.form.sections.contactDescription}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <FieldBlock label={content.shared.form.website}>
            <Input
              value={state.website}
              onChange={(event) => onChange((current) => ({ ...current, website: event.target.value }))}
              className="border-[#cbd5e1]"
              placeholder="https://"
            />
          </FieldBlock>

          <FieldBlock label={content.shared.form.email}>
            <Input
              type="email"
              value={state.contact_email}
              onChange={(event) => onChange((current) => ({ ...current, contact_email: event.target.value }))}
              className="border-[#cbd5e1]"
            />
          </FieldBlock>

          <FieldBlock label={content.shared.form.phone}>
            <Input
              value={state.contact_phone}
              onChange={(event) => onChange((current) => ({ ...current, contact_phone: event.target.value }))}
              className="border-[#cbd5e1]"
            />
          </FieldBlock>
        </div>
      </FormSection>

      <FormSection
        title={content.form.sections.brandingTitle}
        description={content.form.sections.brandingDescription}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <ColorField
            label={content.shared.form.primaryColor}
            value={state.primary_color}
            onChange={(value) => onChange((current) => ({ ...current, primary_color: value }))}
          />
          <ColorField
            label={content.shared.form.secondaryColor}
            value={state.secondary_color}
            onChange={(value) => onChange((current) => ({ ...current, secondary_color: value }))}
          />
          <ColorField
            label={content.shared.form.titleColor}
            value={state.title_color}
            onChange={(value) => onChange((current) => ({ ...current, title_color: value }))}
          />
        </div>
      </FormSection>

      <FormSection
        title={content.form.sections.assetsTitle}
        description={content.form.sections.assetsDescription}
      >
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_1.2fr]">
          <FieldBlock label={content.shared.form.logo}>
            <Input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              onChange={onLogoChange}
              className="border-[#cbd5e1]"
            />
          </FieldBlock>

          <FieldBlock label={content.shared.form.icon}>
            <Input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              onChange={onIconChange}
              className="border-[#cbd5e1]"
            />
          </FieldBlock>

          <div className="rounded-3xl border border-dashed border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)] px-4 py-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--theme-primary)]">
              {content.shared.form.currentBranding}
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <CurrentAssetPreview
                label={content.shared.assets.logo}
                file={state.logo}
                src={currentLogoUrl}
                alt={content.shared.form.currentLogoAlt}
                emptyText={content.shared.form.noLogo}
              />
              <CurrentAssetPreview
                label={content.shared.assets.icon}
                file={state.icon}
                src={currentIconUrl}
                alt={content.shared.form.currentIconAlt}
                emptyText={content.shared.form.noIcon}
              />
            </div>
            <div className="mt-4 grid gap-2">
              {currentLogoUrl ? (
                <label className="flex items-center gap-2 text-sm text-[#475569]">
                  <input
                    type="checkbox"
                    checked={state.remove_logo}
                    onChange={(event) => onChange((current) => ({
                      ...current,
                      remove_logo: event.target.checked,
                      logo: event.target.checked ? null : current.logo,
                    }))}
                  />
                  {content.shared.form.removeLogo}
                </label>
              ) : null}
              {currentIconUrl ? (
                <label className="flex items-center gap-2 text-sm text-[#475569]">
                  <input
                    type="checkbox"
                    checked={state.remove_icon}
                    onChange={(event) => onChange((current) => ({
                      ...current,
                      remove_icon: event.target.checked,
                      icon: event.target.checked ? null : current.icon,
                    }))}
                  />
                  {content.shared.form.removeIcon}
                </label>
              ) : null}
            </div>
          </div>
        </div>
      </FormSection>
    </div>
  )
}

function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-[var(--theme-primary)]">{title}</h1>
        <p className="max-w-3xl text-sm leading-6 text-[#475569]">{description}</p>
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}

function SectionIntro({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-[var(--theme-primary)]">{title}</p>
      <p className="text-sm leading-6 text-[#475569]">{description}</p>
    </div>
  )
}

function FormSection({
  title,
  description,
  children,
}: PropsWithChildren<{
  title: string
  description: string
}>) {
  return (
    <section className="space-y-4 rounded-3xl border border-[color:var(--theme-primary)] bg-white px-4 py-4">
      <div className="space-y-1">
        <p className="text-base font-medium text-[var(--theme-primary)]">{title}</p>
        <p className="text-sm leading-6 text-[#475569]">{description}</p>
      </div>
      {children}
    </section>
  )
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <FieldBlock label={label}>
      <div className="flex items-center gap-3">
        <Input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-10 w-14 border-[#cbd5e1] p-1"
        />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="border-[#cbd5e1]"
          pattern="^#[0-9A-Fa-f]{6}$"
          required
        />
      </div>
    </FieldBlock>
  )
}

function CurrentAssetPreview({
  label,
  file,
  src,
  alt,
  emptyText,
}: {
  label: string
  file: File | null
  src?: string | null
  alt: string
  emptyText: string
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
      {file ? (
        <p className="text-sm text-[#475569]">{file.name}</p>
      ) : src ? (
        <img
          src={src}
          alt={alt}
          className="h-12 w-12 rounded-2xl border border-[color:var(--theme-primary-border)] object-contain p-2"
        />
      ) : (
        <p className="text-sm text-[#475569]">{emptyText}</p>
      )}
    </div>
  )
}

function BrandAssetThumb({
  label,
  src,
  alt,
}: {
  label: string
  src?: string | null
  alt: string
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-[0.68rem] uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
      {src ? (
        <img
          src={src}
          alt={alt}
          className="h-14 w-14 rounded-2xl border border-[color:var(--theme-primary-border)] object-contain p-2"
        />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-[color:var(--theme-primary-border)] bg-[var(--theme-primary-soft)]">
          <ImageIcon className="size-5 text-[var(--theme-primary)]" />
        </div>
      )}
    </div>
  )
}

function FieldBlock({
  label,
  className,
  children,
}: PropsWithChildren<{
  label: string
  className?: string
}>) {
  return (
    <label className={cn('grid gap-2 text-sm font-medium text-[var(--theme-primary)]', className)}>
      <span>{label}</span>
      {children}
    </label>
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
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-3xl border border-[color:var(--theme-primary-border)] bg-white px-4 py-4">
      <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
      <p className="mt-2 text-lg font-semibold text-[var(--theme-primary)]">{value}</p>
    </div>
  )
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2
  label: string
  value: string | null
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-9 items-center justify-center rounded-2xl bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
        <Icon className="size-4" />
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
        <p className="mt-1 text-sm leading-6 text-[#475569]">{value || content.shared.notAvailable}</p>
      </div>
    </div>
  )
}

function ColorSwatch({ color }: { color: string }) {
  return (
    <div
      className="h-8 w-8 rounded-full border border-white shadow-sm"
      style={{ backgroundColor: color }}
      title={color}
    />
  )
}

function createFormStateFromDmo(dmo: DmoRecord): DmoFormState {
  return {
    name: dmo.name,
    entity_type: dmo.entity_type,
    continent_id: dmo.continent_id ? String(dmo.continent_id) : '',
    country_id: dmo.country_id ? String(dmo.country_id) : '',
    state_id: dmo.state_id ? String(dmo.state_id) : '',
    city_id: dmo.city_id ? String(dmo.city_id) : '',
    contact_email: dmo.contact_email ?? '',
    contact_phone: dmo.contact_phone ?? '',
    website: dmo.website ?? '',
    primary_color: dmo.primary_color,
    secondary_color: dmo.secondary_color,
    title_color: dmo.title_color,
    description: dmo.description ?? '',
    logo: null,
    icon: null,
    remove_logo: false,
    remove_icon: false,
  }
}

function createEmptyFormState(): DmoFormState {
  return {
    name: '',
    entity_type: ENTITY_TYPES[0],
    continent_id: '',
    country_id: '',
    state_id: '',
    city_id: '',
    contact_email: '',
    contact_phone: '',
    website: '',
    primary_color: '#0A2E68',
    secondary_color: '#C98506',
    title_color: '#FFFFFF',
    description: '',
    logo: null,
    icon: null,
    remove_logo: false,
    remove_icon: false,
  }
}

function toDmoPayload(formState: DmoFormState) {
  return {
    name: formState.name.trim(),
    entity_type: formState.entity_type.trim(),
    continent_id: formState.continent_id ? Number(formState.continent_id) : null,
    country_id: formState.country_id ? Number(formState.country_id) : null,
    state_id: formState.state_id ? Number(formState.state_id) : null,
    city_id: formState.city_id ? Number(formState.city_id) : null,
    contact_email: formState.contact_email.trim(),
    contact_phone: formState.contact_phone.trim(),
    website: formState.website.trim(),
    primary_color: formState.primary_color.trim().toUpperCase(),
    secondary_color: formState.secondary_color.trim().toUpperCase(),
    title_color: formState.title_color.trim().toUpperCase(),
    description: formState.description.trim(),
    logo: formState.logo,
    icon: formState.icon,
    remove_logo: formState.remove_logo,
    remove_icon: formState.remove_icon,
  }
}

function formatDmoGeography(dmo: DmoRecord) {
  const parts = [
    dmo.city?.name,
    dmo.state?.name,
    dmo.country?.name,
    dmo.continent?.name,
  ].filter(Boolean)

  return parts.length > 0 ? parts.join(' / ') : null
}

function parseDmoId(dmoId: string | undefined) {
  if (!dmoId) {
    return null
  }

  const parsed = Number(dmoId)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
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

const primaryButtonStyle = {
  backgroundColor: 'var(--theme-primary)',
  color: 'var(--theme-primary-foreground)',
}

const content = {
  shared: {
    refresh: 'Actualizar',
    createAction: 'Nuevo DMO',
    editAction: 'Editar',
    cancel: 'Cancelar',
    save: 'Guardar',
    saving: 'Guardando...',
    update: 'Actualizar',
    loadingTitle: 'Cargando catalogo',
    loadingBody: 'Se esta consultando la informacion del DMO.',
    emptyTitle: 'Sin DMO registrados',
    emptyBody: 'Crea el primer DMO para empezar a asignar usuarios y branding institucional.',
    lockedTableTitle: 'Catalogo no disponible',
    lockedTableBody: 'Tu perfil no tiene permiso para consultar el listado de DMO.',
    accessDeniedTitle: 'Acceso restringido',
    accessDeniedBody:
      'No cuentas con permisos para administrar el catalogo DMO. Solicita acceso desde el modulo de roles.',
    noDescription: 'Este DMO aun no tiene descripcion registrada.',
    notAvailable: 'No disponible',
    messages: {
      catalogRefreshed: 'Catalogo actualizado.',
      unexpected: 'No fue posible cargar la informacion del DMO.',
    },
    metrics: {
      users: 'Usuarios asociados',
      primaryColor: 'Color principal',
      secondaryColor: 'Color secundario',
      titleColor: 'Color de titulos',
    },
    tabs: {
      information: 'Informacion',
      users: 'Usuarios',
      destinations: 'Destinos',
      companies: 'Empresas',
    },
    columns: {
      name: 'DMO',
      location: 'Ubicacion',
      brand: 'Colores',
      action: 'Accion',
    },
    detailLabels: {
      location: 'Ubicacion geografica',
      email: 'Correo',
      phone: 'Telefono',
      website: 'Sitio web',
    },
    informationTitle: 'Relacion futura del DMO',
    informationBody:
      'Este panel queda listo para consolidar nueva informacion del DMO a medida que se creen modulos de destinos, empresas, evidencias, proyectos y otros componentes relacionados.',
    usersLockedTitle: 'Usuarios no disponibles',
    usersLockedBody:
      'Tu perfil no tiene permiso para consultar los usuarios asociados a este DMO desde esta vista.',
    emptyUsersTitle: 'Sin usuarios asociados',
    emptyUsersBody:
      'Este DMO aun no tiene usuarios asignados. Cuando existan, se mostraran aqui dentro del detalle.',
    destinationsTitle: 'Destinos del DMO',
    destinationsBody:
      'Esta pestaña queda preparada para mostrar los destinos asociados a la entidad gestora cuando el modulo de destinos este disponible.',
    companiesTitle: 'Empresas del DMO',
    companiesBody:
      'Esta pestaña queda preparada para listar empresas, prestadores y actores vinculados al DMO cuando esa informacion se incorpore a la plataforma.',
    assets: {
      logo: 'Logo',
      icon: 'Icono',
    },
    form: {
      name: 'Nombre institucional',
      entityType: 'Tipo de entidad',
      continent: 'Continente',
      country: 'Pais',
      state: 'Estado o departamento',
      city: 'Ciudad',
      selectContinent: 'Selecciona un continente',
      selectCountry: 'Selecciona un pais',
      selectState: 'Selecciona un estado',
      selectCity: 'Selecciona una ciudad',
      email: 'Correo de contacto',
      phone: 'Telefono',
      website: 'Sitio web',
      primaryColor: 'Color principal',
      secondaryColor: 'Color secundario',
      titleColor: 'Color de titulos sobre fondo principal',
      description: 'Descripcion',
      logo: 'Logo institucional',
      icon: 'Icono institucional',
      currentBranding: 'Branding actual',
      currentLogoAlt: 'Logo actual del DMO',
      currentIconAlt: 'Icono actual del DMO',
      noLogo: 'Aun no hay logo cargado.',
      noIcon: 'Aun no hay icono cargado.',
      removeLogo: 'Quitar logo actual',
      removeIcon: 'Quitar icono actual',
    },
  },
  list: {
    pageTitle: 'Administracion de DMO',
    pageDescription:
      'Gestiona las entidades gestoras registradas y entra al detalle para revisar branding, usuarios y futuras relaciones operativas.',
    sectionTitle: 'Catalogo de entidades gestoras',
    sectionDescription:
      'Desde aqui puedes consultar los DMO existentes, abrir su detalle independiente o entrar a la edicion completa.',
    detailAction: 'Detalle',
  },
  detail: {
    pageTitle: 'Detalle del DMO',
    pageDescription:
      'Consulta la informacion institucional del DMO, su branding y los espacios preparados para relacionar destinos, empresas y usuarios.',
    pageDescriptionAssigned:
      'Revisa la informacion consolidada del DMO y navega por las secciones que iran creciendo a medida que se cargue mas operacion en la plataforma.',
    backAction: 'Volver',
    summaryTitle: 'Resumen institucional',
    summaryDescription:
      'Este bloque concentra la identidad visual y los datos base del DMO para referencia rapida.',
    tabsTitle: 'Relacionamiento y contenido',
    tabsDescription:
      'Cada pestaña organiza la informacion ya asociada al DMO y deja preparados los espacios para futuros modulos.',
    informationSectionTitle: 'Informacion general',
    informationSectionDescription:
      'Datos institucionales, ubicacion y canales de contacto del DMO seleccionado.',
    usersSectionTitle: 'Usuarios asignados',
    usersSectionDescription:
      'Usuarios administrativos vinculados actualmente a este DMO dentro de la plataforma.',
    destinationsSectionTitle: 'Relacion con destinos',
    destinationsSectionDescription:
      'Espacio reservado para visualizar los destinos administrados o monitoreados por este DMO.',
    companiesSectionTitle: 'Relacion con empresas',
    companiesSectionDescription:
      'Espacio reservado para agrupar empresas, prestadores y actores asociados al DMO.',
    invalidTitle: 'DMO invalido',
    invalidDescription: 'La URL del detalle no corresponde a un identificador valido de DMO.',
    notFoundTitle: 'DMO no encontrado',
    notFoundDescription: 'No fue posible encontrar el DMO solicitado o ya no esta disponible.',
  },
  form: {
    create: {
      pageTitle: 'Crear DMO',
      pageDescription:
        'Registra una nueva entidad gestora con su informacion institucional, branding y activos visuales.',
      sectionTitle: 'Formulario de creacion',
      sectionDescription:
        'Completa la informacion base del DMO. Los bloques estan separados para facilitar la carga gradual.',
      backAction: 'Volver al listado',
    },
    edit: {
      pageTitle: 'Editar DMO',
      pageDescription:
        'Actualiza la informacion institucional, el branding y los activos del DMO desde una vista dedicada.',
      sectionTitle: 'Formulario de actualizacion',
      sectionDescription:
        'Ajusta la informacion del DMO por secciones para mantener el registro claro y facil de revisar.',
      backAction: 'Volver al detalle',
    },
    sections: {
      identityTitle: 'Identidad institucional',
      identityDescription:
        'Nombre, tipo de entidad y descripcion general del DMO.',
      locationTitle: 'Ubicacion geografica',
      locationDescription:
        'Relacion del DMO con el catalogo territorial de continente, pais, estado y ciudad.',
      contactTitle: 'Contacto institucional',
      contactDescription:
        'Canales oficiales que luego pueden usarse en fichas, reportes o integraciones.',
      brandingTitle: 'Branding corporativo',
      brandingDescription:
        'Colores que personalizan la experiencia del usuario y aseguran contraste sobre fondos institucionales.',
      assetsTitle: 'Activos visuales',
      assetsDescription:
        'Carga el logo completo y un icono compacto para miniaturas, sidebar colapsado y vistas reducidas.',
    },
  },
} as const
