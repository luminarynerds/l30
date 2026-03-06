import { API_BASE } from '@/api/types'
import { BRAND_ERROR_MESSAGES } from '@/constants/brandMessages'
import { getAccessToken, setAccessToken } from '@/utils/tokenStore'

/**
 * Centralized API client for consistent error handling and request management.
 * Replaces duplicated fetch logic across service files.
 */

// ==================== Types ====================

export interface ApiError extends Error {
  status: number
  statusText: string
  detail?: string
  details?: Array<Record<string, unknown>> // Structured error details (e.g. problem resolution data)
  userMessage?: string // Brand-friendly message for display to users
  isNetworkError?: boolean
  isAuthError?: boolean
  isServerError?: boolean
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Request body - will be JSON.stringify'd if object */
  body?: unknown
  /** Bearer token for Authorization header */
  token?: string
  /** Skip JSON parsing of response (for void/empty responses) */
  skipJsonParse?: boolean
  /** Request timeout in milliseconds (default: 12s) */
  timeoutMs?: number
}

const DEFAULT_REQUEST_TIMEOUT_MS = 12_000

const AUTH_REQUIRED_ROOT_SEGMENTS = new Set([
  'staff',
  'admin',
  'acquisition',
  'inventory',
  'streaming',
  'analytics',
  'panic-alerts',
])

const AUTH_REQUIRED_EXACT_PREFIXES = [
  '/patrons/me/',
  '/reading/pending',
  '/catalog/check-duplicates',
  '/releases/librarian/',
]

function endpointRequiresAuth(endpoint: string): boolean {
  if (AUTH_REQUIRED_EXACT_PREFIXES.some((prefix) => endpoint.startsWith(prefix))) {
    return true
  }

  const [pathWithoutQuery] = endpoint.split('?')
  const firstSegment = pathWithoutQuery.replace(/^\//, '').split('/')[0]

  return AUTH_REQUIRED_ROOT_SEGMENTS.has(firstSegment)
}

// ==================== Error Handling ====================

/**
 * Get brand-friendly error message based on HTTP status code
 */
function getUserFriendlyMessage(status: number, detail?: string): string {
  // If we have a detail from the server, use it if it's user-friendly
  if (detail && typeof detail === 'string' && !detail.includes('Error:') && !detail.includes('Exception')) {
    return detail
  }

  // Otherwise use brand-friendly messages based on status code
  switch (status) {
    case 400:
      return 'Please check your input and try again.'
    case 401:
      return BRAND_ERROR_MESSAGES.access.unauthorized
    case 403:
      return BRAND_ERROR_MESSAGES.access.forbidden
    case 404:
      return BRAND_ERROR_MESSAGES.access.notFound
    case 408:
      return BRAND_ERROR_MESSAGES.network.timeout
    case 429:
      return BRAND_ERROR_MESSAGES.auth.rateLimited
    case 500:
    case 502:
    case 503:
    case 504:
      return BRAND_ERROR_MESSAGES.network.serverUnavailable
    default:
      if (status >= 500) {
        return BRAND_ERROR_MESSAGES.network.serverUnavailable
      }
      return BRAND_ERROR_MESSAGES.fallback.generic
  }
}

function createApiError(status: number, statusText: string, detail?: string, details?: Array<Record<string, unknown>>): ApiError {
  const message = detail || statusText || `Request failed with status ${status}`
  const userMessage = getUserFriendlyMessage(status, detail)

  const error = new Error(message) as ApiError
  error.name = 'ApiError'
  error.status = status
  error.statusText = statusText
  error.detail = detail
  error.details = details
  error.userMessage = userMessage

  // Categorize error type for easier handling
  error.isNetworkError = status === 0 || status === 408 || status >= 500
  error.isAuthError = status === 401 || status === 403
  error.isServerError = status >= 500

  return error
}

interface ParsedError {
  detail?: string
  details?: Array<Record<string, unknown>>
}

async function parseErrorResponse(res: Response): Promise<ParsedError> {
  try {
    const data = await res.json()
    const parsed: ParsedError = {}

    // Backend may return { error: { code, message, details } } for structured errors
    if (data.detail && typeof data.detail === 'string') {
      parsed.detail = data.detail
    } else if (data.message && typeof data.message === 'string') {
      parsed.detail = data.message
    } else if (data.error) {
      if (typeof data.error === 'string') {
        parsed.detail = data.error
      } else if (typeof data.error === 'object') {
        if (typeof data.error.message === 'string') parsed.detail = data.error.message
        if (Array.isArray(data.error.details)) parsed.details = data.error.details
      }
    } else if (data.detail && typeof data.detail === 'object') {
      // FastAPI validation errors: { detail: [{ msg, loc, type }] }
      if (Array.isArray(data.detail)) {
        parsed.detail = data.detail.map((d: { msg?: string }) => d.msg || String(d)).join('; ')
      }
    }

    return parsed
  } catch {
    return {}
  }
}

// ==================== Token Refresh Interceptor ====================

// Shared promise to prevent concurrent refresh attempts
let _refreshPromise: Promise<string | null> | null = null

/**
 * Attempt to silently refresh the access token using the httpOnly refresh cookie.
 * Multiple concurrent calls share a single refresh request.
 */
async function attemptTokenRefresh(): Promise<string | null> {
  if (!_refreshPromise) {
    _refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        })
        if (!res.ok) return null
        const data = await res.json()
        const newToken: string | null = data.access_token ?? null
        if (newToken) setAccessToken(newToken)
        return newToken
      } catch {
        return null
      } finally {
        _refreshPromise = null
      }
    })()
  }
  return _refreshPromise
}

