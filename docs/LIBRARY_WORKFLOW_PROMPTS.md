# Library Site Workflow Prompts — QA Testing with Opus

Step-by-step prompts for Opus to exercise the three core patron and staff workflows
on the LSC library site. Each prompt is self-contained and includes the happy path,
key validations, and common edge cases to probe.

Use these against a running instance (local `http://localhost:5173` or
staging) with seed data loaded (`python backend/scripts/seed_test_accounts.py`).

---

## Seed accounts reference

| Role   | Email                        | Password    |
|--------|------------------------------|-------------|
| Admin  | admin@library.test           | Admin123!   |
| Staff  | staff@library.test           | Staff123!   |
| Patron | patron.reader@library.test   | Patron123!  |
| Patron | patron.active@library.test   | Patron123!  |

---

## 1. Create a Patron Account

### 1A — Happy-path registration

```
Go to the library site and register a brand-new patron account:

1. Navigate to /register.
2. Fill in the registration form:
   - First name: "Testwell"
   - Last name: "Browning"
   - Email: testwell.browning@example.com
   - Password: SecurePass99! (must score at least "Strong" on the strength meter)
   - Phone: 555-867-5309
   - Address: 123 Elm Street, Schitt Creek, ON
3. Submit the form and verify:
   - A success message appears confirming the account was created.
   - An email-verification step is presented (resend link visible).
   - The patron is NOT fully logged in until email is verified.
4. Verify the account via the email-verification flow (or call
   POST /api/v1/auth/verify-email directly with the token).
5. After verification, log in with the new credentials.
6. Confirm the patron lands on /account (or /my-account) and sees:
   - "Testwell Browning" in the header or profile area.
   - Tabs for checkouts, holds, fines, and settings.
   - No active checkouts or fines (fresh account).
7. Navigate to the Settings or Profile tab and confirm:
   - Email, phone, and address display correctly.
   - A library card number has been assigned.
```

**What to watch for:**
- Password strength indicator updates in real time as you type.
- Email typo-correction suggestions fire for common misspellings (e.g., "gmial.com").
- Duplicate-email check stops submission if the email already exists.
- The form preserves field values on validation error (no data loss on re-submit).

---

### 1B — Duplicate-email rejection

```
Attempt to register again using the same email (testwell.browning@example.com):

1. Navigate to /register and fill in the same email.
2. Submit the form.
3. Verify an inline error message indicates the email is already in use.
4. Verify the form does NOT clear other fields (name, phone, etc.).
```

**Expected:** Registration blocked with a clear, non-leaking error message. The
system should not reveal whether the email belongs to an active account (privacy).

---

### 1C — Validation edge cases

```
Test the registration form's field-level validation:

1. Submit with all fields empty → verify required-field errors appear on each field.
2. Enter a password shorter than 8 characters → verify strength meter shows "Weak"
   and submission is blocked.
3. Enter an email without "@" → verify inline email format error.
4. Enter a phone number with letters → verify inline phone format error.
5. Enter a very long first name (300+ characters) → verify max-length enforcement.
6. Use special characters in the name field (e.g., "O'Brien-Müller") → verify
   accepted (internationalized names must work).
```

**Expected:** Every invalid field shows an inline error. No server round-trip
required for basic format checks. Internationalized input accepted.

---

### 1D — Staff-side account creation

```
Log in as staff (staff@library.test / Staff123!):

1. Navigate to Staff Dashboard → Patrons.
2. Use the "Add Patron" or "New Patron" action.
3. Create a patron with:
   - First name: "Manual"
   - Last name: "Entry"
   - Email: manual.entry@example.com
   - Patron type: Adult
4. Verify the patron appears in the patron search results.
5. Verify a library card number is auto-assigned.
6. Search for the patron by name and by card number — both should return a match.
```

**Expected:** Staff can create patrons directly, bypassing email verification.
Patron type, card assignment, and search indexing all happen immediately.

---

## 2. Check Out a Book

### 2A — Patron searches catalog and places a hold

