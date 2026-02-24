# Route & Connection Audit Report

**Date:** 2026-02-14
**Scope:** All backend API routers + all frontend routes + cross-reference

---

## Executive Summary

The LSC Library System uses a "minimal core backend" architecture where only 20 of ~198 backend
router modules are registered and active. The frontend, however, preserves UI for the full feature
set. This creates a large number of **broken connections** where frontend pages make API calls to
backend routers that are not registered.

| Metric | Count |
|--------|-------|
| Registered backend routers | 21 |
| Orphaned backend router files (unregistered) | ~178 |
| Frontend routes (AppRoutes.tsx) | ~250 |
| Frontend routes calling unregistered APIs | ~90+ |
| Frontend routes that are purely static (no API) | ~40 |
| Fully connected routes (frontend + active backend) | ~120 |

---

## 1. Active Backend Routers (Registered in registry.py)

These 21 routers are imported and registered in `backend/app/api/v1/registry.py`:

### Auth Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `auth` | `/api/v1/auth` | login, register, logout, refresh, forgot-password, reset-password, verify-email, sessions, me |

### Catalog Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `catalog` | `/api/v1/catalog` | search, items, advanced-search, barcode lookup, MARC, covers, bulk-update, check-duplicates |

### Circulation Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `circulation` | `/api/v1/circulation` | checkout, checkin, return, renew, holds, fines, history, pull-list, aging-report, jobs |
| `equipment` | `/api/v1/equipment` | CRUD, checkout/return/renew, reservations, maintenance, alerts, reports |

### Admin Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `admin` | `/api/v1/admin` | admin-level operations |
| `users` | `/api/v1/users` | CRUD, lock/unlock, bulk ops, export, stats |
| `roles` | `/api/v1/roles` | CRUD, permission assignment |
| `permissions` | `/api/v1/permissions` | list, get |
| `staff_fines` | `/api/v1/staff` | fines CRUD, waive, pay, payment plans, receipts, analytics |

### Core Content Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `events` | `/api/v1/events` | CRUD, registration, reviews, moderation, tags |
| `reports` | `/api/v1/reports` | circulation daily/overdue/popular/holds/fines/trends, inventory, analytics dashboard |
| `api_status` | `/api/v1/api-status` | endpoints, dashboard, summary |
| `health` | `/api/v1/health` | live, ready, startup, detailed, cache |
| `system_status` | `/api/v1/system-status` | status-page, issues, staff-notifications, health-metrics, paper-backups, offline-mode |
| `organization_features` | `/api/v1/organization-features` | list, update, check feature |
| `outreach` | `/api/v1/outreach` | partners, deposits, visits, institutional-cards, bulk-checkouts, dashboard, reports |
| `panic_alert` | `/api/v1/panic-alerts` | create, list, acknowledge, resolve, timeline, stats |

### Domain Packages
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `acquisition/main` | `/api/v1/acquisition` | funds CRUD, rollover |
| `board/main` | `/api/v1/board` | members, meetings, agenda, minutes, votes, documents, committees, action-items, notices, PDFs |
| `staff/main` | `/api/v1/staff` | patron management, block/unblock, bulk ops, export, activity, photo, quick-checkout, family |

### Community Group
| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `social_sharing` | `/api/v1/sharing` | GET/PUT config, GET aggregate stats, POST track, GET stats/{type}/{id}, analytics (top-shared, platform-breakdown), user share-history |

---

## 2. Orphaned Backend Routers (178 files NOT registered)

These files define `APIRouter` instances but are **not imported by registry.py**, meaning their
endpoints are unreachable via HTTP.

### Category: Legacy Flat Modules (superseded by domain packages)
These have package equivalents already registered:
- `board_committees.py`, `board_motions.py`, `board_public_comments.py`
- `staff_catalog.py`, `staff_circulation.py`, `staff_dashboard.py`, `staff_lost_damaged.py`, `staff_makerspace.py`, `staff_outreach.py`, `staff_panic_alerts.py`, `staff_patrons_account.py`, `staff_picks.py`, `staff_reports.py`, `staff_rooms.py`, `staff_tech_booking.py`
- `acquisition_external.py`, `acquisition_po.py`, `acquisition_selection.py`, `acquisition_vendors.py`

