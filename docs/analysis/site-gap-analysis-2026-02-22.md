# Little Schitt Creek (LSC) Website Gap Analysis

**Date:** 2026-02-22  
**Scope:** Frontend UX, core patron journeys, staff/admin workflows, accessibility, trust/compliance UX, and feature completeness.

## Executive Summary

LSC has **broad feature coverage** but still has a **product-fit gap** in a few critical areas:

1. **Too much presented at once** (homepage, account, staff/admin navigation), causing cognitive overload.
2. **High-friction core workflows** in top journeys (catalog hold flow, registration, account management, cataloging).
3. **Missing “must-have” household and patron self-service features** (family-linked accounts, patron-side home delivery request, clearer fines/payment flow).
4. **Accessibility implementation is strong technically but uneven in real assistive-flow details** (chat controls/announcements, heading hierarchy, accommodation capture).
5. **Information architecture fragmentation** across related domains (digital resources, item-issue workflows, law-enforcement/public-records handling).

The system is best described as **feature-rich but orientation-poor**: advanced users can do a lot, but infrequent users and first-time users face high decision and navigation cost.

## Evidence Baseline

### Existing internal audits and reviews

- Mock user panel identifies recurring concerns around overload, missing family account support, weak feedback loops, and workflow fragmentation. (`docs/mock-user-site-review.md`, `docs/mock-user-review-todo.md`)
- Cognitive load audit confirms homepage and navigation choice density is too high for first-time users. (`docs/ux-cognitive-load-audit.md`)
- Journey audit documents concrete friction in catalog/registration/account/staff cataloging paths. (`docs/USER_JOURNEY_ANALYSIS.md`)

### Route complexity signal

A quick route inventory shows high route volume in role-heavy areas:

- `AdminRoutes.tsx`: **63 routes**
- `StaffRoutes.tsx`: **65 routes**
- `public.tsx`: **111 routes**

This supports the recurring “too many pages/entry points” feedback from users and staff.

## What’s Missing (Prioritized)

## P0 — Critical Missing Capabilities (high user impact, broad reach)

### 1) Household/family account model

**Missing:** linked household accounts, parent/guardian switcher, unified family view for holds/checkouts/fines, and shared family lists.

**Why it matters:** Parents are forced into repetitive account switching and cannot manage family activity efficiently.

**Impact:** High for a core library demographic.

---

### 2) Patron-side home delivery self-service

**Missing:** a clear patron workflow to request/manage home delivery from account/catalog pages.

**Why it matters:** Mobility-limited users must call staff for a workflow that should be digital-first.

**Impact:** High accessibility and equity impact.

---

### 3) Guided simplification for first-time and low-tech users

**Missing:** true “essentials mode” and first-visit “start here” path at the information architecture level.

**Why it matters:** Homepage and account navigation expose too many concurrent choices, especially for older patrons and first-time visitors.

**Impact:** High effect on bounce/drop-off and perceived complexity.

---

### 4) Consistent success/confirmation UX in critical actions

**Missing:** explicit confirmation for renewals, stronger hold-on-check-in interruption, and step/progress semantics for end-of-day and other multi-step flows.

**Why it matters:** Users are unsure if actions succeeded and staff make avoidable operational mistakes.

**Impact:** High operational confidence risk.

## P1 — Major UX/Product Gaps

### 5) Unified workflow surfaces for related tasks

**Missing consolidation:**
- Lost/damaged + claims-returned + lifecycle status context.
- Digital services split across separate pages.
- Law enforcement and public records request handling as one cross-functional workflow.

**Why it matters:** Staff lose context and spend time navigating instead of resolving requests.

---

### 6) Staff/admin progressive disclosure and role-based navigation

**Missing:** role-aware routing and navigation filtering so users only see what they need.

**Why it matters:** New staff onboarding slows down; admin confidence decreases when settings/config are distributed.

---

### 7) Reporting depth for power users

**Missing:** custom report builder, richer export ergonomics, and “question-driven” analysis tooling.

**Why it matters:** Directors and librarians can’t easily answer ad-hoc operational questions without manual workarounds.

---

### 8) Account information architecture simplification

**Missing:** focused account default IA (overview/checkouts/holds) with advanced tabs progressively disclosed.

**Why it matters:** Patrons have to parse many account tabs for routine tasks.

## P2 — Accessibility and Comprehension Gaps

### 9) Accessibility flow polish in interactive components

