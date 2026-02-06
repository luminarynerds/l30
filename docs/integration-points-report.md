# UI ↔ Backend Integration Points Report

**Project:** Little Schitt Creek Library System
**Generated:** 2026-02-06
**Total integration points to address:** 174

---

## Summary

| Category | Count | Priority |
|----------|-------|----------|
| Services with mock/placeholder data | 5 | HIGH |
| Pages not connected to any API service | 36 | HIGH |
| Services with catch-and-fake error patterns | 3 | HIGH |
| Stub/unimplemented API functions | 72 | MEDIUM |
| Backend routes with no frontend service | 48 | MEDIUM |
| Frontend services with no backend match | 4 | MEDIUM |
| Hardcoded data files | 6 | LOW |

---

## 1. HIGH — Services Using Mock/Hardcoded Data

These frontend services fall back to mock data generators instead of real backend responses.

### `analytics-api.ts` (32 mock patterns)

Functions returning mock data include:
- `generateMockCirculationData()` (L643)
- `generateMockPopularItemsData()` (L666)
- `generateMockFinesSummaryData()` (L689)
- `generateMockFineAgingData()` (L701)
- `generateMockPaymentMethodsData()` (L724)
- Plus 27 more mock generators

**Action:** Wire these to the real `/analytics/*` backend endpoints.

### `marketing-api.ts` (12 mock patterns)

- `generateMockCampaignList()` (L507)
- `generateMockAnalytics()` (L633, L769)
- `generateMockSubscriberList()` (L661)

**Action:** Wire to `/marketing/*` backend endpoints.

### `patron-communication-api.ts`

- Hardcoded arrays for note categories, message types, and channels (L355–382)

### `sms-api.ts`

- Hardcoded arrays for notification types and weekday labels (L723, L741)

### `strategic-api.ts`

- Placeholder data in type definitions (L15)

---

## 2. HIGH — Pages Not Connected to API Services

These 36 pages contain data patterns (useState, useQuery, etc.) but don't import from any API service file. They need to be wired to the backend.

| Page | Notes |
|------|-------|
| `AIToolsPage.tsx` | Has data patterns, needs AI tools API |
| `AchievementsPage.tsx` | Needs gamification/achievements API |
| `AcquisitionManagementPage.tsx` | Needs acquisition API |
| `AdminAPIStatusPage.tsx` | Needs api-status API |
| `AdminAboutUsPage.tsx` | Needs content management API |
| `AdminCIPACompliancePage.tsx` | Needs cipa-compliance API |
| `AdminCacheMetricsPage.tsx` | Needs monitoring API |
| `AdminLawEnforcementPage.tsx` | Needs law-enforcement API |
| `AdminMetaTagsPage.tsx` | Needs meta tags API |
| `AdminMonitoringPage.tsx` | Needs monitoring API |
| `AdminOverDriveSettingsPage.tsx` | Needs overdrive API |
| `AdminOverDriveWebhooksPage.tsx` | Needs overdrive API |
| `AdminPublicRecordsPage.tsx` | Needs public-records API |
| `AdminSMSSettingsPage.tsx` | Needs sms API |
| `AdminSocialSharingPage.tsx` | Needs social-sharing API |
| `AdminStateCompliancePage.tsx` | Needs state-compliance API |
| `ArchiveSubmissionFormPage.tsx` | Needs archive/community API |
| `AskGenealogyPage.tsx` | Needs genealogy API |
| `CommunityArchivesPage.tsx` | Needs community API |
| `EmergencyRouting.tsx` | Needs emergency-routing API |
| `EndOfDayPage.tsx` | Needs end-of-day API |
| `GenealogyTrainingPage.tsx` | Needs training API |
| `ReadToReducePage.tsx` | Needs reading programs API |
| `ReadingLogsReview.tsx` | Needs reading-gamification API |
| `ReleaseRadarPage.tsx` | Needs releases API |
| `StaffAcquisitionPage.tsx` | Needs acquisition API |
| `StaffAuditReversalPage.tsx` | Needs audit reversal API |
| `StaffLCSHPage.tsx` | Needs lcsh API |
| `StaffLinkedDataPage.tsx` | Needs linked-data API |
| `StaffMedicalEmergencyPage.tsx` | Needs emergency operations API |
| `StaffRFIDPage.tsx` | Needs rfid API |
| `StaffSPARQLPage.tsx` | Needs sparql API |
| `StatusPage.tsx` | Needs system-status API |
| `TeacherReadingDashboardPage.tsx` | Needs school reading partnerships API |
| `guides/CheckPrintJobsGuide.tsx` | Needs print/guide API |
| `labs/AISaidWhatLab.tsx` | Needs AI tools API |