```
Log in as patron (patron.reader@library.test / Patron123!):

1. Navigate to /catalog.
2. Search for a book (try "fiction" or a title from the seed data).
3. Verify search results appear with:
   - Title, author, cover image (or placeholder).
   - Availability status for each item.
   - Item type badges (Book, Audiobook, DVD, etc.).
4. Click on an available book to view its detail page (/catalog/{id}).
5. Verify the detail page shows:
   - Full description, publication year, publisher, subjects.
   - Number of copies and availability per branch.
   - A "Place Hold" or "Check Out" button.
6. Click "Place Hold" (if the item is currently checked out by someone else):
   - Select a pickup location (branch).
   - Confirm the hold.
   - Verify a success message with queue position (e.g., "You are #2 in line").
   - Navigate to /account → Holds tab and confirm the hold appears as "Pending."
7. If the item is available, click "Check Out" (self-checkout):
   - Navigate to /account → Self-Checkout tab.
   - Enter or scan the item barcode.
   - Verify the checkout succeeds with due date displayed (today + 21 days).
   - Navigate to /account → Checkouts tab and confirm the item appears as "Active."
```

**What to watch for:**
- Catalog search supports partial title, author, and ISBN lookups.
- Filter sidebar lets you narrow by item type, availability, and branch.
- Sort options (Relevance, Title, Author, Year) reorder results correctly.
- Placing a hold on an item you already have checked out is blocked with a message.

---

### 2B — Staff checkout workflow

```
Log in as staff (staff@library.test / Staff123!):

1. Navigate to Staff Dashboard → Circulation (or /staff/circulation).
2. Search for a patron by name or card number in the patron search field.
3. Select "patron.active@library.test" from the results.
4. Verify the patron's account summary loads:
   - Active checkouts count.
   - Outstanding fines (if any).
   - Hold count.
   - Account status (active / suspended / blocked).
5. In the barcode input field, enter an item barcode (or use a known item ID).
6. Press Enter or click "Checkout."
7. Verify:
   - A success confirmation appears with title and due date.
   - The item appears in the patron's active checkout list below.
   - The item status in the catalog changes to "Checked Out."
8. Check out 2-3 more items to verify the list updates in real time.
9. Try checking out an item that is already checked out to another patron →
   verify an error is displayed and no double-checkout occurs.
```

**Expected:** Staff workflow is keyboard-optimized — barcode field auto-focuses
after each transaction. Success/error feedback is immediate and audible-ready.

---

### 2C — Streamlined / fast checkout

```
As staff, navigate to /staff/checkout/streamlined:

1. Verify the fast-checkout interface loads with a minimal, distraction-free layout.
2. Scan or type a patron barcode/card number → patron loads.
3. Scan or type item barcodes in rapid succession (3-5 items).
4. Verify each item registers immediately with a success indicator.
5. Verify running total of items checked out is visible.
6. When done, finalize the session.
```

**Expected:** Optimized for speed — no extra clicks between items. Error items
(already checked out, on hold for someone else) display inline without
interrupting the flow.

---

### 2D — Renewal

```
Log in as patron (patron.reader@library.test / Patron123!):

1. Navigate to /account → Checkouts tab.
2. Find an active checkout and click the "Renew" button.
3. Verify:
   - The due date extends by 21 days from today.
   - The renewal count increments (visible in item details).
   - A success message confirms the renewal.
4. Attempt to renew an item that has a hold placed on it by another patron →
   verify the renewal is blocked with a message explaining why.
5. If the item has reached max renewals, verify the "Renew" button is disabled
   or shows "Max renewals reached."
```

**Expected:** Renewals extend the due date and increment the counter. Blocked
renewals explain the reason clearly (hold exists, max reached, or fine block).

---

### 2E — Return / check-in (staff)

```
Log in as staff:

1. Navigate to Staff Dashboard → Circulation.
2. Use the check-in / return field.
3. Scan or enter the barcode of a checked-out item.
4. Verify:
   - The item is marked as returned.
   - If on-time: no fine generated, item status → Available.
   - If overdue: fine amount displayed using tiered rates
     (Days 1-7 @ $0.25, Days 8-14 @ $0.50, Days 15+ @ $1.00).
5. If the returned item has a pending hold:
   - Verify a "Hold Alert" modal or banner appears.
   - Verify the hold transitions to "Ready" status.
   - Verify a notification is triggered to the hold patron.
6. Check-in 2-3 items in sequence to test the flow continuity.
```

