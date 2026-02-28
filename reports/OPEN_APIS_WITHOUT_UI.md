# Open APIs Without UI Components

**Date:** 2026-02-28
**Scope:** Backend API routes (`/backend/app/api/v1/`) vs Frontend pages, components, and API clients (`/frontend/src/`)

## Summary

Out of **217 backend API modules**, **29 have no corresponding frontend UI** (pages, components, or API client files). These represent **~335 total endpoints** that are fully functional on the backend but have zero frontend coverage.

---

## APIs Without Frontend UI

### 1. Literacy Program APIs (36 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `literacy_learners` | 8 | Learner registration, profiles, progress tracking |
| `literacy_matching` | 11 | Matching learners with tutors, compatibility scoring |
| `literacy_outcomes` | 8 | Outcome tracking, assessments, progress reports |
| `literacy_tutors` | 9 | Tutor registration, availability, qualifications |

**Note:** There are basic `LearnerDashboardPage` and `TutorDashboardPage` in `/pages/literacy/`, but they do not consume these specific backend APIs. No frontend API client files exist for any literacy endpoint.

---

### 2. Indie Author Platform APIs (33 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `indie_engagement` | 8 | Author-reader engagement metrics, interactions |
| `indie_lending` | 12 | Digital lending workflows, borrow/return operations |
| `indie_marc` | 8 | MARC record generation for indie titles |
| `indie_reading_lists` | 7 | Curated indie reading lists management |
| `indie_royalties` | 6 | Royalty calculations, payment history, statements |
| `indie_stripe_connect` | 6 | Stripe Connect onboarding, payouts for authors |

**Note:** The indie platform has extensive UI for catalog, discovery, author profiles, and audiobooks, but these specific backend modules lack frontend consumers. Particularly notable: `indie_royalties` and `indie_stripe_connect` (payment/financial APIs) have no UI for authors to view earnings or manage payouts.

---

### 3. Staff Operations APIs (71 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `shelf_reading` | 20 | Shelf inventory verification, out-of-order detection |
| `operations_audit` | 6 | Operational compliance auditing |
| `overdrive_staff` | 15 | Staff-side OverDrive collection management |
| `task_batching` | 10 | Batch operations for staff workflows |
| `undo_operations` | 17 | Undo/redo for staff actions, operation history |
| `unified_reports` | 6 | Cross-domain unified reporting |

**Note:** `shelf_reading` (20 endpoints) is a fully built-out shelf inventory system with session management, item scanning, and reporting — all without any UI. `undo_operations` provides a complete undo/redo framework that no frontend component references.

---

### 4. Patron Services APIs (19 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `patron_boundaries` | 7 | Privacy boundary settings, data sharing preferences |
| `patron_onboarding` | 7 | Guided onboarding flows, progress tracking |
| `patron_reading_insights` | 5 | AI-powered reading analytics, personalized insights |

**Note:** `patron_onboarding` has a minor reference in `HomePage.tsx` but no dedicated onboarding UI consuming the 7 API endpoints. The frontend has its own `/pages/onboarding/` flow that uses `onboarding-api.ts` (a different API).

---

### 5. School & Community Partnership APIs (60 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `school_reading_partnerships` | 34 | School-library partnerships, classroom integration, teacher tools |
| `partner_collaboration` | 26 | Multi-org collaboration, shared resources, joint programs |

**Note:** These are among the largest API modules without any UI. `school_reading_partnerships` has 34 endpoints covering school registration, classroom groups, reading assignments, and impact reporting — entirely backend-only.

---

### 6. Learning Platform APIs (8 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `learning_feedback` | 4 | Course/lesson feedback collection and analytics |
| `learning_quizzes` | 4 | Quiz creation, submission, grading |

**Note:** The learning platform has extensive UI for courses, paths, and lessons, but these two modules are not consumed by the frontend.

---

### 7. Miscellaneous Feature APIs (108 endpoints)

| API Module | Endpoints | Description |
|---|---|---|
| `professional_judgment` | 33 | Flexible policy overrides, professional discretion framework |
| `found_items` | 18 | Lost-and-found item management, claims, photos |
| `joy_capture` | 10 | Staff joy/positivity moment capture and sharing |
| `faq_chatbot` | 9 | FAQ chatbot conversations, knowledge base queries |
| `work_relationships` | 9 | Staff team/mentorship relationship tracking |
| `intelligent_scheduling` | 1 | AI-powered schedule optimization |

**Note:** `professional_judgment` (33 endpoints) is the largest single module without UI — it provides a complete framework for staff to apply professional discretion to policy exceptions (fine waivers, deadline extensions, etc.).

---

## Infrastructure APIs (Expected - No UI Needed)

These backend-only APIs are correctly without UI:

| API Module | Endpoints | Purpose |
|---|---|---|
| `registry_backup` | — | Router registry backup system |
| `patron_ws` | — | WebSocket connection for real-time patron notifications |

---

## Priority Recommendations

### High Priority (Revenue/Core Functionality Impact)
1. **`indie_royalties` + `indie_stripe_connect`** — Authors have no way to view earnings or manage payouts
2. **`shelf_reading`** — 20 endpoints for a complete inventory verification system sitting unused
3. **`school_reading_partnerships`** — 34 endpoints for school integration with no UI

### Medium Priority (Feature Completeness)
4. **`literacy_*`** (all 4 modules) — Complete literacy program management with no frontend
5. **`professional_judgment`** — Staff cannot use the policy override framework
6. **`found_items`** — Lost-and-found with photo uploads has no patron or staff UI
7. **`undo_operations`** — Undo/redo framework that nothing uses
8. **`partner_collaboration`** — 26 endpoints for multi-org collaboration

### Lower Priority (Enhancement/Polish)
9. **`faq_chatbot`** — Chatbot backend exists but no chat widget
10. **`patron_boundaries`** — Privacy preference controls
11. **`learning_feedback` + `learning_quizzes`** — Supplement existing learning UI
12. **`joy_capture`** — Staff positivity feature (adjacent to existing `StaffPositivityHubPage`)
13. **`work_relationships`** — Staff team management
14. **`task_batching`** — Staff batch operations
15. **`unified_reports` + `operations_audit`** — Reporting supplements
16. **`overdrive_staff`** — Staff OverDrive management (patron OverDrive UI exists)
17. **`intelligent_scheduling`** — Single endpoint, possibly experimental
18. **`patron_reading_insights`** — Personalized insights (adjacent to `MyReadingInsightsPage`)
19. **`indie_engagement` + `indie_marc` + `indie_lending` + `indie_reading_lists`** — Indie platform completeness