**Missing:**
- Better accessible semantics and keyboard flow for Ask-a-Librarian agent selection.
- Reliable live update/auto-scroll behavior for chat content.
- Accommodation request capture in event registration.

**Why it matters:** Accessibility settings are present, but high-value workflows still contain barriers.

---

### 10) Plain-language labeling and jargon reduction

**Missing:** intuitive naming for features like “No FOMO mode” / “Quiet mode” and patron-facing de-jargonization.

**Why it matters:** Users must experiment to understand what settings do.

## P3 — Engagement/Retention Gaps

### 11) Deeper patron engagement loops

**Missing:** patron ratings/reviews in discovery surfaces, teen-level gamification depth, clearer reading ambassador program mechanics.

**Why it matters:** Discovery and repeat engagement remain weaker than they could be, especially for teens and indie discovery.

---

### 12) Strategic tooling automation

**Missing:** live KPI linkage in strategic plans, stronger annual report drafting automation, emergency drill/test mode.

**Why it matters:** Leadership workflows are present but still too manual.

## Cross-Cutting Root Causes

1. **Breadth-first product expansion** without enough IA compression.
2. **Power-user optimization** sometimes winning over first-time usability.
3. **Workflow decomposition by feature team/domain** rather than end-to-end user tasks.
4. **Accessibility implemented as settings + component compliance**, but less consistently as complete journey QA.

## Recommended 90-Day Plan

### Phase A (Weeks 1–3): Reduce cognitive load and increase confidence

- Ship essentials-mode homepage/account variant.
- Add explicit action confirmations (renewal success, hold-on-checkin modal, step trackers).
- Rename jargon-heavy labels with explanatory helper text.

### Phase B (Weeks 4–7): Fix high-impact missing workflows

- Launch household/family-linked account MVP.
- Add patron home delivery request flow with account integration.
- Consolidate item-issue workflows into one operational surface.

### Phase C (Weeks 8–10): Role-aware IA and reporting depth

- Implement role-based staff/admin navigation filtering.
- Consolidate admin settings pages into a single settings shell.
- Deliver custom report builder v1 + exports.

### Phase D (Weeks 11–13): Accessibility journey polish

- Remediate chat flow accessibility issues.
- Add event accommodation field and workflow.
- Re-audit heading hierarchy and navigation semantics across top public pages.

## Success Metrics to Validate Improvements

- Reduced time to first successful action on homepage (search/account/events).
- Lower abandonment in registration and catalog hold journey.
- Fewer support contacts for account navigation confusion and home delivery requests.
- Higher task completion for staff end-of-day and item issue handling.
- Accessibility audit pass-rate improvements in chat/event/public-page heading structure.

## Anything Else Missing? (Yes — Enablers Beyond Feature UX)

Even if the P0–P3 items are delivered, the site can still underperform without stronger execution systems around them.

### A) Product analytics instrumentation maturity

**Potential missing layer:** event instrumentation and funnel observability for major journeys.

**Symptoms if missing:** teams rely on anecdotal feedback and one-off audits rather than continuous evidence.

**Minimum additions:**
- Instrument start/success/error events for: search, hold placement, renewal, registration, login recovery, event registration, home delivery request.
- Build dashboard slices by device type, first-time vs returning user, and accessibility-setting users.
- Track drop-off points per journey step, not only page views.

---

### B) Content design governance and microcopy consistency

**Potential missing layer:** a maintained content style guide for labels, helper text, and error/confirmation voice.

**Symptoms if missing:** jargon returns over time even after one-time cleanups.

**Minimum additions:**
- Add copy standards: plain-language naming, max label length, and required helper text rules for toggles/settings.
- Create approved phrasing patterns for success, warning, and blocking errors.
- Add a content QA checklist to PR templates for patron-facing UI changes.

---

### C) Service reliability UX for partial outages

**Potential missing layer:** graceful degradation plans in user-facing flows when backend dependencies degrade.

**Symptoms if missing:** users see generic failure states with unclear next actions.

**Minimum additions:**
- Define fallback behavior for catalog search, holds, account data, and event registration when APIs are degraded.
- Standardize “what to do next” error patterns (retry, contact option, offline alternatives).
- Add status-aware banners integrated with system-status data for major patron pages.

---

### D) Discoverability and findability outside the app shell

**Potential missing layer:** search engine discoverability and internal search relevance tuning loops.

**Symptoms if missing:** users must enter through the homepage and navigate manually; long-tail content remains hard to find.

