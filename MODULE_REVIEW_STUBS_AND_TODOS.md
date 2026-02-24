# Module Review: Stubs, TODOs, and Incomplete Implementations

**Original Audit Date:** 2026-02-10
**Last Updated:** 2026-02-24
**Scope:** Full codebase audit of `/backend` and `/frontend`

---

## Executive Summary

| Category | Original Count | Current Count | Status |
|---|---|---|---|
| Service-layer TODOs (missing integrations) | **6** | **0** | ✅ All resolved |
| Backend 501 Not Implemented endpoints | **47** | **0** | ✅ All resolved (implemented or removed) |
| Backend TODO stub endpoints | **147** | **~49** | 🔧 Reduced by ~67% |
| Frontend stub modules | **5** | **2** | 🔧 3 resolved |
| Duplicate/dead API modules | **7 pairs** | **0** | ✅ All cleaned up |
| Financial Reports PDF stub | **1** | **0** | ✅ Implemented with ReportLab |

---

## 1. ~~CRITICAL: Service-Layer Missing Integrations~~ — ALL RESOLVED ✅

### 1.1 ~~Panic Alert Notifications~~ — RESOLVED ✅
- `_notify_alert_recipients()` now sends email, SMS, and in-app notifications via `UnifiedNotificationService` and `SMSService`.
- Notifications bypass Do-Not-Disturb for emergency priority.

### 1.2 ~~Claims Returned Notifications~~ — RESOLVED ✅
- `UnifiedNotificationService.send_templated()` sends email notifications to staff.
- In-app `Notification` records are created for each staff member.

### 1.3 ~~Walk-In SMS Notifications~~ — RESOLVED ✅
- `SMSService.queue_sms()` and `SMSService.send_queued_sms()` handle SMS delivery.
- Bypasses opt-out and DND for time-sensitive room notifications.

### 1.4 ~~Signage Analytics~~ — RESOLVED ✅
- Engagement score is now calculated dynamically from analytics records (interaction rate + display time).
- Defaults to 0.0 when no analytics data is available.

### 1.5 ~~Annual Report Models~~ — RESOLVED ✅
- `Program` and `ProgramRegistration` models exist at `backend/app/models/program.py`.

### 1.6 ~~Unified Reversal Service~~ — RESOLVED ✅
- Refactored into strategy pattern with dedicated handlers (AuditReversalStrategy, CirculationReversalStrategy, etc.).

---

## 2. Backend TODO Stub Endpoints (~49 remaining)

Reduced from 147 to ~49 through implementation and cleanup.

### Remaining stubs by module:

| Module | File | Stub Count |
|---|---|---|
| Indie Content | `indie/content.py` | 6 |
| Outreach | `outreach.py` | 6 |
| EDI | `edi.py` | 4 |
| Review Responses | `review_responses.py` | 4 |
| Indie Lending | `indie/lending.py` | 3 |
| Privacy (child) | `privacy.py` | 3 |
| Other modules | various | ~23 |

---

## 3. ~~Backend 501 Not Implemented Endpoints~~ — ALL RESOLVED ✅

Originally 47 endpoints returning HTTP 501. Resolution breakdown:

| Action | Count | Details |
|---|---|---|
| Implemented | 3 | consortiums patron-link, partner-collaboration update + thank-you |
| Implemented (state compliance) | 1 | GET /dashboard/config |
| Removed (GET-shadow-POST stubs) | 14 | Meaningless GET duplicates of POST/PUT endpoints across 6 files |
| Previously resolved | 29 | Makerspace, circulation, staff fines, staff circulation endpoints |

---

## 4. Frontend Stubs

### 4.1 ~~`frontend/src/utils/api.ts`~~ — RESOLVED ✅ (deleted)

### 4.2 ~~`frontend/src/contexts/NeurodivergentSettingsContext.tsx`~~ — RESOLVED ✅
- Persistence added with `exportSettings()` and `importSettings()` methods.
- Tracks `lastModified` timestamps.

### 4.3 ~~`frontend/src/hooks/useFocusTrap.ts`~~ — RESOLVED ✅
- Fully implemented (370 lines) with WCAG 2.1 compliance.
- Tab/Shift+Tab cycling, Escape key handling, focus restoration, dynamic DOM monitoring.

### 4.4 `frontend/src/hooks/use-branding.ts` — STILL HARDCODED
- Returns a fixed amber/yellow color palette regardless of context.
- **Missing:** Backend branding config, multi-tenant/theme support.

### 4.5 `frontend/src/pages/IndieAuthorEarningsPage.tsx` — STILL STUB API
- API functions return `Promise.resolve(null)`.
- **Fix:** Implement the API functions with real backend calls.

---

## 5. ~~Financial Reports Service Stub~~ — RESOLVED ✅
- `_generate_monthly_report_pdf()` now generates real PDFs using ReportLab with styled paragraphs, tables for revenue summary, fine trends, payment methods, and financial health metrics.

---

## 6. ~~Duplicate / Dead API Modules~~ — ALL CLEANED UP ✅
- All dead duplicate files have been removed.

---

## 7. Updated Prioritization

### Remaining Work

#### P2 - Feature Completeness (stub endpoints)
1. Indie content/ebook/lending stubs (~12 endpoints across 3 files)
2. Outreach stubs (6 endpoints)
3. EDI stubs (4 endpoints)
4. Review responses stubs (4 endpoints)
5. Privacy stubs (3 endpoints)
6. Other scattered stubs (~20 endpoints across ~19 files)
7. IndieAuthorEarningsPage frontend API functions

#### P3 - Tech Debt
8. Replace hardcoded branding hook with real config (`use-branding.ts`)
