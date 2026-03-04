# Playwright E2E Test Coverage Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Achieve comprehensive E2E test coverage by fixing broken test patterns, adding auth infrastructure, and writing tests for all 155+ routes organized by domain.

**Architecture:** Fix existing broken tests first (|| true anti-pattern, no auth), then add shared infrastructure (auth fixtures, console/network monitors), then write new domain-specific test files with real interactive element testing. Tests run against the live dev server at the configured BASE_URL.

**Tech Stack:** Playwright, TypeScript, axe-core, React Router v6 app

---

## Batch 1: Fix Infrastructure & Broken Patterns (Tasks 1-4)

### Task 1: Create Auth Fixture with globalSetup

**Files:**
- Create: `e2e/fixtures/auth.ts`
- Create: `e2e/global-setup.ts`
- Modify: `playwright.config.ts`

**Context:**
- No test file currently has working auth. The app uses JWT tokens via POST /api/v1/auth/login.
- Access token is returned in response body; refresh token is set as httpOnly cookie.
- Test accounts: `admin@library.test` / `Admin123!` (ADMIN), `staff.main@library.test` / `Admin123!` (STAFF), `patron.good-standing@library.test` / `Admin123!` (PATRON).
- The frontend stores auth in localStorage.

**Step 1: Write the global setup that authenticates test users**

Create `e2e/global-setup.ts`:
- Import chromium, FullConfig from @playwright/test
- Define TEST_USERS object with admin/staff/patron emails and password Admin123!
- For each user: launch browser, create context with baseURL, navigate to /login
- Fill email field (getByLabel /email/i), password field (getByLabel /password/i)
- Click login button (getByRole button with name /log in|sign in/i)
- Wait for URL to not include /login (timeout 15000)
- Save context.storageState to `e2e/.auth/{role}.json`
- Close browser
- Export as default function

**Step 2: Create the auth fixture**

Create `e2e/fixtures/auth.ts`:
- Export storage state paths: adminAuth, staffAuth, patronAuth
- Point to `e2e/.auth/{role}.json` files
- Re-export test and expect from @playwright/test

**Step 3: Update playwright.config.ts**

Add to config:
- `globalSetup: './e2e/global-setup.ts'`
- New projects: chromium-admin, chromium-staff, chromium-patron
- Each with storageState pointing to corresponding .auth JSON
- Dependencies on global setup

**Step 4: Create .auth directory and .gitignore entry**

```bash
mkdir -p e2e/.auth
echo 'e2e/.auth/' >> .gitignore
```

**Step 5: Verify global setup works**

Run: `npx playwright test --project=chromium --grep "Home" --reporter=list`
Expected: Auth files created, basic test runs.

**Step 6: Commit**

```bash
git add e2e/global-setup.ts e2e/fixtures/auth.ts playwright.config.ts .gitignore
git commit -m "test: add Playwright auth fixture with globalSetup for admin/staff/patron roles"
```

---

### Task 2: Create Shared Test Utilities (Console & Network Monitors)

**Files:**
- Create: `e2e/fixtures/monitors.ts`
- Create: `e2e/helpers/test-utils.ts`

**Context:**
- No existing test monitors console errors or network 500s.
- Need reusable fixtures that auto-fail on unexpected errors.

**Step 1: Write the monitor fixtures**

Create `e2e/fixtures/monitors.ts`:
- Extend base test with consoleErrors and networkErrors arrays
- consoleErrors: listen to page 'console' event, filter type=error, ignore favicon/ERR_BLOCKED_BY_CLIENT
- Also listen to 'pageerror' for uncaught exceptions
- networkErrors: listen to page 'response' event, capture status >= 500
- Export assertNoErrors() helper that throws if either array has entries
- Accept optional ignoreConsolePatterns regex array

**Step 2: Write test utility helpers**

Create `e2e/helpers/test-utils.ts`:
- navigateAndWait(page, path): goto + assert status < 500 + waitForLoadState
- assertPageResponsive(page): check body visible, wait for loading spinners to disappear
- getInteractiveElements(page): return counts of buttons, links, textboxes, selects, checkboxes
- assertPageStructure(page): verify main content area exists

