# Business Logic Audit Report

**Date:** 2026-03-07
**Scope:** Full-stack audit of LSC Integrated Library System
**Focus:** Missing business logic, disconnected features, stub implementations

---

## Executive Summary

This audit identified **6 critical categories** of gaps where the system either lacks business logic, has stubbed/placeholder implementations, or has frontend features disconnected from the backend. The most impactful findings are:

1. **No payment processing** — All payment flows (fines, printing, deposits, makerspace) record transactions in the database but never charge the customer
2. **18+ notification types defined but not implemented** — Event, training, board, and delivery notifications are defined in the model but have no email implementation
3. **Frontend pages using hardcoded mock data** — Tutor and Learner dashboards show fake demo data
4. **Learning features use localStorage only** — Bookmarks, recently viewed, and lesson progress never sync to the backend
5. **Financial reports partially stubbed** — 3 service methods raise `NotImplementedError`
6. **Floating collection logic is a no-op** — Branch item routing after check-in does nothing

---

## 1. Payment Processing — No Actual Charges Occur

**Severity: CRITICAL**

The system records payment transactions in the database but **never integrates with a payment processor** (Stripe, Square, PayPal, etc.) for incoming customer payments. The only implemented payment integration is Stripe Connect for **outgoing** author royalty payouts.

### Affected Flows

| Feature | File | Issue |
|---------|------|-------|
| **Fine payments** | `backend/app/api/v1/staff_fines.py` | Staff selects "card" → database says "paid" → card never charged |
| **Print job payments** | `backend/app/services/print_service.py:244-262` | `payment_processed = True` set without any processor call |
| **Patron account deposits** | `backend/app/services/account_service.py:68-104` | Balance increases immediately on "credit_card" deposit — no charge |
| **Makerspace payments** | `backend/app/services/makerspace/payment_service.py:35-88` | Payment status set to `paid` instantly — no processor |
| **Room booking fees** | `backend/app/models/room.py` | Room model has no `fee`/`hourly_rate` fields at all |

### What's Missing

- Stripe Payment Intent API integration for incoming payments
- Card tokenization and validation (Stripe Elements)
- Webhook endpoint at `/webhooks/stripe` for charge confirmations
- 3D Secure / SCA authentication
- Payment status lifecycle (`pending` → `processing` → `completed`/`failed`)
- Reconciliation between recorded payments and bank deposits
- PCI compliance handling
- Refund processor integration

### What Works

- Stripe Connect for author payouts (`backend/app/services/stripe_connect_service.py`) — fully implemented with idempotency keys
- Cost calculation logic (print pricing, fine calculation) — correct
- Receipt number generation — working
- Transaction history logging — working

---

## 2. Notification & Email Gaps

**Severity: HIGH**

The notification model (`backend/app/models/notification.py`) defines 63+ notification types. Only ~19 are fully implemented. 18+ have **no implementation at all**.

### Critical Missing Notifications

| Notification | Status | Impact |
|-------------|--------|--------|
| **Welcome email after registration** | NOT SENT | New users get verification email but no onboarding |
| **Account locked notification** | TYPE DEFINED, NO EMAIL | Security gap — users don't know their account is locked |
| **Fine assessment notice** | TYPE DEFINED, NO EMAIL | Patrons don't know a fine was added |
| **Fine payment confirmation** | NOT IMPLEMENTED | No receipt email after paying a fine |
| **Event registration confirmation** | NOT IMPLEMENTED | Patrons register for events with zero confirmation |
| **Event reminder (24h before)** | NOT IMPLEMENTED | No-shows likely higher without reminders |
| **Event cancelled notification** | NOT IMPLEMENTED | Patrons show up to cancelled events |
| **Password reset confirmation** | NOT SENT | Security gap — no "password was changed" email |
| **Hold cancelled by staff** | TYPE DEFINED, NO EMAIL | Patron doesn't know their hold was removed |

### Training/Learning Notifications — All 8 Types Unimplemented

Defined in model but no code exists:
- `TRAINING_NEW_COURSE`, `TRAINING_COURSE_COMPLETED`, `TRAINING_MILESTONE_REACHED`
- `TRAINING_CERTIFICATE_EARNED`, `TRAINING_STREAK_REMINDER`, `TRAINING_NEW_CONTENT`
- `TRAINING_SKILL_ASSESSMENT_DUE`, `TRAINING_WEEKLY_DIGEST`

### Board Governance Notifications — All Unimplemented

- `BOARD_MEETING_SCHEDULED` — no email
- `BOARD_AGENDA_PUBLISHED` — no email

### Home Delivery Notifications — 8 of 10 Missing

