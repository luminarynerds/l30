// ==================== API Client Factory ====================
// Centralized API client configuration and instantiation
// Handles authentication, error handling, and request/response formatting

import { getAccessToken } from '../utils/tokenStore'

/**
 * Simple API helper that automatically includes the access token from memory.
 * The token is stored in memory only (not localStorage) for XSS protection.
 *
 * Usage:
 *   const data = await api.get('${API_BASE}/patrons/123')
 *   const created = await api.post('${API_BASE}/patrons', { name: 'John' })
 *   const updated = await api.put('${API_BASE}/patrons/123', { name: 'Jane' })
 *   const patched = await api.patch('${API_BASE}/patrons/123', { name: 'Jan' })
 *   await api.delete('${API_BASE}/patrons/123')
 */
const api = {
  async get<T = unknown>(url: string, options?: { params?: Record<string, unknown> }): Promise<T> {
    const token = getAccessToken()
    let finalUrl = url
    if (options?.params) {
      const searchParams = new URLSearchParams()
      for (const [key, value] of Object.entries(options.params)) {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value))
        }
      }
      const qs = searchParams.toString()
      if (qs) finalUrl += (url.includes('?') ? '&' : '?') + qs
    }
    const res = await fetch(finalUrl, { credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async post<T = unknown, D = unknown>(url: string, data?: D): Promise<T> {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: data ? JSON.stringify(data) : null,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async put<T = unknown, D = unknown>(url: string, data: D): Promise<T> {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async patch<T = unknown, D = unknown>(url: string, data: D): Promise<T> {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async delete(url: string) {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: "DELETE",
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request failed" }))
      throw { status: res.status, message: err.detail || "Request failed" }
    }
    return res.status === 204 ? null : res.json()
  },
}

export { api }
export default api
