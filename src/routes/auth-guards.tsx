import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/hooks/use-auth'

export function ProtectedRoute() {
  const { isAuthenticated, isReady } = useAuth()
  const location = useLocation()

  if (!isReady) {
    return <AuthGateLoading />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isReady } = useAuth()

  if (!isReady) {
    return <AuthGateLoading />
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

function AuthGateLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0a2e68] text-[#f5f7fb]">
      <div className="rounded-3xl border border-[#c98506]/25 bg-[#0a2e68]/80 px-8 py-6 text-center shadow-2xl shadow-black/30">
        <p className="text-sm uppercase tracking-[0.24em] text-[#c98506]">EASY DMO</p>
        <p className="mt-2 text-sm text-slate-300">Loading workspace...</p>
      </div>
    </main>
  )
}
