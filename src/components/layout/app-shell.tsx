import { Outlet } from 'react-router-dom'

import { AppSidebar } from '@/components/layout/app-sidebar'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { useAuth } from '@/hooks/use-auth'
import { buildBrandingCssVariables, resolveBranding } from '@/lib/branding'

export function AppShell() {
  const { user } = useAuth()
  const shellStyles = buildBrandingCssVariables(resolveBranding(user?.dmo))

  return (
    <SidebarProvider style={shellStyles}>
      <AppSidebar />
      <SidebarInset className="bg-[#ffffff]">
        <header
          className="sticky top-0 z-20 border-b bg-[#ffffff]/92 px-4 py-3 backdrop-blur md:px-6"
          style={{ borderColor: 'var(--theme-primary)' }}
        >
          <div className="flex items-center">
            <SidebarTrigger
              className="border bg-white hover:bg-[#f5f8ff]"
              style={{
                borderColor: 'var(--theme-primary)',
                color: 'var(--theme-primary)',
              }}
            />
          </div>
        </header>

        <main className="px-4 py-6 md:px-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
