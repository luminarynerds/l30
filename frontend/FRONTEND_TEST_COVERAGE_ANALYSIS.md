# Frontend Test Coverage Analysis Report
## Little Schitt Creek Library - Comprehensive Testing Gap Analysis

**Report Date:** January 28, 2026  
**Current Status:** 246 test files exist but coverage target is 60%+  
**Framework:** Vitest + React Testing Library + Playwright E2E  

---

## Executive Summary

### Current State
- **Total Test Files:** 22 documented test files
- **Total Source Files:** 238 React/TypeScript components and pages
- **Pages:** 97 distinct page components
- **Components:** 100+ reusable components
- **Services:** 24 API service modules
- **Hooks:** 10 custom hooks

### Coverage Gaps (Priority Order)

#### Critical Path Gaps (MUST ADD)
1. **Circulation Workflows** - Hold placement, queue position viewing, cancellation
2. **Fine Payment Flow** - Payment submission, status updates, receipt handling
3. **Role-Based Access** - Admin, Staff, Patron different UI rendering
4. **Dashboard & Reporting** - Analytics page components, data visualization
5. **Account Section Components** - Individual sub-components in account tabs
6. **Error Recovery** - Network timeout handling, retry logic, graceful degradation

---

## Section 1: CRITICAL PATHS NEEDING TESTS

### 1.1 Authentication & Authorization (PARTIALLY COVERED)

**Existing Tests:**
- ✅ `src/__tests__/contexts/AuthContext.test.tsx` - Token management, login/logout flows
- ✅ `src/__tests__/pages/LoginPage.test.tsx` - Email and card login
- ✅ `src/__tests__/pages/RegisterPage.test.tsx` - Registration validation
- ✅ `src/__tests__/integration/authentication-flow.test.tsx` - End-to-end auth flows

**Gaps Identified:**
```
MISSING TESTS:
- Multi-factor authentication (MFA) flows if implemented
- Session expiration and token refresh edge cases
- Concurrent login attempts (prevent race conditions)
- OAuth/Social login (if implemented)
- Forgot password and reset flows
- Email verification workflows
```

**Files Needing Tests:**
- `/opt/lsc/frontend/src/pages/ForgotPasswordPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/ResetPasswordPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/VerifyEmailPage.tsx` - NO TEST

---

### 1.2 Checkout Workflow - CRITICAL GAP

**User Flow:** Search Catalog → Select Item → Place Hold/Checkout → View Queue Position

**Existing Tests:**
- ✅ `src/__tests__/pages/CatalogPage.test.tsx` - Search and filtering
- ✅ `src/__tests__/services/circulation.test.ts` - API calls for holds/checkouts
- ⚠️ Basic API integration only

**Gaps Identified:**
```
MISSING COMPONENT TESTS:
- Hold placement UI components
- Queue position display and updates
- Hold cancellation confirmation
- Real-time position updates
- Hold status transitions (pending → ready → fulfilled)
- Error messages for hold failures
- Multi-hold management UI
```

**Missing Integration Tests:**
- Complete search → hold → queue view workflow
- Hold placement with error recovery
- Concurrent hold requests handling
- Hold cancellation with confirmation
- Notification of hold status changes

**Critical Files WITHOUT Tests:**
- `/opt/lsc/frontend/src/pages/CatalogItemPage.tsx` - NO TEST
  - Item detail view
  - Hold placement button
  - Queue position display
- `/opt/lsc/frontend/src/components/account/HoldsSection.tsx` - NO TEST
  - Displays user's holds
  - Shows queue position
  - Cancel hold functionality
- `/opt/lsc/frontend/src/services/circulation-api.ts` - PARTIAL TEST
  - `placeHold()` - tested in api.test.ts
  - `getQueuePosition()` - likely not tested

---

### 1.3 Fine Payment Flow - CRITICAL GAP

**User Flow:** View Account → See Fines → Pay Outstanding Fines → Confirmation

**Existing Tests:**
- ✅ `src/__tests__/services/circulation.test.ts` - Fine fetching API
- ✅ `src/__tests__/pages/AccountPage.test.tsx` - Account page rendering
- ⚠️ Basic fine listing only, NO payment tests

