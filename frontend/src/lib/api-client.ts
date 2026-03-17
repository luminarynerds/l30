import { getAccessToken } from '../utils/tokenStore'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

export class ApiError extends Error {
  status: number
  detail: string
  isAuthError: boolean
  userMessage?: string

  constructor(message: string, status: number, detail: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.isAuthError = status === 401 || status === 403
    this.userMessage = detail
  }
}

interface RequestOptions {
  method?: string
  params?: Record<string, any>
  body?: any
  headers?: Record<string, string>
  token?: string
  skipJsonParse?: boolean
  timeoutMs?: number
  signal?: AbortSignal
  responseType?: string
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
    throw new ApiError(detail, res.status, detail)
  }

  if (skipJsonParse) return undefined as T

  return res.json()
}

// Alias used by most API modules
export const fetchApi = apiClient

// Convenience methods
export function get<T = any>(path: string, params?: Record<string, any>): Promise<T> {
  const opts: RequestOptions = { method: 'GET' }
  if (params) opts.params = params
  return apiClient<T>(path, opts)
}

export function post<T = any>(path: string, data?: any): Promise<T> {
  return apiClient<T>(path, { method: 'POST', body: data ? JSON.stringify(data) : undefined })
}

// Error utilities
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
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

// Drop-in replacement for the old api/client.ts object.
// Accepts full URLs (with API_BASE prefix) for backward compatibility.
function stripBase(url: string): string {
  if (url.startsWith(API_BASE)) return url.slice(API_BASE.length)
  return url
}

export const api = {
  async get<T = any>(url: string, options?: { params?: Record<string, any> }): Promise<T> {
    const opts: RequestOptions = { method: 'GET' }
    if (options?.params) opts.params = options.params
    return apiClient<T>(stripBase(url), opts)
  },
  async post<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'POST', body: data ? JSON.stringify(data) : undefined })
  },
  async put<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'PUT', body: data ? JSON.stringify(data) : undefined })
  },
  async patch<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'PATCH', body: data ? JSON.stringify(data) : undefined })
  },
  async delete<T = any>(url: string): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'DELETE' })
  },
}

export default api
