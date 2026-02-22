# API/Services Overlap Inventory

Canonical location: `frontend/src/api/`
Deprecated tree: `frontend/src/services/` (compatibility-only).

## Migrated in this change
- `auth-api`, `events-api`, and `legal-api` were removed from `services/` after callsites were moved to `@/api/*` imports.

## Current overlapping stems
Total active overlaps: **51**.

| Stem | Canonical (`api`) | Deprecated (`services`) |
|---|---|---|
| `ai-settings-api` | `api/ai-settings-api.ts` | `services/ai-settings-api.ts` |
| `ai-tools-api` | `api/ai-tools-api.ts` | `services/ai-tools-api.ts` |
| `analytics-api` | `api/analytics-api.ts` | `services/analytics-api.ts` |
| `announcements-api` | `api/announcements-api.ts` | `services/announcements-api.ts` |
| `api-status-api` | `api/api-status-api.ts` | `services/api-status-api.ts` |
| `book-challenges-api` | `api/book-challenges-api.ts` | `services/book-challenges-api.ts` |
| `branch-api` | `api/branch-api.ts` | `services/branch-api.ts` |
| `certificates-api` | `api/certificates-api.ts` | `services/certificates-api.ts` |
| `cipa-compliance-api` | `api/cipa-compliance-api.ts` | `services/cipa-compliance-api.ts` |
| `circulation-api` | `api/staff/circulation-api.ts` | `services/staff/circulation-api.ts` |
| `collections-api` | `api/collections-api.ts` | `services/collections-api.ts` |
| `community-api` | `api/community-api.ts` | `services/community-api.ts` |
| `consortium-api` | `api/consortium-api.ts` | `services/consortium-api.ts` |
| `contentFlagService` | `api/contentFlagService.ts` | `services/contentFlagService.ts` |
| `courses-api` | `api/courses-api.ts` | `services/courses-api.ts` |
| `database-subscriptions-api` | `api/database-subscriptions-api.ts` | `services/database-subscriptions-api.ts` |
| `databases-api` | `api/databases-api.ts` | `services/databases-api.ts` |
| `guide-feedback-api` | `api/guide-feedback-api.ts` | `services/guide-feedback-api.ts` |
| `homeDeliveryApi` | `api/domains/services/homeDeliveryApi.ts` | `services/homeDeliveryApi.ts` |
| `inventory-api` | `api/inventory-api.ts` | `services/inventory-api.ts` |
| `knowledge-base-api` | `api/knowledge-base-api.ts` | `services/knowledge-base-api.ts` |
| `learning-api` | `api/learning-api.ts` | `services/learning-api.ts` |
| `learning-paths-api` | `api/learning-paths-api.ts` | `services/learning-paths-api.ts` |
| `library-agents-api` | `api/library-agents-api.ts` | `services/library-agents-api.ts` |
| `lifecycle-api` | `api/lifecycle-api.ts` | `services/lifecycle-api.ts` |
| `link-health-api` | `api/link-health-api.ts` | `services/link-health-api.ts` |
| `manga-cataloging-api` | `api/manga-cataloging-api.ts` | `services/manga-cataloging-api.ts` |
| `marketing-api` | `api/marketing-api.ts` | `services/marketing-api.ts` |
| `monitoring-api` | `api/monitoring-api.ts` | `services/monitoring-api.ts` |
| `notifications-api` | `api/notifications-api.ts` | `services/notifications-api.ts` |
| `onboarding-api` | `api/onboarding-api.ts` | `services/onboarding-api.ts` |
| `organization-features-api` | `api/organization-features-api.ts` | `services/organization-features-api.ts` |
| `panic-alert-api` | `api/panic-alert-api.ts` | `services/panic-alert-api.ts` |
| `patron-api` | `api/staff/patron-api.ts` | `services/staff/patron-api.ts` |
| `privacy-api` | `api/privacy-api.ts` | `services/privacy-api.ts` |
| `pto-api` | `api/pto-api.ts` | `services/pto-api.ts` |
| `public-records-api` | `api/public-records-api.ts` | `services/public-records-api.ts` |
| `releases-api` | `api/releases-api.ts` | `services/releases-api.ts` |
| `reports-api` | `api/reports-api.ts` | `services/staff/reports-api.ts` |
| `share-service` | `api/utils/share-service.ts` | `services/share-service.ts` |
| `sms-api` | `api/sms-api.ts` | `services/sms-api.ts` |
| `sparql-api` | `api/sparql-api.ts` | `services/sparql-api.ts` |
| `staff-api` | `api/staff-api.ts` | `services/staff-api.ts` |
| `streaming-api` | `api/streaming-api.ts` | `services/streaming-api.ts` |
| `support-api` | `api/support-api.ts` | `services/support-api.ts` |
| `system-status-api` | `api/system-status-api.ts` | `services/system-status-api.ts` |
| `tech-support-api` | `api/tech-support-api.ts` | `services/tech-support-api.ts` |
| `training-api` | `api/training-api.ts` | `services/training-api.ts` |
| `unified-compliance-api` | `api/unified-compliance-api.ts` | `services/unified-compliance-api.ts` |
| `usage-statistics-api` | `api/usage-statistics-api.ts` | `services/usage-statistics-api.ts` |
| `walk-in-rooms-api` | `api/walk-in-rooms-api.ts` | `services/walk-in-rooms-api.ts` |
