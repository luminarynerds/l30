import { getAccessToken } from '../utils/tokenStore'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

interface RequestOptions {
  method?: string
  params?: Record<string, any>
  body?: any
  headers?: Record<string, string>
  token?: string
  skipJsonParse?: boolean
}

export async function apiClient<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, headers = {}, token: explicitToken, skipJsonParse } = options

  let url = `${API_BASE}${path}`
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    const qs = searchParams.toString()
    if (qs) url += `?${qs}`
  }

  const serializedBody = body != null
    ? (typeof body === 'string' ? body : JSON.stringify(body))
    : undefined

  const token = explicitToken || getAccessToken()
  const res = await fetch(url, {
    method,
    credentials: 'include', // Required so httpOnly refresh token cookie is sent on /auth/refresh and /auth/logout
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(serializedBody ? { body: serializedBody } : {}),
  })

  if (!res.ok) {
    let detail: string = res.statusText
    try {
      const errorBody = await res.json()
      const rawDetail = errorBody.detail
      if (typeof rawDetail === 'string') {
        detail = rawDetail
      } else if (Array.isArray(rawDetail)) {
        detail = rawDetail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join('; ')
      } else if (rawDetail) {
        detail = String(rawDetail)
      }
    } catch { /* ignore parse errors */ }
    const err = new Error(detail) as any
    err.status = res.status
    err.detail = detail
    throw err
  }

  if (skipJsonParse) return undefined as T

  return res.json()
}

// Alias used by most API modules
export const fetchApi = apiClient

// Convenience methods
export function get<T = any>(path: string, params?: Record<string, any>): Promise<T> {
  return apiClient<T>(path, { method: 'GET', params })
}

export function post<T = any>(path: string, data?: any): Promise<T> {
  return apiClient<T>(path, { method: 'POST', body: data ? JSON.stringify(data) : undefined })
}

// Error utilities
export function isApiError(error: unknown): error is Error {
  return error instanceof Error && error.message.startsWith('API error:')
}

export function getErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error) return error.message
  if (fallback) return fallback
  return String(error)
}

export function getUserMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.startsWith('API error:')) return fallback
  return fallback
}