---

## 3. HIGH — Services Catching Errors and Returning Fake Data

These silently swallow API errors and return mock data, hiding real failures from users.

| Service | Functions Affected |
|---------|--------------------|
| `library-agents-api.ts` | `getAgentStats()` (L373), `queryString()` (L434) |
| `overdrive-api.ts` | `authenticateWithOverDrive()` (L216), `testWebhook()` (L636) |
| `share-service.ts` | `response()` (L248) |

**Action:** Replace catch-and-fake patterns with proper error propagation or user-facing error messages.

---

## 4. MEDIUM — Stub/Unimplemented API Functions (72 services)

These are exported functions in service files that don't make any actual `fetchApi()` or `fetch()` calls. They either return hardcoded data, have empty implementations, or use local-only logic where a backend call is expected.

### Top offenders (most stub functions):

| Service | Stub Functions |
|---------|---------------|
| `homeboundApi.ts` | 37 functions (createApplication, listApplications, createEnrollment, listVolunteers, etc.) |
| `staff-api.ts` | 19 functions (listStaff, listSchedules, exportPatrons, listLostItems, etc.) |
| `marketing-api.ts` | 18 functions (getMyInterests, getCampaigns, getSubscribers, etc.) |
| `analytics-api.ts` | 15 functions (getCirculationAnalytics, getPopularItems, getFineAnalytics, etc.) |
| `indie-api.ts` | 13 functions (createEbook, updateMyEbook, getStaffReviewQueue, etc.) |
| `staff-outreach-api.ts` | 11 functions (getPartnerActivityReport, listNotificationTemplates, etc.) |
| `equipment-api.ts` | 8 functions (listEquipment, createAgreement, getActiveAlerts, etc.) |
| `link-health-api.ts` | 8 functions (getBrokenLinks, getUrlHistory, updateLinkHealthConfig, etc.) |
| `linked-data-api.ts` | 8 functions (getWork, getInstance, importFromLoc, exportRdf, etc.) |
| `book-drop-api.ts` | 10 functions (listBookDrops, listSessions, getStatistics, etc.) |
| `legal-api.ts` | 9 functions (getLegalTopics, getLegalGuides, getLegalForms, etc.) |
| `makerspace-api.ts` | 14 functions (getResources, submitQuiz, getMyReservations, etc.) |
| `streaming-api.ts` | 9 functions (createServiceConfig, getBudgets, searchStreaming, etc.) |

**Full list:** See script output section 8 for all 72 service files with stub functions.

---

## 5. MEDIUM — Backend Routes With No Frontend Service (48 route files)

These backend endpoints exist but have no corresponding frontend service to call them.

