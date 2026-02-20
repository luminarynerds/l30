# LSC Refactoring Priority List (Impact-First)

**Purpose:** Prioritize refactors that reduce user-visible failures first, then improve delivery speed and maintainability.

## Prioritization Method

- **User Impact (1-5):** 5 = production blocking or severe user trust risk.
- **Effort (1-5):** 5 = multi-team/multi-sprint effort.
- **ROI Score:** `Impact / Effort` (higher is better).
- **Risk Flag:** Higher change risk, rollout complexity, or regression potential.

---

## 1) Priority Matrix (Ranked)

| Rank | Refactor Theme | User Impact | Effort | ROI | Why It Matters to Users | Blocking Dependencies | Risk |
|---|---|---:|---:|---:|---|---|---|
| 1 | Replace placeholder/TODO API behavior in active user flows (reading programs, usage stats, notifications) | 5 | 2 | **2.50** | Users currently hit endpoints with "ok"/empty responses; workflows appear broken. | Product decisions on expected endpoint contracts; test fixtures for real payloads. | Medium |
| 2 | Remove/replace stub data + fake objects in production endpoints (especially audiobooks) | 5 | 2 | **2.50** | Patrons/staff see incorrect data and lose trust in reports, earnings, and catalog outcomes. | Domain models + data source readiness; contract tests. | Medium |
| 3 | Resolve hardcoded secrets and environment-specific config drift | 5 | 3 | **1.67** | Security incidents and unstable deployments directly disrupt availability and trust. | Secret rotation plan; environment config templates; CI secret scanning gates. | **High** |
| 4 | Convert 501 "Not Implemented" endpoints to either complete implementation or explicit deprecation | 4 | 3 | **1.33** | Integrations fail unpredictably; staff tools relying on these routes cannot complete tasks. | API ownership map; consumer inventory; versioning/deprecation policy. | Medium |
| 5 | Frontend-backend contract cleanup for TODO-wired pages (Learn, Lesson Viewer, Indie flows) | 4 | 3 | **1.33** | Inconsistent behavior (local fallback vs server state) causes confusing UX and lost progress. | Backend endpoints for bookmarks/recent activity; schema alignment. | Medium |
| 6 | Notification integration completion (push/SMS + job orchestration) | 4 | 3 | **1.33** | Missed reminders and reservation notifications create operational and patron service failures. | Vendor decision (Twilio/Firebase/etc.); credentials; retry/observability policies. | Medium |
| 7 | Centralize config + eliminate duplicated constants (ports, host URLs, timeout policies) | 3 | 2 | **1.50** | Reduces environment-specific bugs and speeds up fixes when incidents occur. | Shared config module + migration checklist. | Low |
| 8 | Introduce safety rails: endpoint contract tests and "no stub in production" CI checks | 4 | 4 | **1.00** | Prevents recurrence; future releases avoid user-facing regressions from placeholder code. | Test data strategy; CI runtime budget. | Low |
| 9 | Decompose large endpoint modules with high TODO density into service/repository layers | 3 | 4 | **0.75** | Improves long-term delivery speed and lowers defect rate but less immediate user-visible gain. | Agreed architecture boundaries; incremental extraction plan. | Medium |
| 10 | Broad dead-code and low-value script cleanup | 2 | 3 | **0.67** | Improves developer focus and repo hygiene; minimal direct user impact short-term. | Dependency map and ownership review. | Low |

---

## 2) Grouped Refactors (Execution Bundles)

### Bundle A — **User-visible correctness (Quick wins + high ROI)**
1. Replace placeholder `{"status": "ok"}` and empty TODO endpoint responses in active flows.
2. Remove production stubs/fake objects and return real data or explicit errors.
3. Resolve frontend TODO wiring where users currently lose sync/state.

**Expected disruption:** Low-to-medium (targeted endpoint-level changes).

### Bundle B — **Security and reliability hardening**
1. Rotate exposed credentials and migrate secrets to environment stores.
2. Normalize configuration handling (ports, URLs, timeout values).
3. Add CI checks for secret leakage and unsafe defaults.

**Expected disruption:** Medium-to-high (environment + deployment coordination).

### Bundle C — **API completeness + integration trust**
1. Implement or deprecate 501 endpoints with consumer communication.
2. Complete notification provider integrations and job reliability controls.
3. Add endpoint-level contract tests for high-traffic routes.

**Expected disruption:** Medium (cross-team API/client coordination).

### Bundle D — **Structural maintainability**
1. Module decomposition and layering cleanup.
2. Dead code/script cleanup tied to ownership.

