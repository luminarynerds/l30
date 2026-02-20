// Main API barrel exports.
export * from './types'
export { api } from './api'

export * from './domains/patron'
export * from './domains/circulation'
export * from './domains/catalog'
export * from './domains/staff'
export * from './domains/makerspace'
export * from './domains/admin'
export * from './domains/content'
export * from './domains/services'

// Core/shared APIs.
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

// Prefer analytics-api versions for conflicts with reports-api.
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

// getVendors exists in both databases-api and domains/admin.
export { getVendors } from './domains/admin/acquisition-api'

// Additional conflict resolutions.
export { type PaginatedResponse } from './domains/catalog/linked-data-api'
export { type MessageResponse } from './types'

export { type Fine } from '../services/staff-api'

export {
  type ReservationListResponse,
  approveReservation,
  cancelReservation,
  checkInReservation,
} from './domains/staff/staff-rooms-api'

export { type ClaimDisputeStatus, fileClaim } from './domains/patron/patron-claims-returned-api'

export { updateTag } from './domains/patron/patron-segmentation-api'

export {
  type KnowledgeBaseEntry,
  type KnowledgeBaseCreateData,
  type KnowledgeBaseUpdateData,
  createKnowledgeBaseEntry,
  updateKnowledgeBaseEntry,
  deleteKnowledgeBaseEntry,
} from './knowledge-base-api'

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
} from './database-subscriptions-api'

export { type SparqlBinding, type SparqlResults } from './sparql-api'

// Explicit overrides for wildcard export conflicts.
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

export { followAuthor, unfollowAuthor, getFollowedAuthors } from './domains/content'

export { type ModerationQueueItem } from './domains/admin'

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
