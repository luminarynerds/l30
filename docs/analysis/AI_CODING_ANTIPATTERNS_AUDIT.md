# AI Coding Anti-Patterns Audit (LSC)

Date: 2026-02-20

This audit highlights recurring patterns that look AI-generated or AI-amplified and are likely to hurt maintainability in the LSC codebase.

## 1) Async/await where not needed

### Finding
`listBranches`, `getBranch`, and `getBranchHours` are marked `async` but directly return `fetchApi(...)` without additional `await` or control flow.

- `frontend/src/api/branch-api.ts`

### Why this is an anti-pattern
Adds noise and implies extra asynchronous logic where there is none.

### Suggested direction
Drop `async` and return the promise directly for thin passthrough wrappers.

---

## 2) Unnecessary Promise wrappers

### Finding
Multiple handlers create manual `new Promise` wrappers that poll UI state via `setInterval(..., 100)` before resolving.

- `frontend/src/components/staff/BulkItemOperations.tsx`
- `frontend/src/hooks/useDestructiveAction.tsx`

### Why this is an anti-pattern
- Adds control-flow complexity and risk of stale closures.
- Polling for modal closure is brittle compared with explicit callback/event completion.
- Makes failure states harder to reason about and test.

### Suggested direction
Use explicit completion callbacks from modal submit/cancel flows and resolve once from a single event path.

---

## 3) Array methods used where loops/readability would be clearer

### Finding
Heavily chained/inline array operations are embedded directly in render logic across large components.

- `frontend/src/pages/StaffAcquisitionPage.tsx` (inline `filter(...).map(...)`, inline ternary-heavy JSX branches)

### Why this is an anti-pattern
In complex UI trees, inlined data transforms make the render path hard to scan and debug.

### Suggested direction
Pre-compute view-model arrays above `return` with named constants or helper functions.

---

## 4) Over-use of ternary operators

### Finding
Nested ternaries are used for style and branch selection in several places.

- `frontend/src/hooks/useDestructiveAction.tsx` (toast color class selection)
- `frontend/src/pages/StaffAcquisitionPage.tsx` (large chained `isLoading ? ... : activeTab === ... ? ...` render tree)

### Why this is an anti-pattern
Chained ternaries reduce readability and increase cognitive load, especially in JSX.

### Suggested direction
Replace with map-based lookup objects, `switch`, or extracted render functions.

---

## 5) Deeply nested conditionals

### Finding
Conditionals are layered deeply in single render blocks and imperative logic.

- `frontend/src/pages/StaffAcquisitionPage.tsx`
- `backend/app/api/v1/postgres_search.py` (`try/except` ladders repeated for each check)

### Why this is an anti-pattern
Makes it difficult to reason about early exits, state combinations, and failure behavior.

### Suggested direction
Extract smaller units (`renderFundsTab`, `runPgHealthCheck` helper), favor guard clauses and composable helpers.

---

## 6) Magic numbers without context

### Finding
Hardcoded values appear without named constants or comments tied to domain policy.

Examples:
- `10000`, `300000`, `3958.8` in geolocation/distance utilities (`frontend/src/api/branch-api.ts`)
- `100`, `5000`, `8000` in modal polling/toast durations (`frontend/src/components/staff/BulkItemOperations.tsx`, `frontend/src/hooks/useDestructiveAction.tsx`)

### Why this is an anti-pattern
The business rationale for these numbers is hidden, making tuning/risk review difficult.

### Suggested direction
Introduce named constants (`GEOLOCATION_TIMEOUT_MS`, `UNDO_TOAST_MAX_MS`, etc.) and lightweight comments for policy-based values.

---

## 7) Inconsistent error handling styles

### Finding
Mixed approaches include silent fallbacks, broad catches, user toasts, rethrowing, and `console.error` logging without a unified pattern.

- `backend/app/api/v1/postgres_search.py` uses broad `except Exception` and silent default values.
- `frontend/src/components/staff/BulkItemOperations.tsx` toasts and rethrows.
- `frontend/src/hooks/useDestructiveAction.tsx` toasts and swallows by resolving `null`.

### Why this is an anti-pattern
Different caller expectations (throw vs fallback vs null) increase defect risk and make observability inconsistent.

### Suggested direction
Define per-layer conventions:
- API boundary: structured error + telemetry
- Hooks/services: either throw typed errors or return typed `Result`, but not both in mixed fashion.

---

## 8) Mixed coding conventions

### Finding
Style conventions differ substantially within TypeScript source (semicolon-heavy style vs semicolonless style; very long one-line JSX vs structured formatting).

- `frontend/src/features/accessibility/utils/contrastChecker.ts` (semicolon style)
- `frontend/src/hooks/useDestructiveAction.tsx` (semicolonless style)
- `frontend/src/pages/StaffAcquisitionPage.tsx` (extremely dense one-line JSX blocks)

### Why this is an anti-pattern
Inconsistent style signals weak formatter/lint enforcement and slows code review.

### Suggested direction
Enforce a single formatter profile and run formatter in CI with fail-on-diff.

---

## 9) Overly generic/over-engineered solutions for specific problems

### Finding
Some UI flows use generalized promise orchestration for what appears to be local modal state transitions.

- `frontend/src/hooks/useDestructiveAction.tsx`
- `frontend/src/components/staff/BulkItemOperations.tsx`

### Why this is an anti-pattern
Generalized control structures add abstraction cost without clear reuse payoff.

### Suggested direction
Prefer direct, explicit state transitions and local handlers unless multiple components truly reuse the abstraction.

---

## 10) "Best practices" applied inappropriately

### Finding
There are places where a technically-valid practice appears over-applied:

- Promise-based abstractions in UI interaction paths where direct event handlers would be simpler.
- Broad defensive `try/except` health-check logic that hides root causes rather than exposing degraded dependencies.

### Suggested direction
Apply "best practice" only when it improves local clarity and matches subsystem constraints.

---

## High-priority cleanup candidates

1. Refactor `StaffAcquisitionPage` render branches into tab components/helpers.
2. Replace modal polling promises in `BulkItemOperations` with explicit resolve points.
3. Normalize async wrappers and magic numbers in `branch-api`.
4. Standardize error handling contract for frontend hooks and backend health checks.