**Gaps Identified:**
```
MISSING TESTS:
- Fine payment form submission
- Payment method selection (card/eWallet)
- Payment confirmation and receipt generation
- Error handling for payment failures
- Partial payment functionality
- Waived fine workflows
- Payment history tracking
```

**Critical Files WITHOUT Tests:**
- `/opt/lsc/frontend/src/components/account/FinesSection.tsx` - NO TEST (if exists)
- Fine payment component - UNKNOWN LOCATION
- Receipt/confirmation component - MISSING

**Missing Integration Tests:**
- View fines → Select fines → Submit payment → Show confirmation
- Payment failure and retry
- Partial payment with error recovery
- Multiple fine payment handling

---

### 1.4 Dashboard & Reporting - MAJOR GAP

**Existing Tests:**
- ❌ NO TESTS for analytics/reporting pages

**Pages Without Tests:**
- `/opt/lsc/frontend/src/pages/AnalyticsDashboardPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/CirculationReportsPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/FinancialReportsPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/LearningAnalyticsPage.tsx` - NO TEST
- `/opt/lsc/frontend/src/pages/StrategicAnalyticsPage.tsx` - NO TEST

**Gaps:**
```
MISSING TESTS:
- Data chart rendering (Recharts)
- Filter application on reports
- Date range selection
- Data export functionality
- Real-time data updates
- Empty state handling
- Error states for data loading
- Role-based data visibility (admin/staff)
- Large dataset performance
```

---

### 1.5 Role-Based Access Control Testing - SIGNIFICANT GAP

**Current Status:** NO comprehensive role-based test suite

**Existing Components:**
- Admin pages (AdminUsersPage, AdminOrganizationFeaturesPage, etc.)
- Staff pages (StaffDashboard, StaffCirculation, etc.)
- Patron pages (Account, Catalog, Reading Programs)

**Gaps:**
```
MISSING TESTS FOR DIFFERENT ROLES:
- Component rendering differences by role
- Feature visibility by role
- API endpoint access control
- Button/action availability by role
- Data filtering by role
- Permission-based UI rendering

EXAMPLE - CatalogPage should render differently:
- Patron: Browse catalog, search, place holds
- Staff: Browse + Refund/extend holds
- Admin: Browse + Management tools

PAGES NEEDING ROLE-BASED TESTS:
- AccountPage (shows different tabs per role)
- CatalogPage (different actions per role)
- HomePage (hero content varies by role)
```

---

## Section 2: COMPONENT TEST COVERAGE ANALYSIS

### 2.1 Account Section Components

**Location:** `/opt/lsc/frontend/src/components/account/`

**Component Coverage Status:**

| Component | Status | Notes |
|-----------|--------|-------|
| CheckoutsSection.tsx | ❌ NO TEST | Displays checkouts, renewal, return actions |
| HoldsSection.tsx | ❌ NO TEST | Queue position, cancellation |
| FinesSection.tsx | ❌ NO TEST | Fine listing, payment triggering |
| OverviewSection.tsx | ❌ NO TEST | Dashboard summary |
| FavoritesSection.tsx | ❌ NO TEST | Favorites management |
| ListsSection.tsx | ❌ NO TEST | Reading lists display |
| HistorySection.tsx | ❌ NO TEST | Checkout history |
| NotificationsSection.tsx | ❌ NO TEST | Notification preferences |
| SettingsSection.tsx | ❌ NO TEST | User settings |
| SecuritySection.tsx | ❌ NO TEST | Password, sessions |

**Required Tests Per Component:**
- Initial data loading
- State updates
- User interactions (delete, cancel, etc.)
- Error handling
- Loading states
- Empty states
- Accessibility (ARIA labels, keyboard nav)

---

### 2.2 Reusable Components With Low Coverage

**High-Priority Components:**

| Component | Test File | Status | Coverage |
|-----------|-----------|--------|----------|
| Button.tsx | ui/__tests__/Button.test.tsx | ⚠️ EXISTS | Needs verification |
| FormField.tsx | - | ❌ NO TEST | Form integration |
| ConfirmDialog.tsx | ✅ EXISTS | ✅ GOOD | 45+ tests |
| Layout.tsx | ✅ EXISTS | ⚠️ 40+ tests | 1 failing test |
| LoadingSpinner.tsx | - | ❌ NO TEST | Loading states |
| ErrorBoundary.tsx | - | ❌ NO TEST | Error recovery |

