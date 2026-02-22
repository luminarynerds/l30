# Fast-Track: All 9 Highest-ROI Backlog Items - Implementation Plans

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to execute these plans task-by-task with rapid iteration.

**Goal:** Complete all 9 highest-ROI site gap items in parallel waves using subagent-driven development.

**Scope:** Items #2-10 from site gap analysis (Item #1 already complete)

---

## Item #2: Family-Linked Account MVP

**Goal:** Enable household account linking with parent/guardian switcher and unified family views.

**Architecture:**
- Backend: Add `parent_id` and `household_id` fields to users table
- Frontend: Create family account switcher in account page
- API: New endpoints for household management (GET/POST /households)

**Key Features:**
1. Link child account to parent via email/code
2. Parent switcher dropdown showing linked accounts
3. Unified holds/checkouts/fines view for family
4. Shared reading lists for family

**Acceptance Criteria:**
- Parent can view all linked child accounts
- Can switch between accounts without re-login
- Child can request link to parent
- Parent approves/rejects links
- Fines aggregate for family view

**Estimated Effort:** 8-10 hours

---

## Item #3: Patron Home Delivery Request Flow

**Goal:** Self-service home delivery request and management for mobility-limited patrons.

**Architecture:**
- Backend: Add delivery request model and workflow
- Frontend: Delivery request form on account page and item detail
- Integration: Staff dashboard to manage requests

**Key Features:**
1. One-click delivery request from item detail page
2. Delivery frequency options (weekly/biweekly/monthly)
3. Request status tracking in account
4. Staff approval workflow
5. Delivery history and preferences

**Acceptance Criteria:**
- Patrons can request delivery on any item
- Request shows status (pending/approved/delivering/completed)
- Staff can see delivery queue
- Can specify delivery windows
- Integration with holds queue

**Estimated Effort:** 6-8 hours

---

## Item #4: Renewal Success Confirmations

**Goal:** Provide explicit confirmation feedback when patrons renew items.

**Architecture:**
- Frontend: Modal/toast confirmation showing new due date
- Backend: Return renewal success with new due date in response
- API: Enhance renewal endpoint to include confirmation data

**Key Features:**
1. Modal shows: Item title, new due date, renewal count remaining
2. Option to renew more items from modal
3. Toast notification with undo option (if applicable)
4. Clear language: "Renewed until March 15"
5. Visual confirmation (checkmark, success color)

**Acceptance Criteria:**
- Renewal shows new due date immediately
- Success message displays for 3-5 seconds
- Can chain multiple renewals without closing modal
- Clear indication of renewal count remaining
- Works on mobile and desktop

**Estimated Effort:** 2-3 hours

---

## Item #5: Hold-on-Checkin Interrupt Modal

**Goal:** Prevent accidental holds during staff check-in with confirmation modal.

**Architecture:**
- Frontend: Modal that interrupts check-in if patron has holds
- Backend: Check for holds before confirming check-in
- UI: Acknowledge modal required before proceeding

**Key Features:**
1. Check-in pauses if patron has ready holds
2. Modal shows: # holds ready, option to pickup, option to dismiss
3. Staff must explicitly acknowledge to proceed
4. Prevents accidental checkout without clearing holds
5. Statistics tracking for prevented issues

**Acceptance Criteria:**
- Modal appears when holds exist
- Cannot bypass modal (must acknowledge)
- Shows holds count and patron name
- Option to view hold details
- Integrates with existing check-in workflow

**Estimated Effort:** 3-4 hours

---

## Item #6: Account IA Compression - Primary Tabs + Overflow

**Goal:** Simplify account navigation with progressive disclosure.

**Architecture:**
- Frontend: Refactor account tabs into primary + "More" overflow
- No backend changes (UI-only)
- Responsive: Stack on mobile, horizontal on desktop

**Key Features:**
1. Primary tabs: Overview, Checkouts, Holds, Settings
2. "More" dropdown: History, Favorites, Lists, Notifications, Security, Accessibility
3. Mobile: Tabs become dropdown selector
4. Sticky tabs on scroll
5. Active tab indication

**Acceptance Criteria:**
- 4 primary tabs visible
- "More" tab contains advanced features
- All existing functionality preserved
- Mobile responsive (dropdown at 768px)
- Keyboard accessible
- Maintains current tab state on navigation

**Estimated Effort:** 3-4 hours

---

## Item #7: Role-Based Staff/Admin Navigation Pruning

**Goal:** Show only relevant nav items based on user role.

**Architecture:**
- Backend: Add role-aware navigation endpoint
- Frontend: Filter nav items by role
- Config: Define nav items per role (STAFF, ADMIN, SUPER_ADMIN)

**Key Features:**
1. Navigation filtered by user role
2. Admin-only settings section
3. Staff gets simplified nav (no admin pages)
4. Super-admin sees all pages
5. Conditional menu items in sidebar

**Acceptance Criteria:**
- Staff role sees only staff pages
- Admin role sees admin + staff pages
- Super-admin sees everything
- Navigation updates on role change
- Prevents access via direct URL (backend enforces)
- Settings pages organized per role

**Estimated Effort:** 4-5 hours

---

## Item #8: Unified Item-Issue Operations Page

**Goal:** Consolidate lost/damaged/claims workflows into one operational surface.

