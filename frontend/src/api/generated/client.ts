/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Type-safe API client generated from the backend OpenAPI specification.
 *
 * Uses openapi-fetch to provide fully typed request/response handling.
 * Auth (bearer token injection + silent refresh on 401) is handled via middleware,
 * preserving the same behavior as the hand-written fetchApi() in lib/api-client.ts.
 *
 * Usage:
 *   import { api } from '@/api/generated/client'
 *
 *   // Fully typed — path, params, body, and response are all inferred from the spec.
 *   const { data, error } = await api.GET('/api/v1/catalog')
 *   const { data, error } = await api.POST('/api/v1/auth/login', {
 *     body: { email: 'user@example.com', password: 'secret' },
 *   })
 */

import createClient from 'openapi-fetch'
import type { Middleware } from 'openapi-fetch'
import type { paths } from './schema'
import { API_BASE } from '@/api/types'
import { getAccessToken, setAccessToken } from '@/utils/tokenStore'

// ---------------------------------------------------------------------------
// Auth middleware — injects Bearer token and handles silent 401 refresh
// ---------------------------------------------------------------------------

let _refreshPromise: Promise<string | null> | null = null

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

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = getAccessToken()
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }
    return request
  },

  async onResponse({ request, response }) {
    // Skip auth retry for auth endpoints to avoid infinite loops
    if (request.url.includes('/auth/')) return response
    if (response.status !== 401) return response

    const newToken = await attemptTokenRefresh()
    if (!newToken) return response

    // Retry the original request with the new token
    const retryRequest = new Request(request, {
      headers: new Headers(request.headers),
    })
    retryRequest.headers.set('Authorization', `Bearer ${newToken}`)
    return fetch(retryRequest)
  },
}

// ---------------------------------------------------------------------------
// Client instance
// ---------------------------------------------------------------------------

export const api = createClient<paths>({
  baseUrl: API_BASE.startsWith('http') ? API_BASE : `${globalThis.location?.origin ?? ''}${API_BASE}`,
  credentials: 'include', // Required for httpOnly refresh cookie
})

api.use(authMiddleware)

// ---------------------------------------------------------------------------
// Re-export generated types for convenience
// ---------------------------------------------------------------------------

export type { paths }
export type { components } from './schema'
