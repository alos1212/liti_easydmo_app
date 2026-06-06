import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AdminUsersPage } from '@/pages/admin-users-page'
import { DashboardPage } from '@/pages/dashboard-page'
import {
  DmoCreatePage,
  DmoDetailPage,
  DmoEditPage,
  DmoListPage,
} from '@/pages/dmo-page'
import { LoginPage } from '@/pages/login-page'
import { RolesPage } from '@/pages/roles-page'
import { AuthProvider } from '@/providers/auth-provider'
import { ProtectedRoute, PublicOnlyRoute } from '@/routes/auth-guards'

function App() {
  return (
    <TooltipProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="settings" element={<RolesPage />} />
                <Route path="settings/administrators" element={<AdminUsersPage />} />
                <Route path="settings/dmo" element={<DmoListPage />} />
                <Route path="settings/dmo/new" element={<DmoCreatePage />} />
                <Route path="settings/dmo/:dmoId" element={<DmoDetailPage />} />
                <Route path="settings/dmo/:dmoId/edit" element={<DmoEditPage />} />
                <Route path="settings/access" element={<Navigate to="/settings/administrators" replace />} />
                <Route path="settings/integrations" element={<Navigate to="/settings/dmo" replace />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  )
}

export default App