// ==================== Core Fetch Wrapper ====================

/**
 * Centralized fetch wrapper with consistent error handling.
 *
 * @example
 * // GET request
 * const user = await fetchApi<User>('/auth/me', { token })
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
  const { body, token, skipJsonParse, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, ...fetchOptions } = options
  const accessToken = token || getAccessToken() || undefined

  // Avoid sending known auth-protected requests when the user is not authenticated.
  // This prevents noisy browser console 401/404/500 cascades on public screens.
  if (!accessToken && endpointRequiresAuth(endpoint)) {
    throw createApiError(401, 'Unauthorized', 'Authentication required')
  }

  // Build headers
  const headers: HeadersInit = {
    ...(fetchOptions.headers as Record<string, string>),
  }

  // Add Content-Type for JSON bodies
  if (body !== undefined && !(body instanceof FormData) && !(body instanceof URLSearchParams)) {
    headers['Content-Type'] = 'application/json'
  }

  // Add Authorization header
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  // Build request
  // Guard against double-prefixing: some callers already prepend API_BASE themselves
  const url = endpoint.startsWith('http') || endpoint.startsWith(API_BASE)
    ? endpoint
    : `${API_BASE}${endpoint}`
  const request: RequestInit = {
    ...fetchOptions,
    headers,
    credentials: 'include', // Required for httpOnly cookie handling
  }

  const timeoutController = new AbortController()
  const externalSignal = fetchOptions.signal

  const onExternalAbort = () => {
    timeoutController.abort()
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      timeoutController.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  request.signal = timeoutController.signal

  const timeoutId = setTimeout(() => {
    timeoutController.abort()
  }, timeoutMs)

  // Handle body
  if (body !== undefined) {
    if (body instanceof FormData || body instanceof URLSearchParams) {
      request.body = body
    } else {
      request.body = JSON.stringify(body)
    }
  }

  // Execute request
  let res: Response

  try {
    res = await fetch(url, request)

  // 401 interceptor: if the access token expired mid-session, refresh and retry once.
  // Skip this for auth endpoints to avoid infinite loops.
    if (res.status === 401 && accessToken && !endpoint.includes('/auth/')) {
      const newToken = await attemptTokenRefresh()
      if (newToken) {
        const retryHeaders = { ...headers, Authorization: `Bearer ${newToken}` }
        res = await fetch(url, { ...request, headers: retryHeaders })
      }
    }
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createApiError(408, 'Request Timeout')
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }

  // Handle errors
  if (!res.ok) {
    const parsed = await parseErrorResponse(res)
    throw createApiError(res.status, res.statusText, parsed.detail, parsed.details)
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

/** Check if error is a network error (no connection, timeout, server down) */
export function isNetworkError(error: unknown): boolean {
  if (isApiError(error)) {
    return error.isNetworkError || false
  }
  if (error instanceof Error) {
    return error.message.toLowerCase().includes('network') ||
           error.message.toLowerCase().includes('fetch') ||
           error.message.toLowerCase().includes('offline')
  }
  return false
}

/** Check if error is an authentication error (401, 403) */
export function isAuthError(error: unknown): boolean {
  if (isApiError(error)) {
    return error.isAuthError || false
  }
  return false
}

/** Check if error is a server error (5xx) */
export function isServerError(error: unknown): boolean {
  if (isApiError(error)) {
    return error.isServerError || false
  }
  return false
}

/** Get user-friendly error message (for display to users) */
export function getUserMessage(error: unknown, fallback?: string): string {
  if (isApiError(error) && error.userMessage) {
    return error.userMessage
  }

  if (isApiError(error)) {
    return getUserFriendlyMessage(error.status, error.detail)
  }

  if (error instanceof Error) {
    // Don't show technical error messages to users
    return fallback || BRAND_ERROR_MESSAGES.fallback.generic
  }

  return fallback || BRAND_ERROR_MESSAGES.fallback.generic
}

/** Get technical error message (for logging/debugging) */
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

// ==================== Retry Helpers ====================

/**
 * Exponential backoff retry configuration
 */
export interface RetryConfig {
  maxRetries?: number
  baseDelay?: number
  maxDelay?: number
  retryableStatuses?: number[]
}

const defaultRetryConfig: Required<RetryConfig> = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
}

/**
 * Check if an error is retryable
 */
export function isRetryable(error: unknown, config: RetryConfig = {}): boolean {
  const { retryableStatuses } = { ...defaultRetryConfig, ...config }

  if (isApiError(error)) {
    return retryableStatuses.includes(error.status)
  }

  // Network errors are generally retryable
  if (isNetworkError(error)) {
    return true
  }

  return false
}

/**
 * Calculate retry delay with exponential backoff
 */
export function getRetryDelay(attempt: number, config: RetryConfig = {}): number {
  const { baseDelay, maxDelay } = { ...defaultRetryConfig, ...config }
  const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay)
  // Add jitter to prevent thundering herd
  return delay + Math.random() * 1000
}

/**
 * Retry a request with exponential backoff
 *
 * @example
 * ```tsx
 * const data = await retryRequest(
 *   () => fetchApi('/api/data', { token }),
 *   { maxRetries: 3 }
 * )
 * ```
 */
export async function retryRequest<T>(
  requestFn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const { maxRetries } = { ...defaultRetryConfig, ...config }

  let lastError: unknown

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await requestFn()
    } catch (error: unknown) {
      lastError = error

      // Don't retry if error is not retryable or we've exhausted retries
      if (!isRetryable(error, config) || attempt === maxRetries) {
        throw error
      }

      // Wait before retrying
      const delay = getRetryDelay(attempt, config)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw lastError
}