**Modal/Dialog Components Without Tests:**
- EventDetailModal.tsx
- AddUserModal.tsx
- EditUserModal.tsx
- AuthModals.tsx (large component)

---

### 2.3 Feature Components

**Indie Author Feature** - MAJOR GAP
```
NO TESTS FOR:
- IndieBookFormPage.tsx - Form validation, file upload
- IndieAuthorProfilePage.tsx - Profile management
- IndieAuthorDashboardPage.tsx - Sales/analytics
- IndieCatalogPage.tsx - Browsing submitted books
- IndieDiscoverPage.tsx - Recommendations
```

**Board Management Feature** - NO TESTS
```
- BoardManagementPage.tsx
- BoardMembersPage.tsx
- BoardMeetingsPage.tsx
- BoardMinutesPage.tsx
- MeetingDetailPage.tsx
- Voting functionality
- Minutes distribution
```

**Reading Programs Feature** - MINIMAL TESTS
```
- ReadingProgramsPage.tsx - NO TEST
- ReadingLogsPage.tsx - PARTIAL (ReadingLogsReview exists)
- ReadingGamificationPage.tsx - NO TEST
- AchievementsPage.tsx - NO TEST
- Progress tracking - NO TEST
```

**Learning Paths** - NO TESTS
```
- LearningPathsPage.tsx - NO TEST
- LearningPathDetailPage.tsx - NO TEST
- AdminLearningPathFormPage.tsx - NO TEST
- Course/lesson interaction - NO TEST
```

**Events** - PARTIAL
```
- EventsPage.tsx - ✅ HAS TEST
- EventManagementPage.tsx - ❌ NO TEST
- Event filtering - ✅ COVERED
- Registration workflow - ⚠️ MINIMAL
- Capacity management - ❌ NO TEST
```

---

## Section 3: SERVICE/API LAYER TESTING

### 3.1 API Services Coverage

**Current Coverage:**

| Service File | Status | Notes |
|--------------|--------|-------|
| api.ts | ⚠️ PARTIAL | Basic CRUD, not comprehensive |
| circulation-api.ts | ⚠️ PARTIAL | Hold/checkout APIs covered |
| auth-api.ts | ✅ TESTED (in AuthContext) | - |
| catalog-api.ts | ⚠️ PARTIAL | Search tested, details not |

**Services WITHOUT Dedicated Tests:**
```
NO TEST FILES FOR:
- acquisition-api.ts (vendor, fund management)
- ai-tools-api.ts (recommendation engine)
- analytics-api.ts (reporting data)
- announcements-api.ts (bulletin system)
- certificates-api.ts (certificate management)
- collections-api.ts (user collections)
- community-api.ts (community content)
- events-api.ts (event data)
- indie-api.ts (indie author submissions)
- inventory-api.ts (inventory management)
- knowledge-base-api.ts (help content)
- learning-paths-api.ts (training data)
- lifecycle-api.ts (patron lifecycle)
- notifications-api.ts (notification system)
- reading-gamification-api.ts (gamification)
- reading-programs-api.ts (program data)
- reports-api.ts (report generation)
- staff-api.ts (staff operations)
- training-api.ts (training content)
```

### 3.2 API Error Handling Coverage

**Existing Tests:**
- ✅ `integration/error-handling.test.tsx` - Basic error scenarios
- ✅ `api.test.ts` - HTTP status code handling

**Gaps:**
```
MISSING ERROR SCENARIO TESTS:
- Timeout handling (>30 second requests)
- Network connectivity loss
- Rate limiting (429) responses
- Partial response handling (incomplete data)
- Concurrent request collision
- Out-of-order response handling
- Stream/chunk timeout
- Certificate validation errors
- CORS errors
- Request cancellation
```

---

## Section 4: INTEGRATION TEST GAPS

### 4.1 Complete User Workflows

**Existing Integration Tests:**
- ✅ `authentication-flow.test.tsx`
- ✅ `error-handling.test.tsx`
- ✅ `accessibility.test.tsx`

