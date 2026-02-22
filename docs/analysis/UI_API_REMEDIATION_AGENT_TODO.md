# UI/API Coverage Remediation — Agent TODO List

This TODO list is intended for autonomous agents to convert the current heuristic report into a validated, implementation-ready backlog.

## Objective

Move from static heuristic classification to **verified endpoint status** with clear implementation tasks:

## Current Implementation Status

- ✅ Baseline dynamic-reference evidence and confidence output added to `frontend/scripts/check-ui-api-coverage.mjs`.
- ✅ Baseline frontend-vs-backend contract diff script added at `frontend/scripts/check-ui-backend-contract-diff.mjs` (requires `--openapi <file>`).
- ⏳ Remaining TODO items below are still required for full remediation.

- ✅ UI already exists (direct or dynamic usage)
- ✅ Backend-only by design (jobs/integrations/admin ops)
- 🔧 Missing UI wiring/component/task to implement
- 🗑️ Candidate for deprecation/removal

## Global Rules for Agents

1. Do not assume static-analysis misses are real gaps until verified.
2. Prefer reproducible scripts and machine-readable outputs.
3. Every endpoint must end with one canonical status + evidence.
4. Keep changes small and domain-scoped per PR.
5. Update docs and tests in the same PR as code wiring.

---

## Phase 1 — Improve Audit Fidelity (Agent: `audit-agent`)

### TODO 1.1: Extend coverage scanner for dynamic API usage
- [ ] Update `frontend/scripts/check-ui-api-coverage.mjs` to detect:
  - [ ] API wrapper indirection (re-exported methods)
  - [ ] Template path builders/helpers
  - [ ] Hook/service aliases
  - [ ] Route-driven lazy imports
- [ ] Emit confidence labels per uncovered endpoint (`high`, `medium`, `low`).

**Acceptance criteria**
- [ ] New JSON includes `detection_confidence` and `evidence` fields.
- [ ] False-positive rate reduced for known dynamic modules.

### TODO 1.2: Correlate frontend endpoints against backend OpenAPI
- [ ] Add script to diff frontend endpoint set vs backend `/openapi.json`.
- [ ] Flag:
  - [ ] Frontend calls to missing backend routes
  - [ ] Backend routes with no frontend call
  - [ ] Method mismatches on same path

**Acceptance criteria**
- [ ] Script produces `reports/ui-backend-contract-diff.json`.
- [ ] Report includes method-level comparison.

---

## Phase 2 — Validate Domain Ownership (Agent: `triage-agent`)

### TODO 2.1: Build domain-owner review packets
For each top domain (`staff`, `board`, `acquisition`, `book-drop`, `outreach`, etc.):
- [ ] Export endpoint list with method + source file + suspected intent.
- [ ] Include last-touch git metadata (author/date).
- [ ] Include any existing docs references.

**Acceptance criteria**
- [ ] One markdown packet per domain under `docs/analysis/domain-triage/`.

### TODO 2.2: Assign canonical status per endpoint
- [ ] Add a master ledger `docs/analysis/UI_API_ENDPOINT_STATUS_LEDGER.csv` with columns:
  - `method`
  - `path`
  - `domain`
  - `status` (`ui_exists|backend_only|missing_ui|deprecate_candidate`)
  - `owner`
  - `evidence_link`
  - `next_action`

**Acceptance criteria**
- [ ] 100% of uncovered endpoints assigned a status.
- [ ] No endpoint left as "manual triage".

---

## Phase 3 — Create Implementation Backlog (Agent: `planning-agent`)

### TODO 3.1: Generate actionable tickets for `missing_ui`
- [ ] For each `missing_ui` endpoint, create a task item including:
  - [ ] User workflow / entry point
  - [ ] Required UI component/page/hook changes
  - [ ] API contract assumptions
  - [ ] Validation/test scope
  - [ ] Rollout risk

**Acceptance criteria**
- [ ] Ticket file generated at `docs/plans/ui-api-gap-remediation-backlog.md`.
- [ ] Items grouped by domain and sprint priority (P0/P1/P2).

### TODO 3.2: Generate deprecation track for `deprecate_candidate`
- [ ] Add checklist for each endpoint:
  - [ ] Confirm no UI usage
  - [ ] Confirm no scheduled job usage
  - [ ] Confirm no external integration dependency
  - [ ] Mark deprecated + sunset date
  - [ ] Removal PR + migration note

**Acceptance criteria**
- [ ] Deprecation plan file at `docs/plans/api-endpoint-deprecation-candidates.md`.

---

## Phase 4 — Implement and Verify (Agent: `implementation-agent`)

### TODO 4.1: Domain-by-domain UI wiring PRs
- [ ] Submit small PRs per domain (avoid mega-PRs).
- [ ] Add/adjust components, hooks, routes, and service wiring.
- [ ] Add tests per change (unit/integration/e2e as appropriate).

**Acceptance criteria**
- [ ] Each PR includes updated coverage delta.
- [ ] No regressions in existing API callers.

### TODO 4.2: Regression and contract checks
- [ ] Run UI coverage script after each domain PR.
- [ ] Run contract diff against backend OpenAPI.
- [ ] Verify auth/permissions paths where applicable.

**Acceptance criteria**
- [ ] Coverage trend documented per PR.
- [ ] Failing/missing endpoints explicitly explained.

---

## Phase 5 — Closeout (Agent: `reporting-agent`)

### TODO 5.1: Replace heuristic report with validated status report
- [ ] Publish `docs/analysis/UI_API_VALIDATED_GAP_REPORT.md`:
  - [ ] Summary by canonical status
  - [ ] Domain progress
  - [ ] Completed wiring links
  - [ ] Deprecated endpoint outcomes

### TODO 5.2: Add maintenance guardrails
- [ ] Add CI check that fails if new API modules add uncovered endpoints without status entry.
- [ ] Add PR template checkbox: “API endpoint documented + UI usage/status recorded.”

**Acceptance criteria**
- [ ] Guardrails merged and documented.

---

## Suggested Execution Order

1. `audit-agent`: Phase 1
2. `triage-agent`: Phase 2
3. `planning-agent`: Phase 3
4. `implementation-agent`: Phase 4
5. `reporting-agent`: Phase 5

## Definition of Done

- [ ] Every endpoint in prior uncovered set has canonical status + evidence.
- [ ] `missing_ui` endpoints are either implemented or planned with owner/sprint.
- [ ] `deprecate_candidate` endpoints have approved deprecation/removal plan.
- [ ] Reports are reproducible from scripts and current repository state.
