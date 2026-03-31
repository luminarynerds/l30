# Interlibrary Loan (ILL) — Test Findings & Bug Report

**Date:** 2026-03-13
**Tested by:** Claude (live browser + API testing)
**Environment:** librarians.cloud (production), port 8081
**Account:** admin@littleschitt.com (ADMIN role)

---

## Summary

The ILL system is a **substantial, well-built feature** (~3,900 LOC across 6 files) with 30+ API endpoints, 4 database tables, and a 14-state lifecycle. The backend API is largely solid — all endpoints respond correctly, the lifecycle works end-to-end, and reporting/analytics produce accurate data.

However, there are **12 bugs** ranging from a **critical UI blocker** (staff tabs invisible) to validation gaps and accessibility issues.

---

## Bugs Found

### CRITICAL

#### Bug #1: Staff tabs invisible — role case mismatch
- **File:** `frontend/src/pages/InterlibraryLoanPage.tsx:591`
- **Impact:** Staff cannot access All Requests, Partner Libraries, or Reports tabs
- **Cause:** Frontend checks `['staff', 'admin', 'super_admin', 'director']` (lowercase) but backend returns `['STAFF', 'ADMIN', 'SUPER_ADMIN', 'DIRECTOR']` (uppercase)
- **Fix:** Change to `user.role.toLowerCase()` or match uppercase values:
  ```typescript
  // Line 591 - change:
  const isStaff = user && ['staff', 'admin', 'super_admin', 'director'].includes(user.role)
  // To:
  const isStaff = user && ['STAFF', 'ADMIN', 'SUPER_ADMIN', 'DIRECTOR'].includes(user.role)
  ```

### HIGH

#### Bug #2: No pickup branch selector in request form
- **File:** `frontend/src/pages/InterlibraryLoanPage.tsx` (NewRequestForm component, ~line 91-241)
- **Impact:** Patrons can't specify which branch to pick up their ILL item from
- **Note:** The API supports `pickup_branch_id` in `createILLRequest()`, the form just doesn't include the field
- **Fix:** Add a branch dropdown to the form, populated from the branches API

#### Bug #3: Empty title accepted by backend
- **Endpoint:** `POST /api/v1/ill/requests`
- **Impact:** Requests with `title: ""` are created successfully (201), producing cards with no title
- **Fix:** Add `min_length=1` validator to the `title` field in `backend/app/schemas/interlibrary_loan.py` (ILLRequestCreate)

#### Bug #4: Duplicate partner code returns 500
- **Endpoint:** `POST /api/v1/ill/staff/partners`
- **Impact:** Creating a partner with an existing code causes unhandled IntegrityError (500 Internal Server Error)
- **Fix:** Catch `IntegrityError` in the service layer and return 409 Conflict with message "Partner with code X already exists"

#### Bug #8: No status transition validation
- **Endpoint:** `PATCH /api/v1/ill/staff/requests/{id}`
- **Impact:** Any status can be changed to any other status (e.g., `completed → pending`). The backend has no state machine enforcement.
- **Fix:** Add a `VALID_TRANSITIONS` dict to the service layer that defines which status changes are allowed:
  ```python
  VALID_TRANSITIONS = {
      'pending': ['searching', 'cancelled'],
      'searching': ['located', 'not_found', 'cancelled'],
      'located': ['submitted', 'cancelled'],
      'submitted': ['approved', 'denied', 'cancelled'],
      'approved': ['in_transit'],
      'in_transit': ['received'],
      'received': ['checked_out'],
      'checked_out': ['returned', 'lost'],
      'returned': ['return_in_transit'],
      'return_in_transit': ['completed'],
      'completed': [],  # terminal
      'cancelled': [],  # terminal
      'denied': [],      # terminal
      'not_found': ['searching'],  # allow retry
      'lost': [],        # terminal
  }
  ```

### MEDIUM

#### Bug #6: Empty-title card displays author as title
- **File:** `frontend/src/pages/InterlibraryLoanPage.tsx` (PatronRequestCard component)
- **Impact:** When title is empty, the card heading shows the author text where the title should be, misleading users
- **Fix:** This is resolved by Bug #3 (prevent empty titles). Optionally add frontend guard: `{title || 'Untitled Request'}`

