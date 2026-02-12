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

// ==================== Additional Conflict Resolutions ====================
// Resolve type/function conflicts between domain modules
// When multiple domains export the same name, explicitly choose the canonical source

// Shared utility types - PaginatedResponse is in linked-data-api
export { type PaginatedResponse } from './domains/catalog/linked-data-api'
export { type MessageResponse } from './types'

// Fine - prefer staff domain (more comprehensive fine management)
export { type Fine } from './domains/staff/staff-api'

// Reservation operations - prefer staff domain
export {
  type ReservationListResponse,
  approveReservation,
  cancelReservation,
  checkInReservation,
} from './domains/staff/staff-rooms-api'

// Claims - prefer patron domain
export { type ClaimDisputeStatus, fileClaim } from './domains/patron/patron-claims-returned-api'

// Segmentation - prefer patron domain
export { updateTag } from './domains/patron/patron-segmentation-api'

// Session management - tech-booking-api not in circulation domain, skip for now
// export { endSession } from './domains/circulation/tech-booking-api'

// Cost/currency - not exported from financial-reports-api, skip for now
// export { formatCurrency, getCostSummary } from './domains/admin/financial-reports-api'

// Content management types - knowledge base is at root level
export {
  // type ContentRating, // Not exported from knowledge-base-api
  type KnowledgeBaseEntry,
  type KnowledgeBaseCreateData,
  type KnowledgeBaseUpdateData,
  createKnowledgeBaseEntry,
  updateKnowledgeBaseEntry,
  deleteKnowledgeBaseEntry,
} from './knowledge-base-api'

// External resources - no specific file found, commented out for now
// export {
//   type ExternalResource,
//   type ExternalResourceCreateData,
//   createExternalResource,
//   updateResource as updateExternalResource,
//   createResource,
//   rateExternalResource,
// } from './domains/content/external-resources-api'

// Sharing/collaboration - using sharing-analytics at root level
export {
  type PlatformBreakdown,
  type ShareTrendDataPoint,
  type SharedResource,
  type SharingDashboardResponse,
  type StatsMetadata,
  type TopSharer,
  type TrendData,
  getSharingDashboard,
} from './sharing-analytics-api'

// Review moderation - deleteReview is exported from events-api already
// export { deleteReview } from './domains/content/review-moderation-api'

// Personalization - getPersonalizedRecommendations is in catalog domain index
// export { getPersonalizedRecommendations } from './domains/catalog/personalization-api'

// Waitlist - joinWaitlist not exported from equipment-api, skip for now
// export { joinWaitlist } from './domains/makerspace/equipment-api'

// Notification templates - file doesn't exist, skip
// export {
//   type NotificationType,
//   createTemplate,
//   listTemplates,
// } from './domains/admin/notification-templates-api'

// Database subscriptions - use database-subscriptions-api at root level
export {
  type DatabaseCategory,
  type DatabaseSubscription,
  type DatabaseUsageStats,
  type DatabaseVendor,
  type DatabaseAZListResponse,
  type SubscriptionDashboard,
  type SubscriptionStatus,
  type VendorBrief,
  createSubscription,
  updateSubscription,
  deleteSubscription,
  getSubscription,
  getPublicDatabase,
  getPublicDatabaseList,
  logDatabaseAccess,
  // createVendor, // Not exported
  // updateVendor, // Not exported
} from './database-subscriptions-api'

// Proxy configuration - file doesn't exist, skip
// export {
//   type ProxyConfiguration,
//   type ProxyType,
//   createProxyConfig,
//   updateProxyConfig,
//   deleteProxyConfig,
// } from './domains/services/proxy-api'

// Author following - file doesn't exist, skip
// export { followAuthor, unfollowAuthor, getFollowedAuthors } from './domains/patron/author-following-api'

// Quiz system - file doesn't exist, skip
// export {
//   type QuizQuestion,
//   type QuizResult,
//   type QuizSubmission,
//   submitQuiz,
// } from './domains/content/quiz-api'

// Financial reports - types not exported, skip
// export { type FinancialSummary, getFinancialSummary, downloadReport } from './domains/admin/financial-reports-api'

