import { clearAuthSession, readAuthSession } from '@/services/auth/auth-session'

const INTERNAL_API_PREFIX = '/internal-api'
type JsonBody = Record<string, unknown>

type TransportBody =
  | string
  | Blob
  | FormData
  | URLSearchParams
  | ArrayBuffer
  | ArrayBufferView
  | JsonBody

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  auth?: boolean
  body?: TransportBody | undefined
}

export class ApiError extends Error {
  status: number
  payload: unknown

  constructor(message: string, status: number, payload: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function apiRequest<T>(
  path: string,
  { auth = true, body, headers, ...init }: ApiRequestOptions = {},
) {
  const requestHeaders = new Headers(headers)
  const session = auth ? readAuthSession() : null
  const shouldSerializeJson = isJsonBody(body)

  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', 'application/json')
  }

  if (shouldSerializeJson && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  if (session?.token && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `${session.tokenType} ${session.token}`)
  }

  const response = await fetch(`${INTERNAL_API_PREFIX}${path}`, {
    ...init,
    headers: requestHeaders,
    body: serializeBody(body),
  })

  const payload = await parseResponse(response)

  if (!response.ok) {
    if (response.status === 401) {
      clearAuthSession()
    }

    throw new ApiError(getErrorMessage(payload, response.status), response.status, payload)
  }

  return payload as T
}

function serializeBody(
  body: ApiRequestOptions['body'],
): BodyInit | undefined {
  if (body === undefined) {
    return undefined
  }

  if (isJsonBody(body)) {
    return JSON.stringify(body)
  }

  return body as BodyInit
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get('content-type') || ''

  if (contentType.includes('application/json')) {
    return response.json()
  }

  const text = await response.text()

  return text ? { message: text } : null
}

function getErrorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === 'object') {
    const payloadRecord = payload as {
      message?: unknown
      errors?: Record<string, unknown>
    }

    if (typeof payloadRecord.message === 'string' && payloadRecord.message.trim()) {
      return payloadRecord.message
    }

    const firstFieldError = payloadRecord.errors
      ? Object.values(payloadRecord.errors).find((value) => {
          return Array.isArray(value) && typeof value[0] === 'string'
        })
      : null

    if (Array.isArray(firstFieldError) && typeof firstFieldError[0] === 'string') {
      return firstFieldError[0]
    }
  }

  return `Request failed with status ${status}.`
}

function isJsonBody(body: ApiRequestOptions['body']): body is JsonBody {
  if (body === undefined || body === null) {
    return false
  }

  if (typeof body !== 'object') {
    return false
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return false
  }

  if (body instanceof URLSearchParams || body instanceof Blob || body instanceof ArrayBuffer) {
    return false
  }

  if (ArrayBuffer.isView(body)) {
    return false
  }

  return true
}