#### Bug #7: Due date off by one day (timezone issue)
- **File:** `frontend/src/pages/InterlibraryLoanPage.tsx` (PatronRequestCard component)
- **Impact:** API returns `due_date: "2026-05-08"` but UI displays "Due May 7, 2026" — off by one
- **Cause:** Date string `"2026-05-08"` parsed as UTC midnight, then displayed in local timezone (negative offset = previous day)
- **Fix:** Parse date-only strings without timezone conversion:
  ```typescript
  // Instead of: new Date(due_date)
  // Use: new Date(due_date + 'T12:00:00') or split and construct manually
  ```

#### Bug #9: Completed requests still show due date
- **File:** `frontend/src/pages/InterlibraryLoanPage.tsx` (PatronRequestCard component)
- **Impact:** Completed/cancelled requests display "Due May 7, 2026" which is irrelevant and confusing
- **Fix:** Conditionally hide due date for terminal statuses:
  ```typescript
  {!['completed', 'cancelled', 'lost'].includes(status) && due_date && (
    <span>Due {formatDate(due_date)}</span>
  )}
  ```

### LOW (Accessibility)

#### Bug #10 (A11y): Empty heading element for empty-title requests
- **Impact:** Screen readers announce an empty heading — WCAG 1.3.1 violation
- **Fix:** Resolved by Bug #3 (prevent empty titles) + frontend fallback text

#### Bug #11 (A11y): Status badges lack semantic structure
- **Impact:** Status text ("Pending", "Cancelled", etc.) are plain divs — screen readers don't announce them as status indicators
- **Fix:** Add `role="status"` or use `aria-label` on the badge container

#### Bug #12 (A11y): Tab navigation missing aria-label
- **Element:** The `<nav>` element wrapping the tab buttons (My Requests, All Requests, etc.)
- **Fix:** Add `aria-label="Interlibrary loan sections"` to the nav element

---

## What Works Well

| Area | Status | Notes |
|------|--------|-------|
| Patron request submission | PASS | Form works, creates request, shows card |
| Tracking updates (expand/collapse) | PASS | Shows timeline with dates and messages |
| Cancel request (patron) | PASS | Works for pending/searching/located/submitted states |
| Cancel validation | PASS | Rejects cancel for checked_out, completed, cancelled |
| Auto-search & submit | PASS | Finds partners, selects cheapest, transitions statuses |
| Full lifecycle (14 states) | PASS | pending → ... → completed works end-to-end |
| Renewal | PASS | Extends due date, increments count, respects max_renewals |
| Cost tracking | PASS | Add records, auto-update actual_cost, category breakdown |
| Shipping label generation | PASS | Returns structured from/to address data |
| Fill rate reporting | PASS | Accurate totals, percentages, turnaround time |
| Cost summary reporting | PASS | Borrowing/lending/net costs by category |
| Reciprocal dashboard | PASS | Per-partner stats with balance tracking |
| Due date reminders | PASS | Upcoming/overdue filtering with 30-day cap |
| Partner CRUD | PASS | Create, update, list, filter by status/search |
| Partner search | PASS | Returns all active partners with availability |
| Staff request filtering | PASS | Filter by patron, partner, status, type |
| Feature flag gating | PASS | `ill_enabled` controls route access |
| `/ill` redirect | PASS | Redirects to `/interlibrary-loan` |
| Request pagination | PASS | offset/limit work on list endpoints |
| Error handling (404s) | PASS | Non-existent requests return proper 404 |

---

## Test Data Created

| Item | Count | Notes |
|------|-------|-------|
| Partner Libraries | 3 | Elm Valley (free), Thornbridge ($5), Sunrise ($2.50) |
| ILL Requests | 4 | 1 completed, 1 cancelled, 2 pending |
| Tracking Updates | ~18 | Auto-generated through lifecycle + 1 manual |
| Cost Records | 1 | $8.50 shipping on request #1 |

---

## Recommended Fix Priority

1. **Bug #1** (staff tabs) — Fix immediately, this blocks all staff workflows
2. **Bug #8** (status transitions) — Data integrity risk, allows nonsensical state changes
3. **Bug #3** (empty title) — Input validation, easy fix
4. **Bug #4** (duplicate partner 500) — Error handling, easy fix
5. **Bug #7** (date off-by-one) — User-facing display bug
6. **Bug #9** (due date on completed) — UX confusion
7. **Bug #2** (pickup branch) — Feature gap
8. **Bug #6** (title/author confusion) — Resolved by #3
9. **Bugs #10-12** (a11y) — Accessibility compliance