// SPARQL - prefer services domain
export { type SparqlBinding, type SparqlResults } from './sparql-api'

// Unified search - file doesn't exist, skip
// export { type UnifiedSearchResponse } from './domains/catalog/unified-search-api'

// Audit logging - AuditLogResponse not exported, skip
// export { type AuditLogResponse } from './domains/admin/audit-log-api'

// Alert system - file doesn't exist, skip
// export {
//   type AlertSeverity,
//   ALERT_SEVERITIES,
//   acknowledgeAlert,
//   resolveAlert,
//   getSeverityColor,
// } from './domains/admin/alerts-api'

// Moderation queue - file doesn't exist, skip
// export { type ModerationQueueItem } from './domains/content/moderation-queue-api'

// Library system partnerships - file doesn't exist, skip
// export { type LibrarySystem, createPartner } from './domains/admin/partnership-api'

// Learning/courses - enrollInCourse already exported from learning-api
// export { enrollInCourse } from './learning-api'

// Guide feedback - already exported from guide-feedback-api
// export { recordGuideHelpful } from './guide-feedback-api'

// Request type utilities - file doesn't exist, skip
// export { REQUEST_TYPE_LABELS, getSourceLabel, getStatusLabel, getStatusColor } from './domains/services/patron-requests-api'

// Catalog item creation - already exported via domains/catalog
// export { createCatalogItem } from './domains/catalog/catalog-api'

// Patron applications - file doesn't exist, skip
// export { getMyApplications } from './domains/patron/patron-applications-api'

// Event reviews - already exported from events-api
// export { type EventReviewEditRequest } from './events-api'

// ==================== Additional Explicit Overrides ====================
// These override conflicts from wildcard exports above

// Prefer domain versions over root-level API files for these commonly conflicting exports
export { type ExternalResource, type ExternalResourceCreateData, createExternalResource, rateExternalResource } from './learning-api'
export { type QuizQuestion, type QuizResult, type QuizSubmission, submitQuiz } from './learning-api'
export { enrollInCourse } from './learning-api'

export { type ProxyConfiguration, type ProxyType, createProxyConfig, updateProxyConfig, deleteProxyConfig } from './databases-api'

export { type LibrarySystem } from './branch-api'
export { type EventReviewEditRequest } from './events-api'
export { recordGuideHelpful } from './legal-api'

export { type AlertSeverity, ALERT_SEVERITIES, getSeverityColor } from './link-health-api'
export { getStatusLabel } from './api-status-api'

export { type FinancialSummary } from './consortium-api'
// export { downloadReport } from './reports-api' // Not exported from reports-api

// Prefer domain content exports for author following
export { followAuthor, unfollowAuthor, getFollowedAuthors } from './domains/content'

// Prefer domain admin export for moderation queue
export { type ModerationQueueItem } from './domains/admin'

// Override domain exports with specific choices
export { type ContentRating } from './domains/catalog'
export { createCatalogItem } from './domains/catalog'
export { getPersonalizedRecommendations } from './domains/catalog'
export { type UnifiedSearchResponse } from './domains/catalog'
export { getSourceLabel } from './domains/catalog'

export { endSession } from './domains/circulation'
export { formatCurrency } from './domains/circulation'

export { getCostSummary } from './domains/staff'
export { getFinancialSummary } from './domains/staff'

export { deleteReview } from './domains/admin'
export { type NotificationType } from './domains/admin'
export { createTemplate, listTemplates } from './domains/admin'
export { createVendor, updateVendor } from './domains/admin'

export { joinWaitlist } from './domains/makerspace'
export { createResource, updateResource } from './domains/makerspace'
export { getStatusColor } from './domains/makerspace'
export { acknowledgeAlert, resolveAlert } from './domains/makerspace'

export { type AuditLogResponse, REQUEST_TYPE_LABELS } from './domains/services'
export { createPartner } from './domains/services'

export { getMyApplications } from './domains/patron'

// Additional domain overrides
export { downloadReport } from './domains/admin'

export * from './sparql-api'
export * from './support-api'
export * from './usage-statistics-api'
export * from './walk-in-rooms-api'
