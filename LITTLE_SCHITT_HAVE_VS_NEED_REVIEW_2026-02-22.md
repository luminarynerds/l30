# Little Schitt (LSC) Review — What We Have vs What We Need

**Date:** 2026-02-22  
**Goal:** Evaluate current LSC system maturity and identify high-impact gaps to reduce library tool/subscription sprawl.

---

## Executive Snapshot

LSC is already broad enough to replace multiple single-purpose tools (ILS + patron workflows + operations + compliance foundations). But there are still material gaps in **production-ready completeness** for several modules (notably makerspace, streaming/linked data placeholders, and indie earnings surface), plus unresolved backend stub endpoints and notification/reporting integrations that limit “one platform” value.

Current evidence from this repo:
- Large product surface: **291 backend API modules**, **418 frontend pages**, **311 frontend api/service files**.
- Remaining placeholder debt: **55 backend TODO domain-logic stubs** and **55 "Not implemented" API markers**.
- Existing audit already identifies critical integration gaps (panic alerts, SMS, annual report model mismatch, signage analytics placeholder).

---

## What We Have (Strengths)

### 1) Platform breadth that can consolidate tooling
- Full-stack architecture is in place (FastAPI backend + React frontend + dockerized ops runtime).
- The codebase size/surface indicates LSC has enough domains to act as an all-in-one platform, not just a basic catalog app.

### 2) Governance/compliance posture appears mature
- Prior project summaries indicate strong accessibility/compliance work and production-readiness process.
- This lowers risk for consolidating third-party tools into LSC, especially for public-sector environments.

### 3) Significant implementation work already done in many modules
- The codebase has many files and domain modules already scaffolded or partially implemented.
- This means the fastest path is **completion + hardening**, not greenfield builds.

---

## What We Still Need (Gaps)

### A) Core completeness gaps blocking “single-subscription” value
1. **Backend stubs remain high**: 55 TODO domain-logic stubs and 55 not-implemented markers.
2. **Makerspace is still the largest unresolved block** (highest concentration of not-implemented endpoints).
3. **Notification pathways are incomplete in critical spots** (panic alerts, walk-in SMS, claims-returned notifications per prior audit).
4. **Reporting integrity gaps** (annual report model mismatch; placeholder PDF generation noted in prior review).

### B) Frontend productization gaps
1. Indie Author Earnings page still uses Promise.resolve(null) placeholder APIs.
2. Neurodivergent settings context is still labeled as a temporary/stub implementation.
3. Branding hook appears static/hardcoded instead of tenant/config-driven.

### C) “Subscription elimination” feature parity gaps
To truly replace multiple vendors, LSC still needs hardening in:
- Reliable multichannel notifications (email/SMS/in-app).
- Board-ready analytics/report exports that are fully trustworthy.
- End-to-end workflows in high-value operational modules (makerspace, fines/lost-damaged, linked data/streaming where relevant).

---

## Highest-Impact Priorities (Have vs Need Roadmap)

### Priority 0 — Trust & safety first
1. Ship real panic alert notification delivery.
2. Close annual/state reporting model integrity gaps.
3. Remove/replace any placeholder PDF/report outputs.

### Priority 1 — Operational completeness
1. Complete makerspace not-implemented endpoints (largest visible workflow gap).
2. Finish core notifications (walk-in SMS + claims-returned staff notifications).
3. Resolve remaining circulation/fines/lost-damaged stubs that impact daily staff operations.

### Priority 2 — Consolidation accelerators (reduce subscriptions)
1. Deliver robust campaign + notification center (email/SMS templates, scheduling, delivery status).
2. Solidify executive analytics/report scheduler (board packet exports, branch metrics).
3. Finish Indie Author Earnings APIs and typing for partner-facing confidence.

### Priority 3 — Cleanup for velocity
1. Continue dead/duplicate endpoint removal and router consolidation.
2. Convert temporary frontend contexts/hooks to persistent config-backed implementations.

---


## Where to Start (Concrete First Sprint)

If you want to start immediately, do this in order:

### Step 1 (Day 1): Close one critical trust gap
- Implement real dispatch in panic alert notifications (no-op/logging is not enough).
- Add one integration test that verifies an alert event creates outbound notification records.
- **Definition of done:** triggering a panic alert reliably creates at least one queued notification for configured staff.

### Step 2 (Days 2-3): Finish one high-volume unresolved module slice
- Start with `staff_makerspace.py` not-implemented endpoints, but only one vertical slice:
  - certification type list/get
  - certify/suspend/reinstate
- **Definition of done:** the full certification workflow works end-to-end in API + UI.

### Step 3 (Days 4-5): Replace one placeholder frontend surface
- Complete the Indie Author Earnings API wiring (remove `Promise.resolve(null)` placeholders).
- Add concrete types for earnings summary, by-ebook breakdown, and transaction list.
- **Definition of done:** page renders real data with loading, empty, and error states.

### Step 4 (Week 2): Ship one “subscription replacement” capability
- Build **Unified Communications v1**: templates + scheduled sends + delivery status for email/SMS/in-app.
- Keep scope narrow (campaign send + scheduled reminders) so it ships quickly.
- **Definition of done:** one branch can run patron reminders from LSC without third-party campaign tooling.

### Suggested Owners
- Backend lead: Steps 1-2
- Frontend lead: Step 3
- Product + Ops: Step 4 requirements and adoption metrics

### First KPI Set (track weekly)
- Not-implemented endpoint count
- TODO domain-logic stub count
- % notifications delivered successfully
- Number of external tools replaced in pilot branch

## Practical “What to Build Next” for Subscription Reduction

If the objective is to eliminate as many third-party subscriptions as possible, build these in sequence:
1. **Unified communications module** (SMS/email/in-app + templating + automation rules).
2. **Reporting/board pack module** (scheduled PDFs/CSVs + compliance exports).
3. **Events/rooms + reminders** hardened to production quality.
4. **Helpdesk/knowledge base + staff tasking** so libraries can drop external support tools.
5. **Integration hub** (payment/accounting/eContent sync) to remove Zapier-style glue subscriptions.

---

## Evidence & Commands Used

Commands run during this review:
- `rg --files backend/app/api/v1 | wc -l` → 291 backend API modules
- `rg --files frontend/src/pages | wc -l` → 418 frontend pages
- `rg --files frontend/src | rg "api|service" | wc -l` → 311 frontend api/service files
- `rg -n "TODO: Implement based on domain logic" backend/app/api/v1 | wc -l` → 55
- `rg -n "status_code=501|Not implemented" backend/app/api/v1 | wc -l` → 55
- `rg -n "TODO: Implement based on domain logic" backend/app/api/v1 | awk ... | sort ...` (top TODO modules)
- `rg -n "status_code=501|Not implemented" backend/app/api/v1 | awk ... | sort ...` (top not-implemented modules)
- `rg -n "Stub Implementation|Temporary implementation|Promise.resolve\(null\)|NO-OP|hardcoded|TODO" ...` (frontend stub signal checks)

Primary repo references used:
- `README.md`
- `MODULE_REVIEW_STUBS_AND_TODOS.md`
- `PROJECT_SUMMARY.md`
- `NEXT_STEPS_ROADMAP.md`