**Minimum additions:**
- Audit metadata quality for key public pages (events, programs, contact, accessibility, card registration).
- Define internal search relevance goals (top result precision for common patron intents).
- Add synonym dictionaries for library language vs patron language (e.g., "holds" vs "reserve").

---

### E) Operational ownership model for cross-domain workflows

**Potential missing layer:** explicit journey owners that cut across frontend, backend, and operations.

**Symptoms if missing:** fragmented fixes reappear because each team optimizes local components.

**Minimum additions:**
- Assign a DRI for each critical journey (Search→Hold, Register→Onboard, Account self-service, Staff check-in).
- Require quarterly journey reviews with support tickets + analytics + accessibility findings combined.
- Create acceptance criteria that include UX, accessibility, and operational runbook readiness.

---

### F) Regression-prevention quality gates

**Potential missing layer:** release gates tied to user-journey outcomes rather than just unit/integration pass rates.

**Symptoms if missing:** quality drifts between audit cycles.

**Minimum additions:**
- Add journey smoke tests for top patron/staff paths in CI (desktop + mobile viewport).
- Add accessibility checks for dynamic flows (chat updates, modal focus, form errors).
- Gate release on key thresholds (no increase in hold-flow failure rate, no regression in registration completion).

## 30/60/90 Ownership Checklist

### By Day 30
- Finalize top 5 critical journeys and assign DRIs.
- Define event taxonomy and baseline dashboards.
- Publish microcopy style guide and add PR checklist hooks.

### By Day 60
- Ship essentials mode + confirmation UX improvements with instrumentation.
- Launch patron home delivery request MVP.
- Add reliability fallback states for top 3 patron journeys.

### By Day 90
- Release family-linked accounts MVP.
- Deploy role-based staff/admin navigation.
- Add regression gates for journey completion + accessibility dynamics.


## Additional Blind Spots to Close (Often Missed)

### 1) Change management for staff adoption

Even strong UX changes can fail if branch staff are not guided through behavior changes.

**Additions:**
- Release brief per major workflow change (what changed, why, who is affected).
- 10-minute role-based training snippets for circulation, cataloging, and admin staff.
- In-product “what changed” nudges scoped by role for the first 2 weeks post-release.

---

### 2) Support operations feedback loop

Product teams need a fast mechanism to convert support pain into roadmap action.

**Additions:**
- Tag support tickets by journey (Search→Hold, Register→Onboard, Account, Staff Check-in).
- Weekly triage of top recurring issues with severity and user impact.
- SLA for converting high-volume issue clusters into backlog items.

---

### 3) Data quality governance for trust-critical workflows

Features like recommendations, reporting, and strategic dashboards depend on clean source data.

**Additions:**
- Define data quality checks for key entities (patron records, item metadata, circulation events, event attendance).
- Surface data-quality warnings in admin/report contexts.
- Add owner + remediation cadence for failed quality checks.

---

### 4) Mobile-first acceptance criteria (not desktop-first fallback)

Many issues recur because mobile support is treated as adaptation rather than primary criteria.

**Additions:**
- Require mobile completion criteria for all patron journeys before release sign-off.
- Add target tap-size, scroll-depth, and form-completion thresholds.
- Include at least one low-bandwidth profile in journey testing.

## Anti-Patterns to Avoid During Remediation

- **Do not add new top-level nav items** to solve discoverability; consolidate first.
- **Do not ship major form changes without autosave/draft safeguards** for long workflows.
- **Do not rely on one-time audits**; keep telemetry and recurring journey reviews as ongoing controls.
- **Do not treat accessibility as a separate workstream**; include it in each feature’s acceptance criteria.

## Highest-ROI Next 10 Backlog Items

1. Essentials-mode homepage/account shell (guest + low-tech path).
2. Family-linked account MVP (view + switch + holds visibility).
3. Patron home delivery request flow from account and item detail.
4. Renewal success confirmations with explicit new due date.
5. Hold-on-checkin interrupt modal with required acknowledgment.
6. Account IA compression: primary tabs + “More” overflow pattern.
7. Role-based staff/admin navigation pruning.
8. Unified item-issue operations page (lost/damaged/claims/lifecycle context).
9. Journey instrumentation dashboard for top 5 workflows.
10. CI journey smoke tests + dynamic accessibility regression checks.

## Bottom Line

LSC is **not missing “more features” as much as it is missing integration quality and guided simplicity** for the features it already has. The biggest opportunity is to convert a powerful but sprawling system into a **clear, task-first experience** for patrons, staff, and leadership.