**Architecture:**
- Frontend: Create unified ItemIssuesPage component
- Backend: New endpoint aggregating all item issues
- UI: Unified queue view with filtering

**Key Features:**
1. Single page for lost, damaged, and claims-returned items
2. Unified status view: reported, claimed, resolved
3. Filtering: by type (lost/damaged/claims), status, date range
4. Workflow actions: approve claim, mark resolved, contact patron
5. Bulk operations: batch status updates
6. Lifecycle tracking: incident → resolution

**Acceptance Criteria:**
- All item issues visible in one place
- Can filter and search
- Bulk status updates work
- Contact patron links to messaging
- Resolved items archived/removed from view
- Performance: <1s load for 1000+ items

**Estimated Effort:** 5-6 hours

---

## Item #9: Journey Instrumentation Dashboard

**Goal:** Build analytics dashboard for top 5 patron journeys.

**Architecture:**
- Backend: Analytics aggregation endpoints (using existing event data from Item #1)
- Frontend: Dashboard with journey funnel charts
- Real-time: WebSocket for live updates
- Data: 24-hour drop-off detection, completion rates

**Key Features:**
1. Funnel chart per journey (Search→Hold, Register, Renewal, Account, Staff Check-in)
2. Real-time metrics: completion rate, time-to-completion
3. Segmentation: by device, user type, accessibility-setting users
4. Drop-off points: where users abandon journey
5. 24-hour alerts: regession detection
6. Historical trends: 7/28-day comparisons

**Acceptance Criteria:**
- 5 journey funnels render without errors
- Real-time data updates every 30s
- Completion rates match analytics spec
- Drop-off points identified correctly
- Accessibility: keyboard navigable, color-safe
- Performance: <2s initial load

**Estimated Effort:** 8-10 hours

---

## Item #10: CI Journey Smoke Tests + Accessibility Regression Checks

**Goal:** Add automated regression detection for journey completeness.

**Architecture:**
- Frontend: E2E test suite (Playwright/Cypress)
- CI: GitHub Actions workflow
- Coverage: Top 5 patron journeys + accessibility flows
- Gates: Block merge on failures

**Key Features:**
1. Desktop + mobile viewport tests
2. Happy path tests for all 5 journeys
3. Accessibility dynamic tests (ARIA live regions, focus management)
4. Performance budget checks
5. Visual regression detection
6. Merge gate: tests must pass before merge
7. Slack notifications on failure

**Acceptance Criteria:**
- 5 journey smoke tests (all pass)
- Mobile tests (375px, 390px, 768px)
- Accessibility dynamic tests for chat, modals, forms
- CI runs on every PR
- Fails on: broken journey, accessibility regression, perf degradation
- Tests run in <5 minutes

**Estimated Effort:** 6-8 hours

---

## Execution Strategy

### Wave 1 (Parallel): Items #4, #5, #6
- **Rationale:** Smallest scope, UI-focused, can execute simultaneously
- **Duration:** ~2-3 hours
- **Dependencies:** None (all independent)

### Wave 2 (Parallel): Items #3, #7, #8
- **Rationale:** Medium scope, mostly backend/config, can execute simultaneously
- **Duration:** ~4-6 hours
- **Dependencies:** None (all independent)

### Wave 3 (Parallel): Items #2, #9
- **Rationale:** Larger scope, can execute simultaneously
- **Duration:** ~8-10 hours
- **Dependencies:** Item #2 needs backend schema + API; Item #9 uses event data from Item #1 (already exists)

### Wave 4 (Sequential): Item #10
- **Rationale:** Tests all others; must run after other features are complete
- **Duration:** ~6-8 hours
- **Dependencies:** Items #2-9 (needs all features to test)

---

## Total Estimated Effort

- **Wave 1:** 8-11 hours (3 items in parallel = ~2-3 hours wall clock)
- **Wave 2:** 15-19 hours (3 items in parallel = ~4-6 hours wall clock)
- **Wave 3:** 16-20 hours (2 items in parallel = ~8-10 hours wall clock)
- **Wave 4:** 6-8 hours (sequential)

**Total:** ~45-63 hours development (18-27 hours wall clock with parallelization)

**Recommended Timeline:**
- Start all waves immediately (subagents work in parallel)
- Wave 1: Complete within 3 hours
- Wave 2: Complete within 6 hours (starts after Wave 1 verification)
- Wave 3: Complete within 10 hours (starts after Wave 2 verification)
- Wave 4: Complete within 8 hours (after all features ready)

**Parallel Execution:** All waves can start simultaneously; dependencies handled by review gates

---

## Quality Gates

✅ **Per Task:**
1. Spec compliance review (implementation matches requirements)
2. Code quality review (follows conventions, tested, performant)

✅ **Per Wave:**
1. Integration test (features work together)
2. Mobile responsive check
3. Accessibility audit (if user-facing)

✅ **Final:**
1. End-to-end functionality test
2. Performance baseline check
3. Accessibility comprehensive audit
4. Ready for production deployment

---

## Success Criteria (All 9 Items Combined)

- ✅ All 9 items implemented per spec
- ✅ 0 spec compliance issues
- ✅ 0 critical code quality issues
- ✅ Mobile responsive (tested 375px, 390px, 768px)
- ✅ WCAG AA accessibility compliant
- ✅ Zero performance regressions
- ✅ All tests passing
- ✅ Production deployable