**Expected disruption:** Medium (can be split behind feature flags and staged releases).

---

## 3) Sequenced Plan (Minimal Disruption)

### Phase 0 (Week 0): Baseline + safety prep
- Freeze API contract snapshots for top 20 most-used routes.
- Establish before-metrics dashboard (error rates, 501 counts, TODO/stub counts, median endpoint latency).
- Create rollback checklists per service.

### Phase 1 (Weeks 1-2): Quick wins first
- Deliver Bundle A fixes in narrow vertical slices (one domain endpoint set at a time).
- Add smoke tests for each fixed route before merging.

### Phase 2 (Weeks 2-4): Security/reliability stabilization
- Execute Bundle B with staged secret rotation and configuration migration.
- Validate environment parity (dev/staging/prod) before promoting changes.

### Phase 3 (Weeks 4-6): Completeness and guardrails
- Execute Bundle C, prioritizing endpoints with active consumer dependencies.
- Introduce CI gates that block new placeholder/stub production code.

### Phase 4 (Weeks 6+): Deep structural refactors
- Execute Bundle D in small extractions per module with strict regression tests.

---

## 4) Quick Wins (Do First)

1. Replace placeholder success payloads with either real implementation or explicit `501/422` + actionable message.
2. Remove fake object returns in production paths.
3. Wire frontend pages off local-only fallback when backend endpoint exists.
4. Add CI regex guard that fails if new `TODO: Implement` appears in runtime API handlers.
5. Introduce one contract test suite for the top 5 user-critical endpoints.

---

## 5) Risky Refactors (Flagged)

- **Secret rotation + config migration:** high blast radius if rollout order is wrong.
- **Large module decomposition:** risk of subtle behavior changes without strong contract coverage.
- **501 endpoint conversions with unknown consumers:** can break hidden integrations if deprecation path is absent.

**Risk controls:** feature flags, canary rollout, backward-compatible DTOs, mandatory rollback scripts.

---

## 6) Before/After Metrics

Track at least weekly.

| Metric | Baseline (Before) | Target (After 6-8 weeks) | Why it matters |
|---|---:|---:|---|
| Placeholder/TODO runtime endpoint count | TBD | 0 in production paths | Directly reduces user-visible broken workflows |
| 501 endpoint count in public API | TBD | -80% or deprecate with docs | Fewer failed integrations |
| Stub/fake production return paths | TBD | 0 | Improves trust in displayed data |
| Secrets detected in repo scans | TBD | 0 | Security and compliance |
| Frontend API fallback-only flows | TBD | -70% | Consistent cross-device user state |
| P95 latency for top 20 endpoints | TBD | -15% | Better responsiveness |
| 5xx rate on top 20 endpoints | TBD | -40% | Better reliability |
| Change failure rate for API releases | TBD | <10% | Safer delivery |

---

## 7) Refactoring Progress Tracker

Use this table for sprint reviews.

| Item | Owner | Status | Start | Target | Impact | Effort | ROI | Dependencies | Notes |
|---|---|---|---|---|---:|---:|---:|---|---|
| Placeholder/TODO endpoint remediation batch 1 |  | Not started |  |  | 5 | 2 | 2.50 | Contract approvals |  |
| Stub return path removal (audiobooks + genealogy) |  | Not started |  |  | 5 | 2 | 2.50 | Data/service readiness |  |
| Secret rotation + env migration |  | Not started |  |  | 5 | 3 | 1.67 | DevOps coordination |  |
| 501 endpoint implement/deprecate wave 1 |  | Not started |  |  | 4 | 3 | 1.33 | Consumer inventory |  |
| Frontend contract cleanup (learn/bookmark sync) |  | Not started |  |  | 4 | 3 | 1.33 | Backend endpoint readiness |  |
| Notification integration completion |  | Not started |  |  | 4 | 3 | 1.33 | Vendor + creds |  |
| Config centralization |  | Not started |  |  | 3 | 2 | 1.50 | Shared config policy |  |
| CI guardrails (contract + no-stub checks) |  | Not started |  |  | 4 | 4 | 1.00 | Test infra |  |

---

## 8) Decision Rule (What matters most)

When capacity is limited, prioritize work in this order:
1. **Fix user-facing correctness issues** (broken workflows, wrong data).
2. **Eliminate security/reliability hazards** (secrets/config drift).
3. **Reduce recurrence with guardrails** (tests/CI).
4. **Invest in deep architecture cleanup** once user risk is controlled.

This keeps refactoring tied to measurable patron/staff outcomes, not just internal code aesthetics.