**Step 3: Verify compilation**

Run: `npx tsc --noEmit e2e/fixtures/monitors.ts e2e/helpers/test-utils.ts` (or just run a test that imports them)

**Step 4: Commit**

```bash
git add e2e/fixtures/monitors.ts e2e/helpers/test-utils.ts
git commit -m "test: add console/network error monitors and shared test utilities"
```

---

### Task 3: Fix || true Anti-Pattern in Journey Test Files

**Files:**
- Modify: `e2e/journey-account.spec.ts` (line 93)
- Modify: `e2e/journey-renewal.spec.ts` (lines 107, 171)
- Modify: `e2e/journey-register.spec.ts` (line 64)
- Modify: `e2e/journey-accessibility-regression.spec.ts` (lines 208, 336, 366)

**Context:**
- Pattern `expect(x || true).toBeTruthy()` always passes. 7 instances across 4 files.
- Replace with real assertions or test.skip for auth-gated tests.

**Step 1: Find all instances**

Run: `grep -rn '|| true' e2e/ --include='*.ts'`

**Step 2: Fix each instance**

For each `expect(condition || true).toBeTruthy()`:
- If requires auth and page redirected to login: replace with `test.skip` or use storageState
- If should always be present: replace with `expect(condition).toBeTruthy()`
- If genuinely optional: use `expect.soft(condition).toBeTruthy()`

**Step 3: Run fixed tests**

Run: `npx playwright test e2e/journey-*.spec.ts --project=chromium --reporter=list`
Expected: Some tests may now FAIL (correct behavior). Mark auth-requiring ones with .skip.

**Step 4: Commit**

```bash
git add e2e/journey-*.spec.ts e2e/journey-accessibility-regression.spec.ts
git commit -m "test: fix || true anti-pattern in 4 journey test files"
```

---

### Task 4: Enhance public-pages.spec.ts with Interactive Tests

**Files:**
- Modify: `e2e/public-pages.spec.ts`

**Context:**
- Currently only checks HTTP status, title, body visible. Zero interactions.
- Add console error listener and at least one interaction per high-traffic page.

**Step 1: Add console error monitoring**

Add beforeEach/afterEach that captures and asserts on console errors.

**Step 2: Add interactive tests for key pages**

For these pages, add interaction tests:
- `/` (Home): Click first CTA button or card link, verify navigation
- `/catalog`: Fill search input, submit, verify results or empty state
- `/events`: Verify event cards or empty state message
- `/contact`: Fill name field, verify form responds
- `/login`: Fill email field, verify form responds
- `/learn`: Click course card if available

**Step 3: Run enhanced tests**

Run: `npx playwright test e2e/public-pages.spec.ts --project=chromium --reporter=list`

**Step 4: Commit**

```bash
git add e2e/public-pages.spec.ts
git commit -m "test: enhance public-pages with interactive tests and console error monitoring"
```

---

## Batch 2: Public & Auth Route Tests (Tasks 5-9)

### Task 5: Auth Flow Tests

**Files:**
- Create: `e2e/auth-flows.spec.ts`

**Context:**
- Login: POST /api/v1/auth/login with {email, password}. Form has email + password fields + submit button.
- Registration: Fields: first name, last name, email, password, confirm password.
- Other routes: /forgot-password, /reset-password, /verify-email, /auth/magic-link

**Test cases:**
1. Successful login with admin@library.test / Admin123! - redirects away from /login
2. Failed login with wrong password - shows error message, stays on /login
3. Login form validation - empty submit shows errors
4. Registration form - all fields present and fillable
5. Registration validation - mismatched passwords show error
6. Forgot password - form accepts email, shows confirmation
7. Reset password page - loads with structure
8. Verify email page - loads
9. Magic link page - loads

**Step 1: Write all test cases using monitors fixture**
**Step 2: Run: `npx playwright test e2e/auth-flows.spec.ts --project=chromium`**
**Step 3: Commit**

```bash
git add e2e/auth-flows.spec.ts
git commit -m "test: add auth flow E2E tests (login, register, forgot-password)"
```