**Expected:** Check-in is fast and provides immediate feedback. Overdue fines are
calculated automatically. Hold-triggered interruptions are clear but non-blocking.

---

### 2F — Checkout edge cases

```
Test these checkout scenarios as staff:

1. Fine-blocked patron: Check out an item for a patron with > $25 in fines →
   expect the system to block the checkout with a fine-block message.
2. Checkout limit: Check out items until the patron hits their limit (default 15) →
   expect the next checkout to be refused.
3. Item on hold for someone else: Try to check out an item that is "Ready" on
   the hold shelf for a different patron → expect a warning/block.
4. Non-existent barcode: Enter a barcode that doesn't exist → expect "Item not
   found" error.
5. Inactive patron: Try to check out to a suspended or blocked patron → expect
   the system to display the account status and block the transaction.
```

**Expected:** Every guard rails fires with a clear, actionable message. No data
corruption in any failure scenario.

---

## 3. Run a Report

### 3A — Daily circulation report (staff)

```
Log in as staff (staff@library.test / Staff123!):

1. Navigate to Staff Dashboard → Reports (or /staff/reports).
2. Verify the Circulation Reports page loads with a dashboard showing:
   - Today's checkouts count.
   - Today's returns count.
   - Active overdue items count.
   - Active holds count.
3. Check that the date defaults to today.
4. Click on the "Checkouts Today" card to drill down:
   - Verify a detailed list of today's checkouts appears.
   - Verify each row includes patron name, item title, due date, and staff who
     processed the transaction.
5. Change the date to yesterday using the date picker → verify stats update.
6. Export the daily report as CSV:
   - Click the CSV/Export button.
   - Verify the file downloads with correct headers and data.
7. Try the PDF export option if available → verify it generates a formatted report.
```

**What to watch for:**
- Dashboard cards animate or update when the date changes.
- Zero-state messaging appears cleanly when no transactions exist for a date.
- CSV export includes all columns visible in the UI.

---

### 3B — Overdue items report

```
As staff, on the Circulation Reports page:

1. Navigate to the Overdue Items section/tab.
2. Verify the overdue list displays:
   - Patron name and contact info.
   - Item title and barcode.
   - Days overdue.
   - Accrued fine amount.
3. Filter by minimum days overdue (e.g., > 7 days) → verify list narrows.
4. Filter by patron type (e.g., Adult only) → verify results match.
5. Sort by days overdue descending → verify the most overdue items appear first.
6. Search for a specific patron by name → verify the list filters to that patron.
7. Export the filtered overdue report as CSV.
```

**Expected:** Overdue report supports filtering, sorting, search, and export.
Fine amounts match the tiered rate structure. PII (patron contact info) is only
visible to authorized staff roles.

---

### 3C — Popular items / circulation trends

```
As staff, on the Circulation Reports page:

1. Navigate to the "Popular Items" section.
2. Verify a ranked list of most-checked-out items appears.
3. Filter by item category (e.g., "Book" vs "DVD") → verify the list updates.
4. Navigate to the "Circulation Trends" section.
5. Verify a chart shows daily checkout/return counts over the last 30 days.
6. Toggle comparison mode:
   - "Previous period" → overlays the prior 30 days for comparison.
   - "Previous year" → overlays the same period from last year.
7. Verify the chart legend clearly labels each data series.
8. Hover over data points → verify tooltips show exact counts and dates.
```

**Expected:** Trends chart is interactive with clear legends and tooltips.
Comparison modes overlay correctly. Category filter works on popular items.

---

### 3D — Financial reports (admin)

