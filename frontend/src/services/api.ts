// ==================== Re-exports from Domain Files ====================

// Shared types
export * from './types'

// Auth domain
export * from './auth-api'

// Catalog domain
export * from './catalog-api'

// Circulation domain (includes placeHold moved from catalog)
export * from './circulation-api'

// Events domain
export * from './events-api'

// Reading Programs domain
export * from './reading-programs-api'

// Staff domain
export * from './staff-api'

// Collections domain (favorites & reading lists)
export * from './collections-api'

// Lifecycle domain
export * from './lifecycle-api'

// Community domain (staff bios, Ernie, cookies)
export * from './community-api'

// AI Tools domain
export * from './ai-tools-api'

// ==================== Default Export Helper ====================

import { getAccessToken } from '../utils/tokenStore'

/**
 * Simple API helper that automatically includes the access token from memory.
 * The token is stored in memory only (not localStorage) for XSS protection.
 */
const api = {
  async get(url: string) {
    const token = getAccessToken()
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async post(url: string, data?: any) {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: data ? JSON.stringify(data) : null,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async put(url: string, data: any) {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'PUT',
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
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request failed" }))
      throw { status: res.status, message: err.detail || "Request failed" }
    }
    return res.status === 204 ? null : res.json()
  },
}

export default api