| Backend Route File | Routes | Methods |
|--------------------|--------|---------|
| `board/main.py` | 73 | DELETE, GET, POST, PUT |
| `staff/lost_damaged.py` | 47 | GET, POST |
| `storytime.py` | 44 | DELETE, GET, PATCH, POST |
| `signage.py` | 33 | DELETE, GET, POST, PUT |
| `school_reading_partnerships.py` | 31 | DELETE, GET, POST |
| `staff/main.py` | 29 | DELETE, GET, POST, PUT |
| `partner_collaboration.py` | 26 | GET, POST, PUT |
| `series_management.py` | 26 | DELETE, GET, PATCH, POST |
| `staff/patrons_account.py` | 23 | GET, POST, PUT |
| `users.py` | 22 | DELETE, GET, POST, PUT |
| `book_clubs.py` | 18 | DELETE, GET, PATCH, POST |
| `indie/ebooks.py` | 18 | DELETE, GET, PATCH, POST |
| `rubrics.py` | 17 | DELETE, GET, POST, PUT |
| `emergency_routing.py` | 17 | GET, PATCH, POST |
| `found_items.py` | 16 | GET, POST, PUT |
| `genealogy.py` | 16 | GET, POST, PUT |
| `indie/discovery.py` | 15 | GET |
| `favorites.py` | 14 | DELETE, GET, PATCH, POST |
| `end_of_day.py` | 12 | GET, POST |
| `focus_time.py` | 12 | GET, PATCH, POST |
| `indie/lending.py` | 12 | DELETE, GET, POST |
| `publishers.py` | 12 | GET, PATCH, POST |
| `undo_operations.py` | 12 | GET, POST |
| `threat_response.py` | 11 | GET, POST |
| `content_flags.py` | 9 | GET, PATCH, POST |
| `faq_chatbot.py` | 9 | GET, POST |
| `indie/discovery_search.py` | 9 | GET |
| `staff/error_recovery.py` | 9 | GET, POST |
| `staff/safety.py` | 9 | GET, POST |
| `cohorts.py` | 8 | DELETE, GET, POST, PUT |
| `indie/engagement.py` | 8 | DELETE, GET, POST |
| `patron_boundaries.py` | 8 | GET, POST |
| `task_batching.py` | 8 | GET, POST |
| `acquisition/selection.py` | 8 | DELETE, GET, POST |
| `acquisition/external.py` | 6 | GET, POST |
| `acquisition/main.py` | 6 | GET, PATCH, POST |
| `audit_reversal.py` | 6 | GET, POST |
| `indie/marc.py` | 6 | GET, PATCH, POST |
| `roles.py` | 6 | DELETE, GET, POST, PUT |
| `staff/collection_alerts.py` | 5 | GET, POST |
| `system_status.py` | 5 | GET, POST |
| `acquisition/vendors.py` | 4 | GET, PATCH, POST |
| `joy_capture.py` | 4 | GET, POST |
| `perfectionism_antidotes.py` | 4 | GET, POST |
| `end_of_shift.py` | 3 | GET, POST |
| `patron_engagement.py` | 3 | POST |
| `intelligent_scheduling.py` | 1 | POST |
| `permissions.py` | 1 | GET |

---

## 6. MEDIUM — Frontend Services With No Backend Match

| Frontend Service | Notes |
|------------------|-------|
| `courses-api.ts` | May map to `learning.py` or `learning_lessons.py` |
| `guide-feedback-api.ts` | No backend feedback endpoint found |
| `share-service.ts` | Client-side only sharing utility |
| `sharing-analytics-api.ts` | No backend sharing analytics endpoint |

---

## 7. LOW — Hardcoded Data Files

| File | Size | Notes |
|------|------|-------|
| `data/faq-data.tsx` | 75.7 KB | FAQ content — should come from `faq_chatbot.py` backend |
| `data/workflowData.ts` | 14.3 KB | Workflow definitions — could be API-managed |
| `constants/brandMessages.ts` | 18.2 KB | Brand messaging — could be CMS-managed |
| `constants/api.ts` | 1.1 KB | API config — acceptable as-is |
| `constants/auth.ts` | 100 B | Auth config — acceptable as-is |
| `constants/authConfig.ts` | 3.5 KB | Auth config — acceptable as-is |

---

## Recommended Priority Order

1. **Wire up the 36 disconnected pages** — These have UI but no backend connection
2. **Replace mock data generators in `analytics-api.ts` and `marketing-api.ts`** — Largest mock data footprint
3. **Implement the 72 stub API functions** — Especially in `homeboundApi.ts` (37 stubs), `staff-api.ts` (19), `marketing-api.ts` (18)
4. **Fix catch-and-fake error patterns** in `library-agents-api.ts`, `overdrive-api.ts`, `share-service.ts`
5. **Create frontend services** for the 48 backend route files with no UI integration
6. **Migrate hardcoded data** (`faq-data.tsx`, `workflowData.ts`) to backend APIs