### Category: Feature Modules (disabled but frontend calls them)
These are called by active frontend pages but will return 404:

| Backend File | API Prefix Called by Frontend | Frontend Pages Affected |
|-------------|-------------------------------|------------------------|
| `home_delivery_*.py` (4 files) | `/api/v1/home-delivery/*` | Home DeliveryManagementPage, StaffHome DeliveryPage |
| `branches.py` | `/api/v1/branches/*` | BranchesPage, onboarding/BranchPage |
| `indie_*.py` (18 files) | `/api/v1/indie/*` | IndieCatalogPage, IndieBookDetailPage, IndieAuthorProfilePage, + 10 more |
| `strategic*.py` (6 files) | `/api/v1/strategic/*` | StrategicPlanPage, StrategicAdminPage, StrategicAnalyticsPage, StaffStrategicPage |
| `learning*.py` (6 files) | `/api/v1/learning/*` | LearnPage, LearnCatalogPage, CourseDetailPage, LessonViewerPage, LearningAnalyticsPage |
| `reading*.py` (4 files) | `/api/v1/reading/*` | ReadingProgramsPage, ReadingLogsPage, ReadingMinutesPage, ReadToReducePage |
| `rubrics.py` | `/api/v1/rubrics/*` | RubricsPage, RubricDetailPage, RubricAssessPage |
| `shift_swap.py` | `/api/v1/shift-swap/*` | ShiftSwapBoard |
| `notifications.py` | `/api/v1/notifications/*` | NotificationsPage |
| `undo_operations.py` | `/api/v1/undo/*` | useUndoManager hook (used across staff pages) |
| `streaming.py` | `/api/v1/streaming/*` | StreamingPage, StaffStreamingPage, StreamingReportsPage |
| `linked_data.py` | `/api/v1/linked-data/*` | StaffLinkedDataPage |
| `sparql.py` | `/api/v1/sparql/*` | StaffSPARQLPage |
| `lcsh.py` | `/api/v1/lcsh/*` | StaffLCSHPage |
| `rfid.py`, `rfid_simulator.py` | `/api/v1/rfid/*` | StaffRFIDPage, RFIDSimulatorPage |
| `sip2.py` | `/api/v1/sip2/*` | StaffSIP2Page |
| `audit_logs.py` | `/api/v1/audit-logs/*` | StaffAuditLogPage |
| `audit_reversal.py` | `/api/v1/audit-reversal/*` | StaffAuditReversalPage |
| `content_flags.py` | `/api/v1/content-flags/*` | StaffContentFlagsPage |
| `review_responses.py` | `/api/v1/review-responses/*` | StaffReviewResponsesPage |
| `book_challenges.py` | `/api/v1/book-challenges/*` | BannedBooksPage, StaffBookChallengesPage |
| `book_drop.py` | `/api/v1/book-drop/*` | BookDropManagementPage, FastBookDropProcessPage |
| `patron_segmentation.py` | `/api/v1/patron-segmentation/*` | StaffPatronSegmentationPage |
| `card_applications.py` | `/api/v1/card-applications/*` | CardApplicationPage, StaffCardApplicationsPage |
| `rooms.py` | `/api/v1/rooms/*` | StaffRoomsPage |
| `makerspace.py` | `/api/v1/makerspace/*` | StaffMakerspacePage, MakerspacePage |
| `announcements.py` | `/api/v1/announcements/*` | AnnouncementsPage |
| `knowledge_base.py` | `/api/v1/knowledge-base/*` | KnowledgeBasePage |
| `training.py`, `cohorts.py` | `/api/v1/training/*` | StaffTrainingDashboard, TrainingCohortsPage |
| `marketing.py` | `/api/v1/marketing/*` | MarketingCampaignsPage |
| `inventory.py` | `/api/v1/inventory/*` | InventoryManagementPage, StaffInventoryPage |
| `workflows.py` | `/api/v1/workflows/*` | StaffWorkflowsPage |
| `releases.py` | `/api/v1/releases/*` | ReleaseRadarPage, ReleasesManagementPage |
| `usage_statistics.py` | `/api/v1/usage-statistics/*` | UsageStatisticsPage |
| `lifecycle.py` | `/api/v1/lifecycle/*` | StaffLifecycleManagementPage |
| `consortiums.py` | `/api/v1/consortiums/*` | ConsortiumManagementPage |
| `financial_reports.py` | `/api/v1/financial/*` | FinancialReportsPage, TreasurerDashboardPage |
| `annual_reports.py` | `/api/v1/annual-reports/*` | AnnualReportsPage |
| `cipa_compliance.py` | `/api/v1/cipa/*` | AdminCIPACompliancePage |
| `state_compliance.py` | `/api/v1/state-compliance/*` | AdminStateCompliancePage |
| `unified_compliance_audit.py` | `/api/v1/compliance/*` | UnifiedComplianceAuditPage |
| `law_enforcement.py` | `/api/v1/law-enforcement/*` | AdminLawEnforcementPage |
| `public_records.py` | `/api/v1/public-records/*` | AdminPublicRecordsPage |
| `sms.py` | `/api/v1/sms/*` | AdminSMSSettingsPage |
| `meta_tags.py` | `/api/v1/meta-tags/*` | AdminMetaTagsPage |
| ~~`social_sharing.py`~~ | ~~`/api/v1/social-sharing/*`~~ | ~~AdminSocialSharingPage~~ | **Moved to active routers** — see Section 1, Community Group |
| `overdrive*.py` (3 files) | `/api/v1/overdrive/*` | AdminOverDriveSettingsPage, AdminOverDriveWebhooksPage |
| `edi.py` | `/api/v1/edi/*` | AdminEDISettingsPage |
| `link_health.py` | `/api/v1/link-health/*` | AdminLinkHealthPage |
| `monitoring.py` | `/api/v1/monitoring/*` | AdminMonitoringPage |
| `admin_analytics.py` | `/api/v1/admin-analytics/*` | AnalyticsDashboardPage, AdminSharingAnalyticsPage |
| `ai_settings.py`, `ai_tools.py` | `/api/v1/ai/*` | AdminAISettingsPage, AIToolsPage |
| `database_subscriptions.py` | `/api/v1/databases/*` | DatabasesPage, AdminDatabasesPage |
| `genealogy*.py` (2 files) | `/api/v1/genealogy/*` | GenealogyTrainingPage, AskGenealogyPage, CommunityArchivesPage |
| `gutenberg.py` | `/api/v1/gutenberg/*` | GutenbergPage |
| `cannabis_strains.py` | `/api/v1/cannabis/*` | SeedLibraryPage |
| `semantic_search.py` | `/api/v1/semantic-search/*` | SemanticSearchPage |