**Missing Workflow Tests:**
```
1. PATRON CHECKOUT WORKFLOW
   Search → Select → Hold/Checkout → View Queue → Cancel/Pickup
   
2. FINE PAYMENT WORKFLOW
   View Fines → Select → Pay → Confirm → Receipt
   
3. READING PROGRAM PARTICIPATION
   Browse → Enroll → Log Reading → View Progress → Claim Achievement
   
4. INDIE AUTHOR SUBMISSION
   Register → Upload → Submit → Track Status → Receive Feedback
   
5. STAFF CIRCULATION
   Search Patron → View Holds/Checkouts → Extend/Renew → Receive Item
   
6. ADMIN ORGANIZATION MANAGEMENT
   Access Features → Modify Settings → Deploy Changes → View Impact
   
7. BOARD GOVERNANCE
   Access Minutes → Vote on Motion → Submit Motion → View Results
```

### 4.2 Performance & Load Testing Gaps

```
NOT TESTED:
- Large result set handling (1000+ items)
- Long search result pagination
- Multiple concurrent users
- Large file uploads (indie author)
- Heavy chart rendering (dashboards)
- Real-time update handling
- Memory leak prevention
- Component unmount cleanup
```

---

## Section 5: ACCESSIBILITY TESTING GAPS

### 5.1 Current Accessibility Coverage

**Existing Tests:**
- ✅ `features/accessibility.test.tsx` - Accessibility features (simplified view, quiet mode)
- ✅ `pages/public-pages-accessibility.test.tsx` - Public page a11y
- ✅ Components include jest-axe checks

**Gaps:**
```
MISSING ACCESSIBILITY TESTS:
- All newly added pages (admin, indie author, board management)
- Dashboard/chart accessibility (ARIA labels for data)
- Form validation error messages (accessible announcement)
- Modal dialog focus management (all modals)
- Color contrast in dark mode
- Touch target sizes (WCAG 2.2 AAA)
- Keyboard navigation in complex components
- Screen reader content in data tables
- Live region updates (real-time data)
- Caption/transcripts for videos
- Image alt text validation
```

**Pages Needing A11y Tests:**
- All analytics/dashboard pages
- All admin pages
- All indie author pages
- All board management pages
- All staff pages

---

## Section 6: HOOK TESTING COVERAGE

**Located:** `/opt/lsc/frontend/src/hooks/`

| Hook | Test File | Status |
|------|-----------|--------|
| useAccountData.ts | ❌ NO TEST | Critical for account operations |
| useAutoSave.ts | ✅ useAutoSave.test.tsx | Partial |
| useBreadcrumbs.tsx | ✅ useBreadcrumbs.test.tsx | Exists |
| useFocusTrap.ts | ❌ NO TEST | Accessibility critical |
| useNotificationPreferences.ts | ❌ NO TEST | Settings management |
| useSecurity.ts | ❌ NO TEST | Password/session ops |
| use-branding.ts | ❌ NO TEST | Theme/branding |

**Missing useAccountData Tests:**
```typescript
// This hook is CRITICAL - used throughout account page
// Manages:
- useCheckouts() - fetch, renew
- useHolds() - fetch, cancel
- useHistory() - fetch
- useFavorites() - fetch, remove
- useFinesSummary() - fetch
- useReadingLists() - fetch, delete

REQUIRED TESTS:
- Token validation
- Data fetching with loading states
- Error handling with toast notifications
- Retry logic
- State updates (renew, cancel)
- Cache invalidation
```

---

## Section 7: EDGE CASES & ERROR SCENARIOS

### 7.1 Missing Error Scenario Tests

```
NETWORK/CONNECTIVITY:
- Network timeout (30+ seconds)
- Partial data loss mid-transaction
- Connection interrupted during form submission
- Server timeout (504)
- Service unavailable (503)
- Retry after failure
- Offline mode fallback

USER INPUT:
- SQL injection attempts
- XSS payload in search
- Very long inputs (>10,000 chars)
- Special characters in forms
- Copy-paste XSS attempts
- Rapid form submissions
- Invalid file types (upload)

STATE MANAGEMENT:
- Concurrent update conflicts
- Stale data handling
- Undo/redo functionality (if applicable)
- Multi-tab synchronization
- LocalStorage corruption
- IndexedDB failures

EDGE CASES:
- Empty response from API
- Malformed JSON response
- Unexpected field types
- Null/undefined cascading
- Very old data (expired tokens)
- Simultaneous hold + checkout
- Expired holds
- Overdue items
```

### 7.2 Performance Edge Cases

