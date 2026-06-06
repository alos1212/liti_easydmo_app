import { clearAuthSession, readAuthSession, writeAuthSession } from '@/services/auth/auth-session'
import type {
  AuthSession,
  LoginPayload,
  LoginResponse,
  ProfileResponse,
} from '@/services/auth/types'
import { apiRequest } from '@/services/http/api-client'

async function login(payload: LoginPayload) {
  const response = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    auth: false,
    body: {
      login: payload.login,
      password: payload.password,
      device_name: payload.deviceName ?? 'easy-dmo-web',
    },
  })

  const session = mapSession(response)
  writeAuthSession(session)

  return session
}

async function me() {
  const response = await apiRequest<ProfileResponse>('/auth/me')

  return response.data.user
}

async function logout() {
  await apiRequest<{ message: string }>('/auth/logout', {
    method: 'POST',
  })

  clearAuthSession()
}

function mapSession(response: LoginResponse): AuthSession {
  return {
    token: response.data.token,
    tokenType: response.data.token_type,
    user: response.data.user,
  }
}

export const authService = {
  login,
  me,
  logout,
  readSession: readAuthSession,
  clearSession: clearAuthSession,
}
