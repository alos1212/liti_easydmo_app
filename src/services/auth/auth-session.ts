import type { AuthSession } from '@/services/auth/types'

const AUTH_SESSION_KEY = 'easydmo.auth-session'
const LEGACY_AUTH_SESSION_KEYS = ['miracore.auth-session']

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function readStoredSession(storageKey: string) {
  const rawSession = window.localStorage.getItem(storageKey)

  if (!rawSession) {
    return null
  }

  try {
    return JSON.parse(rawSession) as AuthSession
  } catch {
    window.localStorage.removeItem(storageKey)
    return null
  }
}

export function readAuthSession() {
  if (!canUseStorage()) {
    return null
  }

  const currentSession = readStoredSession(AUTH_SESSION_KEY)

  if (currentSession) {
    return currentSession
  }

  for (const storageKey of LEGACY_AUTH_SESSION_KEYS) {
    const legacySession = readStoredSession(storageKey)

    if (!legacySession) {
      continue
    }

    writeAuthSession(legacySession)
    window.localStorage.removeItem(storageKey)

    return legacySession
  }

  return null
}

export function writeAuthSession(session: AuthSession) {
  if (!canUseStorage()) {
    return
  }

  window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session))
}

export function clearAuthSession() {
  if (!canUseStorage()) {
    return
  }

  window.localStorage.removeItem(AUTH_SESSION_KEY)

  for (const storageKey of LEGACY_AUTH_SESSION_KEYS) {
    window.localStorage.removeItem(storageKey)
  }
}
