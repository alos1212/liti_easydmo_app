import {
  BellDot,
  Building2,
  ChevronsUpDown,
  Home,
  LogOut,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

import {
  Avatar,
  AvatarFallback,
} from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useAuth } from '@/hooks/use-auth'

const content = {
  home: 'Inicio',
  settings: 'Configuracion',
  general: 'Roles',
  administrators: 'Administradores',
  dmos: 'DMO',
  profile: 'Perfil',
  account: 'Cuenta',
  notifications: 'Notificaciones',
  preferences: 'Preferencias',
  logout: 'Salir',
} as const

export function AppSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { state } = useSidebar()
  const { session, signOut } = useAuth()
  const t = content
  const initials = getInitials(session?.user.name)
  const isCollapsed = state === 'collapsed'
  const expandedBrandSrc = session?.user.dmo?.logo_url ?? session?.user.dmo?.icon_url ?? '/images/logo.png'
  const collapsedBrandSrc = session?.user.dmo?.icon_url ?? session?.user.dmo?.logo_url ?? '/images/icono.png'
  const logoAlt = session?.user.dmo?.name ?? 'EASY DMO'
  const footerButtonClass =
    'rounded-xl border border-[var(--sidebar-border)] bg-transparent text-slate-100 hover:bg-[var(--sidebar-accent)] hover:text-slate-50 data-[state=open]:bg-[var(--sidebar-accent)] data-[state=open]:text-slate-50'

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <Sidebar
      collapsible="icon"
      variant="inset"
      className="border-r-0"
    >
      <SidebarHeader className="bg-sidebar px-3 pt-4 pb-2 group-data-[collapsible=icon]:px-2">
        <img
          src={expandedBrandSrc}
          alt={logoAlt}
          className="h-auto max-h-16 w-52 max-w-full object-contain group-data-[collapsible=icon]:hidden"
        />
        <img
          src={collapsedBrandSrc}
          alt={logoAlt}
          className="mx-auto hidden h-10 w-10 max-w-full rounded-xl object-contain group-data-[collapsible=icon]:block"
        />
      </SidebarHeader>

      <SidebarContent className="bg-sidebar px-2 pb-4 pt-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={location.pathname === '/'}
              tooltip={t.home}
            >
              <NavLink to="/" end>
                <Home />
                <span>{t.home}</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={location.pathname.startsWith('/settings')}
              tooltip={t.settings}
            >
              <NavLink to="/settings">
                <Settings2 />
                <span>{t.settings}</span>
              </NavLink>
            </SidebarMenuButton>

            <SidebarMenuSub>
              <SidebarMenuSubItem>
                <SidebarMenuSubButton
                  asChild
                  isActive={location.pathname === '/settings'}
                >
                  <NavLink to="/settings">
                    <SlidersHorizontal />
                    <span>{t.general}</span>
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>

              <SidebarMenuSubItem>
                <SidebarMenuSubButton
                  asChild
                  isActive={location.pathname === '/settings/administrators'}
                >
                  <NavLink to="/settings/administrators">
                    <ShieldCheck />
                    <span>{t.administrators}</span>
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>

              <SidebarMenuSubItem>
                <SidebarMenuSubButton
                  asChild
                  isActive={location.pathname.startsWith('/settings/dmo')}
                >
                  <NavLink to="/settings/dmo">
                    <Building2 />
                    <span>{t.dmos}</span>
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            </SidebarMenuSub>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="bg-sidebar px-2 pb-3 pt-1 group-data-[collapsible=icon]:px-1">
        <SidebarMenu className="gap-2">
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                {isCollapsed ? (
                  <SidebarMenuButton
                    tooltip={t.profile}
                    className={footerButtonClass}
                  >
                    <Avatar className="size-7 border border-[var(--sidebar-border)]">
                      <AvatarFallback
                        className="text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--theme-secondary)',
                          color: 'var(--theme-secondary-foreground)',
                        }}
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="sr-only">{t.profile}</span>
                  </SidebarMenuButton>
                ) : (
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--theme-primary) 84%, transparent)' }}
                  >
                    <Avatar className="border border-[var(--sidebar-border)]" size="lg">
                      <AvatarFallback
                        className="text-sm font-semibold"
                        style={{
                          backgroundColor: 'var(--theme-secondary)',
                          color: 'var(--theme-secondary-foreground)',
                        }}
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium text-slate-100">
                        {session?.user.name}
                      </span>
                      <span className="truncate text-xs text-slate-400">
                        {session?.user.email}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4 text-slate-400" />
                  </SidebarMenuButton>
                )}
              </DropdownMenuTrigger>

              <DropdownMenuContent
                side={isCollapsed ? 'right' : 'top'}
                align={isCollapsed ? 'start' : 'end'}
                sideOffset={10}
                className="w-64 border bg-white"
                style={{
                  borderColor: 'var(--theme-primary)',
                  color: 'var(--theme-primary)',
                }}
              >
                <DropdownMenuLabel className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    <Avatar size="lg">
                      <AvatarFallback
                        className="font-semibold"
                        style={{
                          backgroundColor: 'var(--theme-secondary)',
                          color: 'var(--theme-secondary-foreground)',
                        }}
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-medium"
                        style={{ color: 'var(--theme-primary)' }}
                      >
                        {session?.user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {session?.user.email}
                      </p>
                      {session?.user.dmo ? (
                        <p className="truncate text-xs text-slate-500">
                          {session.user.dmo.name}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <UserRound />
                    {t.account}
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Settings2 />
                    {t.preferences}
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <BellDot />
                    {t.notifications}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => void handleLogout()}
                >
                  <LogOut />
                  {t.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

function getInitials(name?: string) {
  if (!name) {
    return 'MC'
  }

  const parts = name.trim().split(/\s+/).slice(0, 2)

  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
}