Only `DELIVERY_REMINDER` is implemented. Missing: `DELIVERY_SCHEDULED`, `DELIVERY_RESCHEDULED`, `DELIVERY_OUT_FOR_DELIVERY`, `DELIVERY_COMPLETED`, `DELIVERY_FAILED`, `VOLUNTEER_ASSIGNED`, `ENROLLMENT_APPROVED`, `ENROLLMENT_PAUSED`.

### Makerspace Notifications — Code Exists But Disconnected

`backend/app/services/notifications/makerspace.py` defines 12 notification methods (reservation, job status, waitlist, workshop, certification). However, the makerspace API endpoints do not appear to call these notification methods — the code is written but not wired up.

---

## 3. Frontend Pages Using Mock/Placeholder Data

**Severity: HIGH**

### Tutor Dashboard — Fully Hardcoded

**File:** `frontend/src/pages/literacy/TutorDashboardPage.tsx:53-127`

Comment on line 53: `// Fetch tutor profile (placeholder data for demo)`

All data is hardcoded:
- `totalLearnersAssigned: 4`, `totalHoursTaught: 64.5`, `averageRating: 4.8`
- 4 fake assigned learners with names, dates, hours
- Hardcoded upcoming sessions

No API calls are made. Dashboard never updates with real data.

### Learner Dashboard — Partially Hardcoded

**File:** `frontend/src/pages/literacy/LearnerDashboardPage.tsx:74-90`

Comment on line 74: `// Fetch upcoming sessions (placeholder - would come from actual API)`

Sessions data is hardcoded with fake tutors and dates. Other sections (progress, goals, recommendations) correctly fetch from API.

### Business Resources Page — All URLs Are `#`

**File:** `frontend/src/pages/BusinessResourcesPage.tsx:76-239`

16+ resource links all point to `url: '#'` — none link to actual resources.

### Community Resources Page — All URLs Are `#`

**File:** `frontend/src/pages/CommunityResourcesPage.tsx:41-70`

12+ community resource links (food bank, health centre, housing, etc.) all point to `url: '#'`.

---

## 4. Learning Features — localStorage Only, No Backend Sync

**Severity: MEDIUM-HIGH**

### Missing Backend Endpoints

| Feature | Expected Endpoint | Current Behavior |
|---------|------------------|------------------|
| Recently viewed courses | `GET /learning/my-recent-courses` | localStorage only |
| Track course view | `POST /learning/courses/{id}/view` | localStorage only |
| Save lesson position | `PUT /learning/lessons/{id}/position` | localStorage only |
| Get bookmarks | `GET /learning/my-bookmarks` | localStorage only |
| Toggle bookmark | `POST/DELETE /learning/lessons/{id}/bookmark` | localStorage only |

**Files with TODOs:**
- `frontend/src/pages/LearnPage.tsx:66-91` — 4 TODOs referencing missing endpoints
- `frontend/src/pages/LessonViewerPage.tsx:105-122` — 2 TODOs referencing missing endpoints

**Impact:** User progress is lost when they switch devices or clear browser data. No server-side analytics on learning engagement.

---

## 5. Backend Stub Implementations

**Severity: MEDIUM-HIGH**

### Financial Reports — 3 Methods Raise NotImplementedError

**File:** `backend/app/services/financial_reports_service.py`

| Method | Line | Error Message |
|--------|------|---------------|
| `get_fund_overview()` | 727 | "Fund overview not yet implemented — requires integration with accounting system" |
| `get_acquisition_spending()` | 740 | "Acquisition spending not yet implemented — requires Acquisition and PurchaseOrder models" |
| `list_monthly_reports()` | 866 | "Monthly report listing not yet implemented — requires report storage in database" |

The API layer (`backend/app/api/v1/financial_reports.py`) properly catches these and returns HTTP 501, so this won't crash — but the endpoints exist and return errors.

### Consortium SSO — Always Returns None

**File:** `backend/app/services/consortium_service.py:668-684`

The `validate_sso_token()` method is a placeholder:
```python
# Actual SSO validation would happen here based on provider
# This is a placeholder that would integrate with SAML, OAuth2, etc.
return None  # Always fails
```

SSO login will always fail for consortium patrons.

### Tax Reporting — Hardcoded Placeholder Data

**File:** `backend/app/services/tax_reporting_service.py:133-134`

```python
"ssn_or_ein": "XXXX-XXXX",  # Would need to collect from author
"address": "NOT COLLECTED",  # Would need address from author
```

1099 tax forms will generate with placeholder SSN/EIN and no address. Tax compliance is non-functional for the indie author royalty program.

---

## 6. Floating Collection Logic — No-Op

**Severity: MEDIUM**

**File:** `backend/app/services/branch_service.py:787-793`

```python
if assignment.is_floating:
    # For floating items, don't return to home
    pass  # <-- does nothing
elif assignment.float_scope == FloatingCollectionType.NO_FLOAT:
    # Non-floating items should eventually return home
    pass  # <-- does nothing
```

