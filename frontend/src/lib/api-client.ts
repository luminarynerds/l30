import { getAccessToken } from '../utils/tokenStore'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

interface RequestOptions {
  method?: string
  params?: Record<string, any>
  body?: string
  headers?: Record<string, string>
  token?: string
}

export async function apiClient<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, headers = {}, token: explicitToken } = options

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

  const token = explicitToken || getAccessToken()
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body ? { body } : {}),
  })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const errorBody = await res.json()
      detail = errorBody.detail || detail
    } catch { /* ignore parse errors */ }
    const err = new Error(detail) as any
    err.status = res.status
    err.detail = detail
    throw err
  }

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

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

export function getUserMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.startsWith('API error:')) return fallback
  return fallback
}
