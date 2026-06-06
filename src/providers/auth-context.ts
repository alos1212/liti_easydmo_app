import { createContext } from 'react'

import type {
  AuthSession,
  AuthenticatedUser,
  LoginPayload,
} from '@/services/auth/types'

export type AuthContextValue = {
  isAuthenticated: boolean
  isReady: boolean
  session: AuthSession | null
  user: AuthenticatedUser | null
  signIn: (payload: LoginPayload) => Promise<AuthSession>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
