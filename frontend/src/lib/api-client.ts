import { API_BASE } from '@/api/types'

/**
 * Centralized API client for consistent error handling and request management.
 * Replaces duplicated fetch logic across service files.
 */

// ==================== Types ====================

export interface ApiError extends Error {
  status: number
  statusText: string
  detail?: string
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Request body - will be JSON.stringify'd if object */
  body?: unknown
  /** Bearer token for Authorization header */
  token?: string
  /** Skip JSON parsing of response (for void/empty responses) */
  skipJsonParse?: boolean
}

// ==================== Error Handling ====================

function createApiError(status: number, statusText: string, detail?: string): ApiError {
  const message = detail || statusText || `Request failed with status ${status}`
  const error = new Error(message) as ApiError
  error.name = 'ApiError'
  error.status = status
  error.statusText = statusText
  error.detail = detail
  return error
}

async function parseErrorResponse(res: Response): Promise<string | undefined> {
  try {
    const data = await res.json()
    return data.detail || data.message || data.error
  } catch {
    return undefined
  }
}

// ==================== Core Fetch Wrapper ====================

/**
 * Centralized fetch wrapper with consistent error handling.
 *
 * @example
 * // GET request
 * const user = await fetchApi<User>('/auth/me', ...(token ? { token } : {}))
 *
 * @example
 * // POST request with body
 * const result = await fetchApi<TokenResponse>('/auth/login', {
 *   method: 'POST',
 *   body: { username, password }
 * })
 *
 * @example
 * // DELETE request (no response body)
 * await fetchApi('/items/123', { method: 'DELETE', token, skipJsonParse: true })
 */
export async function fetchApi<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, token, skipJsonParse, ...fetchOptions } = options

  // Build headers
  const headers: HeadersInit = {
    ...(fetchOptions.headers as Record<string, string>),
  }

  // Add Content-Type for JSON bodies
  if (body !== undefined && !(body instanceof FormData) && !(body instanceof URLSearchParams)) {
    headers['Content-Type'] = 'application/json'
  }

  // Add Authorization header
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  // Build request
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`
  const request: RequestInit = {
    ...fetchOptions,
    headers,
    credentials: 'include', // Required for httpOnly cookie handling
  }

  // Handle body
  if (body !== undefined) {
    if (body instanceof FormData || body instanceof URLSearchParams) {
      request.body = body
    } else {
      request.body = JSON.stringify(body)
    }
  }

  // Execute request
  const res = await fetch(url, request)

  // Handle errors
  if (!res.ok) {
    const detail = await parseErrorResponse(res)
    throw createApiError(res.status, res.statusText, detail)
  }

  // Parse response
  if (skipJsonParse || res.status === 204) {
    return undefined as T
  }

  return res.json()
}

// ==================== Convenience Methods ====================

/** GET request helper */
export function get<T>(endpoint: string, token?: string): Promise<T> {
  return fetchApi<T>(endpoint, { method: 'GET', ...(token ? { token } : {}) })
}

/** POST request helper */
export function post<T>(endpoint: string, body?: unknown, token?: string): Promise<T> {
  return fetchApi<T>(endpoint, { method: 'POST', body, ...(token ? { token } : {}) })
}

/** PUT request helper */
export function put<T>(endpoint: string, body?: unknown, token?: string): Promise<T> {
  return fetchApi<T>(endpoint, { method: 'PUT', body, ...(token ? { token } : {}) })
}

/** PATCH request helper */
export function patch<T>(endpoint: string, body?: unknown, token?: string): Promise<T> {
  return fetchApi<T>(endpoint, { method: 'PATCH', body, ...(token ? { token } : {}) })
}

/** DELETE request helper */
export function del<T = void>(endpoint: string, token?: string): Promise<T> {
  return fetchApi<T>(endpoint, { method: 'DELETE', ...(token ? { token } : {}), skipJsonParse: true })
}

// ==================== Error Type Guards ====================

/** Check if an error is an ApiError */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && 'status' in error
}

/** Get user-friendly error message */
export function getErrorMessage(error: unknown, fallback = 'An error occurred'): string {
  if (isApiError(error)) {
    return error.detail || error.message || fallback
  }
  if (error instanceof Error) {
    return error.message || fallback
  }
  // Handle objects with message property
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = (error as { message: unknown }).message
    if (typeof msg === 'string') return msg
  }
  return fallback
}

/** Type guard for error objects with message property */
export function hasErrorMessage(error: unknown): error is { message: string } {
  return (
    error !== null &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  )
}
