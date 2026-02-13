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

// AI Settings domain (admin AI configuration)
export * from './ai-settings-api'

// Analytics domain
export * from './analytics-api'

// Admin Analytics domain (staff/admin dashboards)
export * from './admin-analytics-api'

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

// Panic Alert domain (staff safety system)
export * from './panic-alert-api'

// Cataloging domain (Z39.50 copy cataloging)
export * from './cataloging-api'

// Z39.50 Cataloging domain (dedicated Z39.50 copy cataloging service)
export * from './z3950-cataloging-api'

// LCSH domain (Library of Congress Subject Headings)
export * from './lcsh-api'

// Patron Segmentation domain (tags, groups)
export * from './patron-segmentation-api'

// Library Agents domain (AI assistants)
export * from './library-agents-api'

// Streaming Services domain (Hoopla, Kanopy)
export * from './streaming-api'

// Tech Support domain (classes, help options, resources)
export * from './tech-support-api'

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

// Public Records domain (FOIA and state public records requests)
export * from './public-records-api'

// Homebound Delivery Service domain (applications, enrollments, volunteers, deliveries, routes, reports)
export * from './homeboundApi'

// Patron Claims Returned domain (disputes for returned items)
export * from './patron-claims-returned-api'

// State Compliance domain (confidentiality, retention, law enforcement, VPAT)
export * from './state-compliance-api'

// Financial Reports domain (revenue, fines, payment methods, aging reports)
export * from './financial-reports-api'

// API Status domain (health monitoring)
export * from './api-status-api'

// System Status domain (transparent health reporting, offline mode, auto-save)
export * from './system-status-api'

// Indie Author domain (indie authors, ebooks, discovery, engagement, reading lists, recommendations)
export * from './indie-api'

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
export * from './social-sharing-api'

// Law Enforcement domain (restricted access - DIRECTOR, LEGAL, ADMIN, SUPER_ADMIN only)
export * from './law-enforcement-api'

// Strategic Planning domain (plans, goals, milestones, templates, analytics)
export * from './strategic-api'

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