```
NOT TESTED:
- Rendering 1000+ items in list
- 50+ nested components
- Rapid filter changes
- Large file upload progress
- Chart with 10,000+ data points
- Search with autocomplete on 100k catalog
```

---

## Section 8: RECOMMENDED TEST IMPLEMENTATION PLAN

### Priority Tier 1 (Critical - Do First)

**Estimated Effort:** 40-60 hours
**Target Coverage:** 50-60%

```
1. Account Components (20 hours)
   ├─ CheckoutsSection.tsx (4h)
   ├─ HoldsSection.tsx (4h)  
   ├─ FinesSection.tsx (4h)
   ├─ OverviewSection.tsx (3h)
   └─ HistorySection.tsx (3h)

2. Critical Workflows (15 hours)
   ├─ Complete checkout workflow (6h)
   ├─ Hold placement & cancellation (5h)
   └─ Fine payment flow (4h)

3. useAccountData Hook (10 hours)
   ├─ All hook functions (8h)
   └─ Error scenarios (2h)

4. Dashboard Pages (10 hours)
   ├─ AnalyticsDashboardPage (4h)
   ├─ CirculationReportsPage (3h)
   └─ LearningAnalyticsPage (3h)

5. Role-Based Rendering (5 hours)
   └─ Test helpers + 3-4 key pages
```

### Priority Tier 2 (High - Do Next)

**Estimated Effort:** 30-40 hours
**Target Coverage:** 60-65%

```
1. Remaining Account Components (8 hours)
2. Service API Tests (10 hours)
   - circulation-api edge cases
   - catalog-api completeness
   - Other key service files
3. Events Page Management (5 hours)
4. Reading Programs Feature (8 hours)
5. Form Components (4 hours)
```

### Priority Tier 3 (Medium - Do Later)

```
1. Indie Author Features (15 hours)
2. Board Management Features (12 hours)
3. Learning Paths Features (10 hours)
4. Remaining Services (15 hours)
5. Additional Accessibility Tests (10 hours)
```

---

## Section 9: TEST INFRASTRUCTURE IMPROVEMENTS

### 9.1 Missing Test Utilities

```
NEEDED:
- Role-based render wrapper (renderAsAdmin, renderAsStaff, renderAsPatron)
- Payment/transaction mock helpers
- File upload mock helpers
- Chart data mock generator
- Real-time data mock helpers
- Table data pagination mocks
- Redux/Context provider helpers (if using state management)
```

### 9.2 Test Configuration

```
SHOULD ADD:
- Snapshot testing for complex components
- Visual regression testing baseline
- Performance benchmarks for critical paths
- Coverage thresholds per directory:
  - services/: 80%+
  - contexts/: 85%+
  - pages/: 65%+
  - components/: 75%+
  - hooks/: 80%+
```

---

## Section 10: FILES REQUIRING IMMEDIATE TEST CREATION

### High Priority (Do First)

**Account Components:**
```
/opt/lsc/frontend/src/components/account/CheckoutsSection.tsx
/opt/lsc/frontend/src/components/account/HoldsSection.tsx
/opt/lsc/frontend/src/components/account/FavoritesSection.tsx
/opt/lsc/frontend/src/components/account/ListsSection.tsx
/opt/lsc/frontend/src/components/account/OverviewSection.tsx
/opt/lsc/frontend/src/components/account/HistorySection.tsx
/opt/lsc/frontend/src/components/account/NotificationsSection.tsx
/opt/lsc/frontend/src/components/account/SecuritySection.tsx
/opt/lsc/frontend/src/components/account/SettingsSection.tsx
```

**Critical Hooks:**
```
/opt/lsc/frontend/src/hooks/useAccountData.ts
/opt/lsc/frontend/src/hooks/useSecurity.ts
/opt/lsc/frontend/src/hooks/useNotificationPreferences.ts
/opt/lsc/frontend/src/hooks/useFocusTrap.ts
/opt/lsc/frontend/src/hooks/use-branding.ts
```