---

### Task 6: Catalog Interaction Tests

**Files:**
- Create: `e2e/catalog-interactions.spec.ts`

**Context:**
- Routes: /catalog, /catalog/search, /catalog/bibframe, /catalog/:id, /search
- Has search input, result cards, filters, pagination, item detail with hold button.

**Test cases:**
1. Search catalog - type query, submit, verify results appear
2. Click result - navigate to detail page
3. Empty search - shows results or empty state
4. Semantic search - loads with search input
5. Site search - loads with results
6. No console errors on any catalog page
7. No 500s during interactions

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add catalog interaction E2E tests`**

---

### Task 7: Events & Programs Tests

**Files:**
- Create: `e2e/events-programs.spec.ts`

**Context:**
- Routes: /events, /events/:seriesSlug, /events/detail/:eventId, /programs, /book-clubs, /book-clubs/:id, /read-to-reduce, /learning-challenge, /reading-logs

**Test cases:**
1. Events listing - loads, shows event cards or empty state
2. Programs page - loads
3. Book clubs - loads
4. Read-to-Reduce - loads
5. Learning challenge - loads
6. All routes load without 500s or console errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add events and programs E2E tests`**

---

### Task 8: Forms & Applications Tests

**Files:**
- Create: `e2e/forms-applications.spec.ts`

**Context:**
- High-value form routes: /card-application, /contact, /donate, /ask-librarian, /share-experience, /suggest-purchase, /interlibrary-loan

**Test cases:**
1. Card application - multi-step form loads, fields fillable
2. Contact form - fields present, can fill name/email
3. Donate page - loads
4. Ask-a-librarian - form or chat loads
5. Share experience - feedback form loads
6. Suggest purchase - form loads (may need auth)

