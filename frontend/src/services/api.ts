// Re-exports from domain files.
export * from './types'

export * from './auth-api'

export * from './catalog-api'

// Includes placeHold moved from catalog.
export * from './circulation-api'

export * from './events-api'

export * from './reading-programs-api'

// staff-api exports conflict with catalog-api and circulation-api.

export * from './collections-api'

export * from './lifecycle-api'

export * from './community-api'

export * from './ai-tools-api'

export * from './ai-settings-api'

// analytics-api exports conflict with staff-api (getInventorySummary, getOverdueItems).

// admin-analytics-api exports conflict with analytics-api (StatsMetadata, TrendData).

// inventory-api exports conflict with staff-api.

export * from './announcements-api'

export * from './knowledge-base-api'

export * from './acquisition-api'

export * from './training-api'

// reading-gamification-api exports conflict with other modules.

export * from './reading-minutes-api'

export * from './learning-paths-api'

export * from './certificates-api'

export * from './notifications-api'

export * from './panic-alert-api'

export * from './cataloging-api'

// z3950-cataloging-api exports conflict with cataloging-api.

export * from './lcsh-api'

export * from './patron-segmentation-api'

// library-agents-api exports conflict with knowledge-base-api.

export * from './streaming-api'

export * from './tech-support-api'

export * from './branch-api'

export * from './legal-api'

// book-challenges-api exports conflict with community-api (createResource).

export * from './board-committees-api'

export * from './board-motions-api'

export * from './recommendations-api'

// cipa-compliance-api exports conflict with types module (MessageResponse).

export * from './public-records-api'

export * from './homeDeliveryApi'

// patron-claims-returned-api exports conflict with staff-api (ClaimDisputeStatus, fileClaim).

export * from './state-compliance-api'

// financial-reports-api exports conflict with acquisition-api (Fund).

export * from './api-status-api'

export * from './system-status-api'

// indie-api exports conflict with catalog-api and recommendations-api.

export * from './organization-features-api'

// Database Subscriptions domain (proxy configs, vendors, subscriptions, usage stats)
export {
  getSubscriptionDashboard,
  listSubscriptions,
  listProxyConfigs,
  deleteSubscription,
  getCategoryLabel,
  getStatusColor,
  listVendors,
  createDatabaseVendor,
  updateDatabaseVendor,
  deleteDatabaseVendor,
  getSubscriptionUsage,
  type DatabaseSubscription,
  type SubscriptionDashboard,
  type SubscriptionStatus,
  type DatabaseCategory,
  type DatabaseVendor,
  type DatabaseVendorCreate,
  type DatabaseVendorUpdate,
  type ProxyConfiguration,
  type DatabaseUsageStats,
} from './database-subscriptions-api'

export * from './reading-lists-public-api'

export * from './sparql-api'

// social-sharing-api exports conflict with admin-analytics-api (PlatformBreakdown).

// law-enforcement-api exports conflict with public-records-api and strategic-api.

// strategic-api exports conflict with law-enforcement-api.

export * from './sms-api'

export * from './pto-api'

import { getAccessToken } from '@/utils/tokenStore'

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
  async patch<T = unknown, D = unknown>(url: string, data: D): Promise<T> {
    const token = getAccessToken()
    const res = await fetch(url, {
      method: 'PATCH',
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

export { api }
export default api
