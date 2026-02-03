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

// Analytics domain
export * from './analytics-api'

// Inventory domain
export * from './inventory-api'

// Announcements domain
export * from './announcements-api'

// Knowledge Base domain
export * from './knowledge-base-api'

// Acquisition domain (funds, vendors, selection list, external search)
export * from './acquisition-api'

// Training domain (skills, cohorts)
export * from './training-api'

// Reading Gamification domain (leaderboard, achievements, community)
export * from './reading-gamification-api'

// Reading Minutes domain (children's reading time tracking)
export * from './reading-minutes-api'

// Learning Paths domain
export * from './learning-paths-api'

// Certificates domain
export * from './certificates-api'

// Notifications domain
export * from './notifications-api'

// Cataloging domain (Z39.50 copy cataloging)
export * from './cataloging-api'

// Patron Segmentation domain (tags, groups)
export * from './patron-segmentation-api'

// Library Agents domain (AI assistants)
export * from './library-agents-api'

// Streaming Services domain (Hoopla, Kanopy)
export * from './streaming-api'

// Branch/Location domain (branch finder, bookmobiles)
export * from './branch-api'

// Legal Resources domain (forms, guides, clinics, providers)
export * from './legal-api'

// Book Challenges and Intellectual Freedom domain
export * from './book-challenges-api'

// Board Committees domain
export * from './board-committees-api'

// Board Motions domain (motions and resolutions)
export * from './board-motions-api'

// Recommendations and Similar Items domain
export * from './recommendations-api'

// CIPA Compliance domain (Internet Safety Policy, Filter Bypass, Computer Sessions)
export * from './cipa-compliance-api'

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
  async post<T = unknown, D = unknown>(url: string, data?: D): Promise<T> {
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
  async put<T = unknown, D = unknown>(url: string, data: D): Promise<T> {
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
