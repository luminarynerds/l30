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
// Note: staff-api exports conflict with catalog-api and circulation-api
// Import directly from './staff-api' when needed
// export * from './staff-api'

// Collections domain (favorites & reading lists)
export * from './collections-api'

// Lifecycle domain
export * from './lifecycle-api'

// Community domain (staff bios, Ernie, cookies)
export * from './community-api'

// AI Tools domain
export * from './ai-tools-api'

// AI Settings domain (admin AI configuration)
export * from './ai-settings-api'

// Analytics domain
// Note: analytics-api exports conflict with staff-api (getInventorySummary, getOverdueItems)
// Import directly from './analytics-api' when needed
// export * from './analytics-api'

// Admin Analytics domain (staff/admin dashboards)
// Note: admin-analytics-api exports conflict with analytics-api (StatsMetadata, TrendData)
// Import directly from './admin-analytics-api' when needed
// export * from './admin-analytics-api'

// Inventory domain
// Note: inventory-api exports conflict with staff-api
// Import directly from './inventory-api' when needed
// export * from './inventory-api'

// Announcements domain
export * from './announcements-api'

// Knowledge Base domain
export * from './knowledge-base-api'

// Acquisition domain (funds, vendors, selection list, external search)
export * from './acquisition-api'

// Training domain (skills, cohorts)
export * from './training-api'

// Reading Gamification domain (leaderboard, achievements, community)
// Note: reading-gamification-api exports conflict with other modules (LeaderboardEntry, getReadingLeaderboard)
// Import directly from './reading-gamification-api' when needed
// export * from './reading-gamification-api'

// Reading Minutes domain (children's reading time tracking)
export * from './reading-minutes-api'

// Learning Paths domain
export * from './learning-paths-api'

// Certificates domain
export * from './certificates-api'

// Notifications domain
export * from './notifications-api'

// Panic Alert domain (staff safety system)
export * from './panic-alert-api'

// Cataloging domain (Z39.50 copy cataloging)
export * from './cataloging-api'

// Z39.50 Cataloging domain (dedicated Z39.50 copy cataloging service)
// Note: z3950-cataloging-api exports conflict with cataloging-api (Z3950 types and functions)
// Import directly from './z3950-cataloging-api' when needed
// export * from './z3950-cataloging-api'

// LCSH domain (Library of Congress Subject Headings)
export * from './lcsh-api'

// Patron Segmentation domain (tags, groups)
export * from './patron-segmentation-api'

// Library Agents domain (AI assistants)
// Note: library-agents-api exports conflict with knowledge-base-api
// Import directly from './library-agents-api' when needed
// export * from './library-agents-api'

// Streaming Services domain (Hoopla, Kanopy)
export * from './streaming-api'

// Tech Support domain (classes, help options, resources)
export * from './tech-support-api'

// Branch/Location domain (branch finder, bookmobiles)
export * from './branch-api'

// Legal Resources domain (forms, guides, clinics, providers)
export * from './legal-api'

// Book Challenges and Intellectual Freedom domain
// Note: book-challenges-api exports conflict with community-api (createResource)
// Import directly from './book-challenges-api' when needed
// export * from './book-challenges-api'

// Board Committees domain
export * from './board-committees-api'

// Board Motions domain (motions and resolutions)
export * from './board-motions-api'

// Recommendations and Similar Items domain
export * from './recommendations-api'

// CIPA Compliance domain (Internet Safety Policy, Filter Bypass, Computer Sessions)
// Note: cipa-compliance-api exports conflict with types module (MessageResponse)
// Import directly from './cipa-compliance-api' when needed
// export * from './cipa-compliance-api'

// Public Records domain (FOIA and state public records requests)
export * from './public-records-api'

// HomeDelivery Delivery Service domain (applications, enrollments, volunteers, deliveries, routes, reports)
export * from './homeDeliveryApi'

// Patron Claims Returned domain (disputes for returned items)
// Note: patron-claims-returned-api exports conflict with staff-api (ClaimDisputeStatus, fileClaim)
// Import directly from './patron-claims-returned-api' when needed
// export * from './patron-claims-returned-api'

// State Compliance domain (confidentiality, retention, law enforcement, VPAT)
export * from './state-compliance-api'

// Financial Reports domain (revenue, fines, payment methods, aging reports)
// Note: financial-reports-api exports conflict with acquisition-api (Fund)
// Import directly from './financial-reports-api' when needed
// export * from './financial-reports-api'

// API Status domain (health monitoring)
export * from './api-status-api'

// System Status domain (transparent health reporting, offline mode, auto-save)
export * from './system-status-api'

// Indie Author domain (indie authors, ebooks, discovery, engagement, reading lists, recommendations)
// Note: indie-api exports conflict with catalog-api and recommendations-api (ContentRating, getPersonalizedRecommendations)
// Import directly from './indie-api' when needed
// export * from './indie-api'

// Organization Features domain (feature toggles and configuration)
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

// Public Reading Lists domain (discovery and browse)
export * from './reading-lists-public-api'

// SPARQL Endpoint domain (SPARQL queries, service description, prefixes, examples)
export * from './sparql-api'

// Social Sharing domain (track, stats, analytics)
// Note: social-sharing-api exports conflict with admin-analytics-api (PlatformBreakdown)
// Import directly from './social-sharing-api' when needed
// export * from './social-sharing-api'

// Law Enforcement domain (restricted access - DIRECTOR, LEGAL, ADMIN, SUPER_ADMIN only)
// Note: law-enforcement-api exports conflict with public-records-api and strategic-api (AuditLogResponse, REQUEST_TYPE_LABELS, createTemplate, listTemplates, UpcomingDeadline)
// Import directly from './law-enforcement-api' when needed
// export * from './law-enforcement-api'

// Strategic Planning domain (plans, goals, milestones, templates, analytics)
// Note: strategic-api exports conflict with law-enforcement-api
// Import directly from './strategic-api' when needed
// export * from './strategic-api'

// SMS Notification domain (phone verification, SMS preferences, staff messaging)
export * from './sms-api'

// PTO Management domain (time off requests, balances, approvals)
export * from './pto-api'

// ==================== Default Export Helper ====================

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