### Category: Backend-Only (no frontend page references found)
These modules have no corresponding frontend page or API call:
- `bibframe_catalog.py`
- `book_clubs.py`
- `circulation_unified_router.py`
- `comic_cataloging.py`
- `community.py`
- `compliance.py`
- `emergency_operations.py`
- `emergency_routing.py`
- `end_of_day.py`
- `end_of_shift.py`
- `fair_scheduling.py`
- `faq_chatbot.py`
- `favorites.py`
- `focus_time.py`
- `found_items.py`
- `import_routes.py`
- `intelligent_scheduling.py`
- `joy_capture.py`
- `library_agents.py`
- `manga_cataloging.py`
- `material_cost.py`
- `partner_collaboration.py`
- `patron_boundaries.py`
- `patron_claims_returned.py`
- `patron_communication.py`
- `patron_engagement.py`
- `patron_onboarding.py`
- `patron_ws.py`
- `perfectionism_antidotes.py`
- `postgres_search.py`
- `print.py`
- `print_notices.py`
- `privacy.py`
- `professional_judgment.py`
- `pto.py`
- `publishers.py`
- `school_reading_partnerships.py`
- `series_management.py`
- `signage.py`
- `storytime.py`
- `support.py`
- `task_batching.py`
- `tech_booking.py`
- `teen_volunteer.py`
- `threat_response.py`
- `unified_reports.py`
- `unified_search.py`
- `volunteers.py`
- `walk_in_rooms.py`
- `work_relationships.py`
- `z3950_cataloging.py`