```
Log in as admin (admin@library.test / Admin123!):

1. Navigate to Admin → Financial Reports (or /admin/financial).
2. Verify the financial dashboard loads with:
   - Revenue summary (total fines collected, by type).
   - Outstanding balances (aging buckets: 0-30, 31-60, 61-90, 90+ days).
   - Payment method breakdown (cash, card, online, etc.).
3. Select a custom date range (e.g., last 90 days) → verify all metrics update.
4. Drill into "Fine Trends" → verify a trend chart shows fine collection over time.
5. View "Waived Fines" → verify a list of waived fines with staff name and reason.
6. Export the revenue summary as Excel:
   - Click the Export button and select "Excel" format.
   - Verify the file downloads with correct data and formatting.
7. Export as PDF → verify a formatted financial report generates.
```

**What to watch for:**
- Financial reports are restricted to admin/super_admin — staff should get a 403
  or not see the menu link at all.
- Monetary values display consistently (2 decimal places, currency symbol).
- Aging buckets sum to the total outstanding balance.

---

### 3E — Staff analytics dashboard

```
As staff, navigate to /staff/analytics:

1. Verify the analytics page loads with multiple tabs:
   - Circulation, Popular Items, Fines, Patrons, Collection.
2. On the Circulation tab:
   - Verify line charts show checkout and return trends.
   - Change the date range → verify charts update.
3. On the Patrons tab:
   - Verify new-registration trends display.
   - Verify active-patron counts are shown.
4. On the Fines tab:
   - Verify fine collection trends display.
   - Verify breakdown by fine type (overdue, lost, damaged).
5. On the Collection tab:
   - Verify inventory statistics (total items, by status, by type).
   - Verify "drifting items" count (items not checked out in 90-180 days).
```

**Expected:** Each tab loads its data independently (lazy-loaded). Charts are
accessible (labels, alt text). Date range changes propagate across all visible
charts on the active tab.

---

### 3F — Board / annual reports (admin)

```
As admin:

1. Navigate to Admin → Annual Reports (or /admin/annual-reports).
2. Generate an annual report for the most recent completed year.
3. Verify the report aggregates:
   - Total circulation (checkouts, renewals, holds fulfilled).
   - Collection size and growth.
   - Patron registrations and active counts.
   - Program attendance (events, reading programs).
   - Financial summary (revenue, expenses, fines).
4. Validate the report (click "Validate" if available).
5. Export as PDF and Excel → verify both formats contain the full data set.
6. Navigate to Board Reports → verify board-specific dashboards with:
   - Key metrics summary for board presentations.
   - Financial health indicators.
   - Year-over-year comparison.
```

**Expected:** Annual report pulls from all system modules. Validation flags
incomplete data. Board reports are presentation-ready (designed for non-technical
audience).

---

### 3G — Report access control

```
Test report access by role:

1. Log in as patron (patron.reader@library.test / Patron123!):
   - Navigate to /staff/reports → expect redirect to login or 403.
   - Navigate to /admin/financial → expect redirect or 403.
   - Verify no "Reports" or "Analytics" links appear in patron navigation.

2. Log in as staff (staff@library.test / Staff123!):
   - Navigate to /staff/reports → expect access granted.
   - Navigate to /staff/analytics → expect access granted.
   - Navigate to /admin/financial → expect redirect or 403.
   - Navigate to /admin/annual-reports → expect redirect or 403.

3. Log in as admin (admin@library.test / Admin123!):
   - Navigate to /admin/financial → expect access granted.
   - Navigate to /admin/annual-reports → expect access granted.
   - Navigate to /staff/reports → expect access granted (admins see everything).
```

**Expected:** Role hierarchy enforced — patrons see nothing, staff sees staff
reports, admins see everything. No report data leaks through API either (test
direct API calls if suspicious).

---

## Usage tips

- **Run these in order** — workflow 1 creates accounts that workflow 2 uses for checkouts,
  and workflow 2 generates the circulation data that workflow 3 reports on.
- **Seed data first** — run `python backend/scripts/seed_test_accounts.py` and
  `python backend/scripts/seed_active_checkouts.py` to populate realistic data.
- **Screenshot failures** — Playwright E2E tests in `frontend/e2e/` already cover
  many of these flows programmatically. These prompts are for exploratory, manual-style
  QA where Opus probes beyond scripted happy paths.
- **API fallback** — if the frontend is unavailable, every workflow above can be
  replicated via direct API calls to `http://localhost:8000/docs` (Swagger UI).
