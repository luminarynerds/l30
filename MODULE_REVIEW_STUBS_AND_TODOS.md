# Module Review: Stubs, TODOs, and Incomplete Implementations

**Date:** 2026-02-10
**Scope:** Full codebase audit of `/backend` and `/frontend`

---

## Executive Summary

| Category | Count | Severity |
|---|---|---|
| Backend TODO stub endpoints | **147** | Medium–High |
| Backend 501 Not Implemented endpoints | **47** | Medium |
| Service-layer TODOs (missing integrations) | **6** | High (1 critical) |
| Frontend stub modules | **5** | Low–Medium |
| Duplicate/dead API modules | **7 pairs** | Low (tech debt) |
| FIXME markers | **4** | Low |
| Workarounds | **6** | Low |

---

## 1. CRITICAL: Service-Layer Missing Integrations

These are functional gaps where code pretends to work but doesn't.

### 1.1 Panic Alert Notifications - `panic_alert_service.py:246`
- **Status:** CRITICAL SAFETY ISSUE
- **Problem:** When a panic alert is triggered, no notifications are actually sent. The notification service call is commented out. Staff notification preferences (email, SMS, in-app) are collected and filtered but never acted on.
- **Impact:** Emergency panic alerts are silently swallowed. Staff will not be alerted.
- **Fix:** Integrate with the notification service - the preference filtering logic is already built.

### 1.2 Claims Returned Notifications - `claims_returned_service.py:274`
- **Problem:** After filing a claims-returned dispute, the function sets `notification_sent=True` without sending anything.
- **Impact:** Staff must manually check for new disputes instead of being notified. Misleading return value.
- **Fix:** Integrate with staff notification queue or email system.

### 1.3 Walk-In SMS Notifications - `walk_in_service.py:419`
- **Problem:** `_send_text_notification()` only logs the message, never sends SMS.
- **Impact:** Patrons waiting for rooms/services won't receive text alerts.
- **Fix:** Integrate with SMS provider (Twilio / SendGrid SMS).

### 1.4 Signage Analytics - `signage_advanced_service.py:344`
- **Problem:** `analyze_content_performance()` uses hardcoded `engagement_score = 75.0` instead of real data.
- **Impact:** Content optimization recommendations are meaningless.
- **Fix:** Integrate with `SignageAnalyticsService`.

### 1.5 Annual Report Models - `annual_report_service.py:38-41`
- **Problem:** `Program`, `ProgramRegistration` models don't exist. `EndOfDayReport` should use `EODSession`.
- **Impact:** Annual state reports missing program/event statistics. Potential regulatory compliance gap.
- **Fix:** Create missing models or adapt queries to use existing `EODSession`.

### 1.6 Unified Reversal Service - `unified_reversal_service.py:1293,1340`
- **Problem:** Default catch-all returns "Reversal not implemented for this action type" for any unhandled audit action.
- **Impact:** Some admin actions cannot be undone through the UI.
- **Fix:** Inventory all audit action types and implement reversal handlers.

---

## 2. Backend TODO Stub Endpoints (147 total)

All return placeholder data (`{"status": "ok"}`, `HTTPException(404)`, or `{"eligible": True}`) with the comment `# TODO: Implement based on domain logic`.

### By Module (sorted by count):