---

## 3. Frontend Routes With No Backend Connection

These frontend routes render **static/informational pages** with no API dependency:

| Frontend Path | Page Component | Notes |
|---------------|---------------|-------|
| `/about` | AboutUsPage | Static content |
| `/about/our-story` | OurStoryPage | Static content |
| `/about/library` | AboutPage | Static content |
| `/accessibility` | AccessibilityPage | Static content |
| `/contact` | ContactPage | Static form (may use mailto) |
| `/donate` | DonatePage | Static/external link |
| `/careers` | CareersPage | Static content |
| `/faq` | FAQPage | Static content |
| `/privacy` | PrivacyPage | Static content |
| `/terms` | TermsOfServicePage | Static content |
| `/tech` | TechSupportPage | Static content |
| `/tech-support` | SelfServiceTechSupportHub | Static content |
| `/guides/*` (8 routes) | Various guide pages | Static how-to guides |
| `/transparency/material-costs` | MaterialCostComparisonPage | Static/computed |

These are fine as-is -- they don't need backend APIs.

---

## 4. Duplicate/Alias Routes

The following frontend paths serve the same component (intentional aliases):

| Path A | Path B | Component |
|--------|--------|-----------|
| `/branches` | `/locations` | BranchesPage |
| `/apply-for-card` | `/card-application` | CardApplicationPage |
| `/indie/author/register` | `/indie-authors/register` | IndieAuthorRegisterPage |
| `/indie/book/new` | `/indie-authors/books/new` | IndieBookFormPage |
| `/admin` | `/admin/dashboard` | AdminDashboardPage |
| `/board` | `/board/members` | BoardMembersPage |
| `/help` | `/knowledge-base` | KnowledgeBasePage |
| `/banned-books` | `/intellectual-freedom` | BannedBooksPage |
| `/staff/releases` | `/admin/releases` | ReleasesManagementPage |
| `/shift-swap` | `/staff/shift-swap` | ShiftSwapBoard |
| `/certificates` | `/certificates/verify` | CertificateVerificationPage |

---

## 5. Potential Issues

### 5.1 Router Prefix Conflict
Both `staff_fines` (flat module) and `staff/main` (domain package) are registered with prefix
`/api/v1/staff`. This could cause routing conflicts if they define overlapping paths.

**Files:** `backend/app/api/v1/staff_fines.py` + `backend/app/api/v1/staff/main.py`

### 5.2 Unused Lazy Imports (prefixed with `_`)
These components are imported in AppRoutes.tsx but never mounted in a `<Route>`:
- `_StaffClaimsReturnedPage` (line 138) -- imported but no route
- `_StaffHome DeliveryPage` (line 161) -- imported but no route
- `_AdminMaterialCostsPage` (line 227) -- imported but no route
- `_StaffPrintNoticesPage` (line 231) -- imported but no route

### 5.3 Frontend Components in Wrong Directory
- `StaffFeatureFlagsPage` is imported from `../components/staff/` instead of `../pages/` (line 75)

---

## 6. Recommendations

1. **Document the intentional disablement.** The registry comment says modules are disabled but
   preserved. Frontend pages for disabled features will show loading states then error. Consider
   adding a "feature unavailable" fallback in the frontend for unregistered API domains.

2. **Clean up unused imports.** The 4 `_`-prefixed lazy imports in AppRoutes.tsx should be removed
   if they are truly dead code.

3. **Resolve the `/staff` prefix conflict.** Verify `staff_fines` endpoints don't shadow or
   collide with `staff/main` package endpoints.

4. **Prioritize re-enablement.** The modules with the most frontend investment (home delivery, indie,
   strategic, learning, reading) should be prioritized if the backend is expanded beyond minimal.

5. **Remove truly orphaned backend modules.** The 51 backend-only modules with no frontend
   counterpart (Section 2, last category) can likely be pruned or archived.
