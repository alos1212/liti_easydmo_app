import {
  type PropsWithChildren,
  useEffect,
  useState,
} from 'react'

import { AuthContext, type AuthContextValue } from '@/providers/auth-context'
import { authService } from '@/services/auth/auth-service'
import { writeAuthSession } from '@/services/auth/auth-session'
import type {
  AuthSession,
  LoginPayload,
} from '@/services/auth/types'

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(() => authService.readSession())
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function syncSession() {
      const persistedSession = authService.readSession()

      if (!persistedSession) {
        if (isMounted) {
          setSession(null)
          setIsReady(true)
        }

        return
      }

      try {
        const user = await authService.me()
        const nextSession = {
          ...persistedSession,
          user,
        }

        if (!isMounted) {
          return
        }

        writeAuthSession(nextSession)
        setSession(nextSession)
      } catch {
        authService.clearSession()

        if (isMounted) {
          setSession(null)
        }
      } finally {
        if (isMounted) {
          setIsReady(true)
        }
      }
    }

    void syncSession()

    return () => {
      isMounted = false
    }
  }, [])

  async function signIn(payload: LoginPayload) {
    const nextSession = await authService.login(payload)
    setSession(nextSession)
    return nextSession
  }

  async function signOut() {
    try {
      await authService.logout()
    } catch {
      authService.clearSession()
    } finally {
      setSession(null)
    }
  }

  async function refreshSession() {
    const persistedSession = authService.readSession()

    if (!persistedSession) {
      setSession(null)
      return
    }

    const user = await authService.me()
    const nextSession = {
      ...persistedSession,
      user,
    }

    writeAuthSession(nextSession)
    setSession(nextSession)
  }

  const contextValue: AuthContextValue = {
    isAuthenticated: session !== null,
    isReady,
    session,
    user: session?.user ?? null,
    signIn,
    signOut,
    refreshSession,
  }

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
}