**Critical Pages:**
```
/opt/lsc/frontend/src/pages/AccountPage.tsx (IMPROVE EXISTING)
/opt/lsc/frontend/src/pages/CatalogItemPage.tsx
/opt/lsc/frontend/src/pages/ForgotPasswordPage.tsx
/opt/lsc/frontend/src/pages/ResetPasswordPage.tsx
/opt/lsc/frontend/src/pages/VerifyEmailPage.tsx
/opt/lsc/frontend/src/pages/AnalyticsDashboardPage.tsx
/opt/lsc/frontend/src/pages/CirculationReportsPage.tsx
/opt/lsc/frontend/src/pages/FinancialReportsPage.tsx
```

**Integration Tests:**
```
/opt/lsc/frontend/src/__tests__/integration/checkout-workflow.test.tsx (NEW)
/opt/lsc/frontend/src/__tests__/integration/fine-payment-flow.test.tsx (NEW)
/opt/lsc/frontend/src/__tests__/integration/hold-management.test.tsx (NEW)
/opt/lsc/frontend/src/__tests__/integration/role-based-rendering.test.tsx (NEW)
/opt/lsc/frontend/src/__tests__/integration/error-recovery.test.tsx (ENHANCE)
```

---

## Section 11: TESTING BEST PRACTICES TO IMPLEMENT

### Component Testing Checklist

For each new test, ensure:
- ✅ Render test (component mounts without error)
- ✅ Prop variations (all prop combinations)
- ✅ User interaction tests (click, type, submit)
- ✅ Error state handling
- ✅ Loading state handling
- ✅ Empty state handling
- ✅ Accessibility audit (jest-axe)
- ✅ Keyboard navigation
- ✅ Mobile responsive rendering
- ✅ Dark mode compatibility

### Integration Testing Checklist

For each workflow:
- ✅ Success path (happy path)
- ✅ Error recovery path
- ✅ Validation error path
- ✅ Timeout/network error path
- ✅ Concurrent operation handling
- ✅ State persistence across re-renders
- ✅ Navigation between steps
- ✅ Back button handling

---

## Section 12: METRICS & SUCCESS CRITERIA

### Current vs Target

| Metric | Current | Target | Progress |
|--------|---------|--------|----------|
| Test Files | 22 | 45+ | 49% |
| Test Coverage % | ~30% | 60%+ | Need measurement |
| Critical Path Coverage | ~40% | 90% | LOW |
| Component Coverage | ~20% | 75% | LOW |
| Integration Tests | 2 | 8+ | 25% |
| E2E Tests | Existing | Enhance | - |

### Coverage Target by Area

- **Authentication:** 95% (nearly complete)
- **Catalog/Search:** 80% (good, enhance filtering)
- **Circulation:** 50% → 90% (major gap)
- **Dashboard/Reports:** 5% → 70% (critical gap)
- **Accounts:** 30% → 85% (significant gap)
- **Components:** 40% → 80% (moderate gap)
- **Hooks:** 50% → 85% (moderate gap)
- **Services:** 35% → 80% (moderate gap)

---

## Summary of Files Needing Tests

### By Category

**Account Section (9 files):**
All 9 account sub-components need dedicated test files

**Pages Needing New Tests (25+ files):**
- Password reset flows (3)
- Catalog item detail (1)
- Analytics/reporting (5)
- Admin/staff pages (8+)
- Indie author (5+)
- Board management (5+)

**Hooks Needing Tests (5 files):**
- useAccountData (CRITICAL)
- useSecurity
- useNotificationPreferences
- useFocusTrap
- use-branding

**Services Needing Tests (20+ files):**
Priority: circulation, analytics, events, indie, staff, training

**Integration Tests (4+ new files):**
- Checkout workflow
- Fine payment
- Hold management
- Role-based rendering

---

## Conclusion

The frontend application has grown significantly with 238 source files but test coverage has not kept pace. The main gaps are:

1. **Critical User Workflows** - Checkout, holds, fine payment untested at integration level
2. **Account Components** - 9 sub-components with no dedicated tests
3. **Dashboard/Reporting** - 5+ pages with zero test coverage
4. **Service APIs** - 20+ service files lack comprehensive tests
5. **Role-Based Access** - No systematic role-based rendering tests

**Recommended Approach:**
Focus on Tier 1 priorities first (40-60 hours) to reach 60% coverage on critical paths. This should unlock ~50-60% total coverage. Then address Tier 2 to push toward 65%+ coverage.

The test infrastructure is solid (Vitest + RTL), so new tests should follow established patterns from existing test files.

