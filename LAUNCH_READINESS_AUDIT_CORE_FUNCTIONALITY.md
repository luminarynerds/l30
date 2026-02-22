# Launch Readiness Audit: Core Functionality Completeness

Date: 2026-02-22
Scope: Product launch readiness review focused on feature completeness, implementation clarity, and operational brittleness.

## Executive assessment

Current state is **not launch-ready** for a public release if launch means dependable, production-grade behavior across primary workflows. The repository shows a strong breadth of features, but core completeness is undermined by:

1. **Documented but still-unimplemented API behavior** in active routes.
2. **Very large backend surface area with low confirmed UI consumption** (integration ambiguity).
3. **Known high-risk business domains with unimplemented TODO stubs and testing gaps**.
4. **Inconsistent production environment conventions** that can break go-live validation.

---

## Findings

### 1) Incomplete API behavior still exposed through live routes (high risk)

Multiple API endpoints are present but explicitly marked TODO and return placeholders (`{"status": "ok"}`) or generic errors. Examples:

- `GET /reading-minutes/log` returns placeholder with TODO.
- `GET /link-health/cleanup` returns placeholder with TODO.
- RFID inventory endpoints include TODO markers and one hardcoded 404 path.

**Why this matters:** end users and integrators can hit routes that appear functional but do not execute domain logic. This creates silent functional failure and undermines trust in reliability.

### 2) API/UI integration surface is broad and unclear (high risk)

A comprehensive wiring audit reports:

- 2,662 backend endpoints discovered.
- 314 endpoints with confirmed UI usage (11.8%).
- 2,348 endpoints appear orphaned (88.2%).
- 388 potential path mismatches between frontend and backend references.

**Why this matters:** this is a classic launch brittleness signal. Even if core paths work, the maintained API surface is far larger than validated usage, increasing regression and security exposure.

### 3) Critical domain risk remains in payment/circulation/makerspace logic (high risk)

Testing audit identifies unresolved completeness risk in high-impact areas:

- 33 unimplemented TODO endpoints in circulation/makerspace/fines paths.
- Makerspace domain flagged as highest risk with large service footprint and low test-file density.
- Financial calculation and concurrency edge cases identified as high-risk.

**Why this matters:** these are not peripheral features; they touch money movement, lifecycle state transitions, and scheduling availability.

### 4) Production configuration flow is inconsistent (medium-high risk)

The quick-start path instructs developers to create `.env.prod`, while deployment/go-live artifacts validate `.env.production`.

- README quick start uses: `cp .env.example .env.prod`.
- Production checklist and go-live gate require `.env.production` and placeholder validation against that filename.

**Why this matters:** this creates brittle launch operations and false negatives in deployment checks.

### 5) Automated go-live gate currently fails in a default local run (signal)

Running the project’s own gate script failed due to:

- Missing Docker binary in this environment.
- Missing `.env.production`.
- Unreachable health/docs/frontend endpoints (services not running).

**Why this matters:** this is expected in an unprovisioned environment, but it reinforces that launch verification depends on strict prerequisites and naming consistency.

---

## Launch-blocking gaps (must resolve before public launch)

1. **Remove or complete placeholder/TODO routes exposed in primary API namespaces.**
2. **Define and enforce a supported API surface (public contract), deprecate or hide unused routes.**
3. **Close critical-domain TODOs and strengthen tests for money/concurrency/state transitions.**
4. **Unify environment naming (`.env.production` vs `.env.prod`) across docs/scripts/compose.**

---

## Recommended 2-week stabilization plan

### Week 1 (hardening)
- Freeze feature work.
- Triage all TODO placeholder endpoints into: implement now / return `501` with explicit contract / remove.
- Publish a launch API manifest (UI-consumed + external/public).
- Align env-file conventions and update all runbooks/scripts.

### Week 2 (validation)
- Add regression tests for circulation/fines/makerspace high-risk flows.
- Run full go-live gate in a production-like environment with evidence artifacts.
- Execute smoke suite for all launch-critical user journeys and verify observability dashboards.

---

## Final verdict

**Core functionality completeness: Amber-Red (not ready yet).**

The platform appears feature-rich, but operationally and functionally there are still too many unclear/brittle seams for a confident public launch without a focused stabilization sprint.