When items are checked in at a branch that isn't their home branch:
- **Floating items** should stay at the current branch (no routing action needed, but should be explicitly handled)
- **Non-floating items** should be flagged for transit back to their home branch — this never happens

Items checked in at the wrong branch will never be routed home.

---

## 7. Other Gaps

### Household Links — Missing Timestamp

**File:** `backend/app/api/v1/households.py:370`

```python
linked_at=None,  # TODO: Get from household_links table
```

Household member responses always show `linked_at: null`. Should pull from `HouseholdLink.updated_at`.

### Staff Search Modal — Keyboard Navigation Not Implemented

**File:** `frontend/src/components/AdvancedStaffSearchModal.tsx:79,84`

```typescript
// TODO: Implement result navigation  (ArrowUp/ArrowDown)
// TODO: Implement selection  (Enter key)
```

Keyboard-based result navigation doesn't work despite the modal being designed for it.

### API Shim Files — Migration TODOs

Several API files are import shims with a deadline:

```
TODO(2026-06-30): Remove this shim after import migration completes.
```

**Files:** `staff_rooms.py`, `staff_reports.py`, `staff_patrons_account.py`, `acquisition_po.py`, `staff_outreach.py`, `staff_catalog.py`

These should be cleaned up by the June 2026 deadline.

---

## Priority Matrix

| Priority | Category | Items |
|----------|----------|-------|
| **P0 — Critical** | Payment processing | Implement Stripe for incoming payments (fines, prints, deposits, makerspace) |
| **P0 — Critical** | Room booking fees | Add pricing fields to Room model and payment flow |
| **P1 — High** | Notifications | Welcome email, fine notices, event confirmations/reminders |
| **P1 — High** | Mock data | Replace hardcoded data in Tutor/Learner dashboards with API calls |
| **P1 — High** | Makerspace notifications | Wire existing notification code to API endpoints |
| **P2 — Medium** | Learning sync | Build backend endpoints for bookmarks, recently viewed, lesson progress |
| **P2 — Medium** | Financial reports | Implement fund overview, acquisition spending, report listing |
| **P2 — Medium** | Floating collections | Implement item routing logic for non-floating items |
| **P2 — Medium** | Tax reporting | Collect SSN/EIN and address from indie authors |
| **P3 — Lower** | SSO integration | Implement actual SAML/OAuth2 validation |
| **P3 — Lower** | Training notifications | Implement all 8 training notification types |
| **P3 — Lower** | Placeholder URLs | Replace `#` links on Business/Community Resources pages |
| **P3 — Lower** | API shims | Remove by 2026-06-30 deadline |

---

## 8. Backend Modules Not Registered in Router — Frontend Gets 404s

**Severity: HIGH**

The backend router registry (`backend/app/api/v1/registry.py`) uses feature guards and lazy-loading to control which modules are active. Several modules have backend code **and** frontend API clients, but the routers are **not registered**, causing 404 errors when the frontend calls them.

### ~~Modules With Backend Code But No Router Registration~~ (RESOLVED)

~~Cannabis and print-notices were initially reported as unregistered, but on closer inspection both ARE registered in `register_all_routers()`:~~
- ~~Cannabis: registered at bottom of `register_all_routers()` (line 817-819)~~
- ~~Print notices: registered via `register_circulation_operations_routers()` (line 591-597)~~

### Feature-Gated Modules (Work Only When Flag Enabled)

These modules are conditionally registered. If the feature flag is disabled (which appears to be the default), the frontend gets 404s:

| Module | Feature Guard | Frontend API Calls |
|--------|--------------|-------------------|
| **Indie/self-publishing** | Not in registry at all | 72 calls across 10+ API files |
| **Board & strategic planning** | `require_board_features_enabled` | 57 calls |
| **Acquisition/collection dev** | `require_acquisition_enabled` | 39 calls |
| **Makerspace** | `require_makerspace_enabled` | 42 calls |

### Frontend Calls to Completely Missing Endpoints (~112 orphaned)

These frontend API calls reference endpoints with no matching backend route:
- EDI services: `/edi/invoices/batch-reconcile`, `/edi/process-inbound`, `/edi/send-order`
- External catalog services: `/feedbooks/*`, `/gutenberg/*`, `/librivox/*`, `/open-library/*`
- Staff features: `/staff/command-search`, `/staff/patron-groups`, `/staff/patrons/{id}/notes`
- Other: `/equipment`, `/card-applications`, `/shift-swap`, `/volunteers`, `/task-batching`

### Recommendation

1. Register cannabis and print-notices routers if these features are intended to be active
2. Ensure feature flags are properly configured in deployment so gated modules load when expected
3. Clean up frontend API clients for truly removed features to avoid silent 404 failures
4. Add frontend error boundaries or feature checks before calling gated endpoints
