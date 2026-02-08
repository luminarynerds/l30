// ==================== Main API Barrel Export ====================
// This file re-exports all APIs organized by domain for easy discovery and import

// Shared types and utilities
export * from './types'
export { api } from './api'

// Domain APIs
export * from './domains/patron'
export * from './domains/circulation'
export * from './domains/catalog'
export * from './domains/staff'
export * from './domains/makerspace'
export * from './domains/admin'
export * from './domains/content'
export * from './domains/services'

// Core/Shared APIs (cross-domain)
export * from './auth-api'
export * from './api-status-api'
export * from './organization-features-api'
export * from './announcements-api'
export * from './notifications-api'
export * from './events-api'
export * from './community-api'
export * from './knowledge-base-api'
export * from './training-api'
export * from './panic-alert-api'
export * from './library-agents-api'
export * from './streaming-api'
export * from './tech-support-api'
export * from './branch-api'
export * from './legal-api'
export * from './book-challenges-api'
export * from './public-records-api'
export * from './cipa-compliance-api'
export * from './sms-api'
export * from './ai-settings-api'
export * from './ai-tools-api'
export * from './analytics-api'
export * from './inventory-api'
export * from './collections-api'
export * from './lifecycle-api'
export * from './learning-api'
export * from './learning-paths-api'
export * from './certificates-api'
export * from './courses-api'
export * from './databases-api'
export * from './database-subscriptions-api'
export * from './consortium-api'
export * from './contentFlagService'
export * from './guide-feedback-api'
export * from './link-health-api'
export * from './marketing-api'
export * from './monitoring-api'
export * from './onboarding-api'
export * from './privacy-api'
export * from './releases-api'
export * from './reports-api'

// Resolve conflicting exports between analytics-api and reports-api
// (both export these names; prefer analytics-api versions)
export {
  type PopularItem,
  type OverdueItem,
  type HoldStats,
  type InventorySummary,
  type OverdueItemsResponse,
  getPopularItems,
  getCirculationTrends,
  getOverdueItems,
  getHoldStats,
  getInventorySummary,
} from './analytics-api'

// Resolve conflicting export: getVendors exists in both databases-api and domains/admin
export { getVendors } from './domains/admin/acquisition-api'
export * from './sparql-api'
export * from './support-api'
export * from './usage-statistics-api'
export * from './walk-in-rooms-api'