| Module | File | Stub Count |
|---|---|---|
| Staff/Lost & Damaged | `staff/lost_damaged.py` | 13 |
| Board Management | `board/main.py` | 9 |
| Legal Services | `legal.py` | 8 |
| Indie Ebooks | `indie_ebooks.py` | 6 |
| Indie Content | `indie/content.py` | 6 |
| Indie Ebooks (dup) | `indie/ebooks.py` | 6 |
| Outreach | `outreach.py` | 6 |
| Streaming | `streaming.py` | 5 |
| Linked Data | `linked_data.py` | 5 |
| Learning | `learning.py` | 5 |
| Auth | `auth.py` | 4 |
| EDI | `edi.py` | 4 |
| Reading Programs | `reading_programs.py` | 4 |
| Strategic | `strategic.py` | 4 |
| Usage Statistics | `usage_statistics.py` | 4 |
| Review Responses | `review_responses.py` | 4 |
| Board Public Comments | `board_public_comments.py` | 3 |
| Learning Quizzes | `learning_quizzes.py` | 3 |
| OverDrive | `overdrive.py` | 3 |
| Privacy (child) | `privacy.py` | 3 |
| Staff Picks | `staff_picks.py` | 3 |
| Staff Picks (dup) | `staff/picks.py` | 3 |
| Indie Lending | `indie/lending.py` | 3 |
| Favorites | `favorites.py` | 2 |
| Home Deliveries | `home_delivery_deliveries.py` | 2 |
| Equipment | `equipment.py` | 2 |
| Library Agents | `library_agents.py` | 2 |
| RFID | `rfid.py` | 2 |
| State Compliance | `state_compliance.py` | 2 |
| Strategic Goals | `strategic_goals.py` | 2 |
| Book Drop | `book_drop.py` | 1 |
| Catalog | `catalog.py` | 1 |
| CIPA Compliance | `cipa_compliance.py` | 1 |
| Database Subscriptions | `database_subscriptions.py` | 1 |
| Financial Reports | `financial_reports.py` | 1 |
| Gutenberg | `gutenberg.py` | 1 |
| Home Delivery Volunteers | `home_delivery_volunteers.py` | 1 |
| Learning Certificates | `learning_certificates.py` | 1 |
| Learning Paths | `learning_paths.py` | 1 |
| Link Health | `link_health.py` | 1 |
| Reading | `reading.py` | 1 |
| Reading Minutes | `reading_minutes.py` | 1 |
| SMS | `sms.py` | 1 |
| Staff Dashboard | `staff_dashboard.py` | 1 |
| Staff/Dashboard (dup) | `staff/dashboard.py` | 1 |
| Staff/Rooms | `staff/rooms.py` | 1 |
| Strategic Admin | `strategic_admin.py` | 1 |
| Acquisition | `acquisition/main.py` | 1 |

### High-Priority Stub Endpoints (core user flows):

**Authentication (auth.py)** - These are GET stubs shadowing the real POST endpoints:
- `/login`, `/logout`, `/change-password`, `/forgot-password`

**Circulation:**
- `/circulation/holds/process-expired` - process expired holds
- `/circulation/holds/{hold_id}` - get hold details
- `/circulation/jobs/process-expired-holds` - background job
- `/circulation/jobs/process-overdue-fines` - background job

**Staff/Lost & Damaged (13 stubs):**
- Claims returned: file, resolve, start-review, start-search
- Damaged items: assess, mending, repair-complete, report, withdraw
- Lost items: auto-convert, found, mark, write-off

**Board Management (9 stubs):**
- Documents: get, archive, publish
- Meeting attendance: absent, checkin, checkout
- Meetings: cancel, minutes, minutes/approve

---

## 3. Backend 501 Not Implemented Endpoints (47 total)

These explicitly return HTTP 501. Top groups:

| Module | Count | Key Missing Features |
|---|---|---|
| Staff Makerspace | 18 | Certifications, consumables, incidents, jobs, maintenance |
| Patron Makerspace | 5 | Cost calculation, certifications, job uploads |
| Circulation | 4 | Expired holds processing, overdue fines |
| Staff Fines | 3 | Partial payment, full payment, waiving |
| Staff Circulation | 2 | Checkin details, lost item processing |
| Partner Collaboration | 2 | Resource request updates, thank-you messages |
| Patron Claims Returned | 1 | Filing claims-returned requests |
| Consortiums | 1 | Patron link retrieval |

---

## 4. Frontend Stubs

### 4.1 `frontend/src/utils/api.ts` - DEPRECATED
- Exports an empty object. Comment says migrated to `../api/*.ts`.
- **Action:** Delete the file and remove any remaining imports.