**Step 1: Write tests (fill but DON'T submit forms)**
**Step 2: Run**
**Step 3: Commit: `test: add patron form E2E tests`**

---

### Task 9: Content & Info Pages Tests

**Files:**
- Create: `e2e/content-pages.spec.ts`

**Context:**
- Routes: /youth/*, /guides/*, /faq, /help, /knowledge-base, /announcements, /status, /branches, /wifi, /rooms, /seed-library, /cannabis, /transparency/*, /certificates/*

**Test cases:**
1. Youth hub + sub-pages - all load
2. Each guide - loads with content
3. FAQ - loads, accordion works
4. Room booking - loads with calendar/form
5. Branches - loads with branch info
6. All remaining content pages - load without errors

**Step 1: Write as parameterized test array**
**Step 2: Run**
**Step 3: Commit: `test: add content and info page E2E tests`**

---

## Batch 3: Authenticated Route Tests (Tasks 10-15)

### Task 10: Patron Account Tests

**Files:**
- Create: `e2e/patron-account.spec.ts`

**Context:**
- Use storageState: `e2e/.auth/patron.json`
- Routes: /account, /account/preferences, /account/settings, /notifications, /my-reading-insights, /suggest-purchase, /reading-minutes
- Replaces broken journey-account.spec.ts

**Test cases (all with patron auth):**
1. Account overview - loads with patron info
2. Account tabs - navigate between checkouts/holds/fines/settings
3. Notifications - loads
4. Reading insights - loads
5. Settings - has toggles/preferences

**Step 1: Write with patron storageState**
**Step 2: Run: `npx playwright test e2e/patron-account.spec.ts --project=chromium-patron`**
**Step 3: Commit: `test: add authenticated patron account E2E tests`**

---

### Task 11: Staff Core Workflow Tests

**Files:**
- Create: `e2e/staff-core.spec.ts`

**Context:**
- Use storageState: `e2e/.auth/staff.json`
- Priority routes: /staff/, /staff/circulation, /staff/checkout/streamlined, /staff/holds/shelf, /staff/patrons, /staff/book-drop, /staff/end-of-day, /staff/end-of-shift, /staff/card-applications, /staff/message-board

**Test cases (all with staff auth):**
1. Staff dashboard - loads with widgets
2. Sidebar navigation - links work
3. Circulation - has search input
4. Checkout - has barcode input
5. Hold shelf - loads
6. Book drop - loads
7. End-of-day - loads with checklist
8. Card applications - loads
9. Message board - loads (was 422, test error state)
10. Patron management - has search

**Step 1: Write with staff storageState**
**Step 2: Run: `npx playwright test e2e/staff-core.spec.ts --project=chromium-staff`**
**Step 3: Commit: `test: add staff core workflow E2E tests`**

---

### Task 12: Staff Collections Tests

**Files:**
- Create: `e2e/staff-collections.spec.ts`

**Context:**
- Staff auth. Routes: /staff/cataloging, /staff/inventory, /staff/weeding, /staff/picks, /staff/lost-damaged, /staff/lifecycle, /staff/equipment, /staff/linked-data, /staff/releases, etc.

**Test cases:**
1. Cataloging - loads
2. Inventory - loads
3. Weeding - loads
4. Staff picks - loads
5. All collection routes - load without errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add staff collections E2E tests`**

---

### Task 13: Staff Advanced Features Tests

**Files:**
- Create: `e2e/staff-advanced.spec.ts`

**Context:**
- Staff auth. Routes: /staff/analytics, /staff/rfid, /staff/panic-alerts, /staff/medical-emergency, /staff/knowledge-base, /staff/feature-flags, /staff/audit-logs, /staff/workflows, etc.

**Test cases:**
1. Analytics - loads
2. Panic alerts - loads (DON'T click submit buttons)
3. Medical emergency - loads
4. RFID - loads
5. Knowledge base - loads
6. Feature flags - loads
7. All remaining - load without errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add staff advanced features E2E tests`**

---

### Task 14: Admin Core Tests

**Files:**
- Create: `e2e/admin-core.spec.ts`

**Context:**
- Use storageState: `e2e/.auth/admin.json`
- Routes: /admin/, /admin/settings, /admin/features, /admin/users, /admin/staff, /admin/security, /admin/system-health, /admin/api-status, /admin/monitoring

**Test cases (all with admin auth):**
1. Admin dashboard - loads
2. Settings hub - loads
3. Feature flags - loads with toggles
4. User management - loads with table
5. System health - loads
6. API status - loads
7. All core admin routes - load without errors

**Step 1: Write with admin storageState**
**Step 2: Run: `npx playwright test e2e/admin-core.spec.ts --project=chromium-admin`**
**Step 3: Commit: `test: add admin core E2E tests`**

---

### Task 15: Admin Content & Reporting Tests

**Files:**
- Create: `e2e/admin-content.spec.ts`

**Context:**
- Admin auth. Routes: /admin/courses, /admin/learning-paths, /admin/events, /admin/reading-programs, /admin/analytics, /admin/financial, /admin/about, /admin/databases, etc.

**Test cases:**
1. Course management - loads
2. Learning paths - loads
3. Event management - loads
4. Analytics - loads
5. All content/reporting routes - load without errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add admin content and reporting E2E tests`**

---

## Batch 4: Feature Section Tests (Tasks 16-20)

### Task 16: Learning Platform Tests (patron view)

**Files:**
- Create: `e2e/learn-platform.spec.ts`

**Context:**
- Feature-gated: learning_platform_enabled
- Routes: /learn/, /learn/catalog, /learn/course/:id, /learn/course/:id/lesson/:lessonId, /learn/achievements, /learn/labs/*
- Demo data seeded: 22 courses, 38 modules, 65 lessons

**Test cases:**
1. Learning hub - loads
2. Course catalog - shows courses
3. Course detail - shows modules/lessons
4. Labs hub + each lab - loads
5. Learning paths - loads

**Step 1: Write tests (use patron auth for enrollment-gated)**
**Step 2: Run**
**Step 3: Commit: `test: add learning platform E2E tests`**

---

### Task 17: Board Routes Tests

**Files:**
- Create: `e2e/board-routes.spec.ts`

**Context:**
- Feature-gated: board_features_enabled
- Routes: /board/*, /board/meetings, /board/public-comments, /board/documents

**Test cases:**
1. Board hub - loads
2. Meetings - loads
3. Public comments - loads
4. All board routes - load without errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add board management E2E tests`**

---

### Task 18: Indie Author Platform Tests

**Files:**
- Create: `e2e/indie-platform.spec.ts`

**Context:**
- Feature-gated: indie_platform_enabled
- Routes: /indie/*, catalog + author dashboard

**Test cases:**
1. Indie catalog - loads
2. Discover - loads
3. Book/author detail - loads if data exists
4. Author dashboard - loads (auth)

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add indie platform E2E tests`**

---

### Task 19: Genealogy & Legal Tests

**Files:**
- Create: `e2e/genealogy-legal.spec.ts`

**Context:**
- Genealogy: /genealogy/*, Legal: /legal/*, /banned-books, /ban-tracker, /advocacy

**Test cases:**
1. All genealogy routes - load
2. All legal routes - load
3. Legal calculators - has interactive elements
4. No errors

**Step 1: Write tests**
**Step 2: Run**
**Step 3: Commit: `test: add genealogy and legal E2E tests`**

---

### Task 20: Emergency & Teacher Tests

**Files:**
- Create: `e2e/emergency-teacher.spec.ts`

**Context:**
- Emergency ops: 12 routes under /emergency-operations/* (auth required)
- Teacher: 6 routes under /teacher/* (auth required)

**Test cases:**
1. All emergency pages - load with staff auth
2. All teacher pages - load with staff auth
3. No 500s

**Step 1: Write with staff auth**
**Step 2: Run**
**Step 3: Commit: `test: add emergency and teacher route E2E tests`**

---

## Batch 5: Error Handling & CI (Tasks 21-22)

### Task 21: Error Handling & Resilience Tests

**Files:**
- Create: `e2e/error-handling.spec.ts`

**Context:**
- No existing error state testing. Need: 404, API 500 handling, slow API, auth expiry.

**Test cases:**
1. 404 page - navigate to /nonexistent-route, verify 404 renders
2. API 500 graceful handling - route.fulfill with 500, verify error message shown
3. Slow API - route with delay, verify loading state
4. Auth expiry - intercept auth/refresh with 401, verify login redirect
5. Console error baseline - 10 high-traffic pages with zero unexpected errors

**Step 1: Write using Playwright route interception**
**Step 2: Run**
**Step 3: Commit: `test: add error handling E2E tests`**

---

### Task 22: CI Configuration

**Files:**
- Create: `e2e/ci.config.ts`
- Modify: `package.json` (add test:e2e:ci script)

**Context:**
- Need headless CI config with GitHub Actions reporter, auth projects, optimized timeouts.

**Step 1: Create CI config**

- Same test dir, fullyParallel, forbidOnly
- retries: 2, workers: 2
- reporters: html, junit, github
- globalSetup for auth
- Projects: chromium (public), chromium-admin, chromium-staff, chromium-patron
- Timeout: 90s, expect timeout: 10s

**Step 2: Add script to package.json**

Add: `"test:e2e:ci": "playwright test --config=e2e/ci.config.ts"`

**Step 3: Commit**

```bash
git add e2e/ci.config.ts package.json
git commit -m "test: add CI Playwright config"
```

---

## Summary

| Batch | Tasks | New Files | Purpose |
|-------|-------|-----------|---------|
| 1: Infrastructure | 1-4 | 4 new, 2 modified | Auth fixtures, monitors, fix broken tests |
| 2: Public Routes | 5-9 | 5 new | Auth flows, catalog, events, forms, content |
| 3: Auth Routes | 10-15 | 6 new | Patron, staff, admin authenticated pages |
| 4: Features | 16-20 | 5 new | Learn, board, indie, genealogy, emergency |
| 5: Error & CI | 21-22 | 2 new, 1 modified | Error handling, CI config |

**Total: 22 tasks, ~22 new files, ~3 modified files**

**Expected coverage after completion:**
- Routes with at least load test: 155+ (95%+)
- Routes with interactive tests: ~50 (30%)
- Auth-gated routes tested: ~100 (vs 0 currently)
- Console/network error monitoring: all new tests