### 4.2 `frontend/src/contexts/NeurodivergentSettingsContext.tsx` - STUB
- Labeled "Stub Implementation" / "Temporary implementation to unblock feature."
- Actually fairly complete for in-memory state management.
- **Missing:** Persistence (localStorage or backend API), loading/error states.

### 4.3 `frontend/src/hooks/useFocusTrap.ts` - NO-OP
- Returns a ref but implements zero focus-trapping logic. Options are ignored.
- **Impact:** Accessibility gap - modals/dialogs don't trap keyboard focus (WCAG 2.1 failure).
- **Fix:** Implement real focus trapping or use `focus-trap-react`.

### 4.4 `frontend/src/hooks/use-branding.ts` - HARDCODED
- Returns a fixed amber/yellow color palette regardless of context.
- **Missing:** Backend branding config, multi-tenant/theme support.

### 4.5 `frontend/src/pages/IndieAuthorEarningsPage.tsx` - STUB API
- All three API functions (`getAuthorEarnings`, `getEarningsByEbook`, `getAuthorTransactions`) return `Promise.resolve(null)`.
- Types are `any`.
- **Fix:** Implement the API functions in `services/indie-api.ts`, define proper types.

---

## 5. Financial Reports Service Stub

**File:** `backend/app/services/financial_reports_service.py:949`

`_generate_monthly_report_pdf()` returns a hardcoded string:
```
b"%PDF-1.4\n%placeholder monthly financial report PDF"
```

This is not a valid PDF. Needs ReportLab integration to generate real reports.

---

## 6. Duplicate / Dead API Modules

The following subdirectory files are **identical copies** of their root-level counterparts (differing only in relative import paths). Only the root-level versions are registered in `registry.py`:

| Mounted (used) | Dead duplicate (unused) |
|---|---|
| `staff_fines.py` | `staff/fines.py` |
| `staff_circulation.py` | `staff/circulation.py` |
| `staff_dashboard.py` | `staff/dashboard.py` |
| `staff_picks.py` | `staff/picks.py` |
| `indie_ebooks.py` | `indie/ebooks.py` |
| `board_public_comments.py` | `board/public_comments.py` |

**Special cases:**
- `staff_makerspace.py` / `staff/makerspace.py` - Neither is mounted in registry.py (both dead).
- `staff_lost_damaged.py` / `staff/lost_damaged.py` - These have **diverged** (725-line diff). Neither is mounted.
- `indie/content.py` - Intentional consolidation of `indie_authors.py` + `indie_ebooks.py`.

**Action:** Delete dead duplicates, consolidate diverged files, and register the makerspace/lost-damaged routers if needed.

---

## 7. Recommended Prioritization

### P0 - Safety / Compliance
1. Wire up panic alert notifications (`panic_alert_service.py`)
2. Fix annual report missing models (regulatory compliance)
3. Implement `useFocusTrap` (WCAG accessibility)

### P1 - Core Workflows
4. Staff claims-returned notifications
5. Walk-in SMS notifications
6. Staff fines: payment processing + waiving (3 endpoints)
7. Staff lost & damaged workflows (13 endpoints)
8. Circulation hold/overdue processing (4 endpoints)

### P2 - Feature Completeness
9. Board management stubs (9 endpoints)
10. Makerspace full implementation (23 endpoints across patron + staff)
11. Legal services stubs (8 endpoints)
12. Indie author/ebook stubs (18 endpoints across 3 files)
13. Learning/quiz/certificate stubs (14 endpoints)
14. Financial report PDF generation
15. NeurodivergentSettings persistence

### P3 - Tech Debt Cleanup
16. Delete 7 dead duplicate API modules
17. Remove deprecated `frontend/src/utils/api.ts`
18. Consolidate diverged `staff_lost_damaged` files
19. Register or remove unregistered makerspace routers
20. Replace hardcoded branding hook with real config
21. Clean up signage analytics placeholder
22. Expand unified reversal handlers
