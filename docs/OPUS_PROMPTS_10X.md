# 10 Opus 4.6 Prompts to 100x the LSC Library System

Targeted prompts based on analysis of the actual codebase. Each addresses a specific, high-impact improvement area identified from code analysis, duplication reports, and architectural review.

---

## 1. Extract 529 fetch-or-404 blocks into a reusable helper

```
In backend/app/api/v1/, there are 529 copy-pasted fetch-or-404 blocks across 71
route files. Create a generic get_or_404(db, model, id, error_msg) async helper in
backend/app/core/shortcuts.py, then refactor every route file to use it. Preserve
all existing error messages. Run the backend tests after each file to confirm
nothing breaks.
```

**Impact:** Eliminates ~2,000 lines of duplicated boilerplate. Makes error handling consistent across every endpoint.

---

## 2. Migrate from python-jose to PyJWT (patch 3 CVEs)

```
Migrate the project from python-jose to PyJWT. python-jose has CVE-2024-33663,
CVE-2024-33664, and CVE-2025-61152. Update backend/app/core/security.py and every
file that imports from jose to use jwt (PyJWT) instead. Update pyproject.toml to
remove python-jose and add PyJWT. Ensure all JWT encode/decode calls, algorithm
constants, and error handling map correctly. Run the full test suite to verify.
```

**Impact:** Closes 3 known security vulnerabilities sitting in the dependency tree.

---

## 3. Break down the remaining mega-components

```
Decompose these oversized frontend pages into focused sub-components following the
same pattern used in the StaffPatronsPage refactor: BookDropManagementPage.tsx
(1,810 lines), StaffRoomsPage.tsx (1,809 lines), and CatalogItemPage.tsx (1,766
lines). Extract state into custom hooks, split UI into <SectionName /> components
in a co-located folder, and use React context where shared state is needed. Keep
all existing functionality and run npm test after each page.
```

**Impact:** The StaffPatronsPage refactor cut 60% of lines. These 3 pages are next in line for the same treatment.

---

## 4. Enforce mypy in CI and fix type errors

```
Enable mypy strict type checking in the CI pipeline by adding it to
.github/workflows/lint.yml. Run mypy backend/app/ and fix all type errors. Focus on
the service layer first (backend/app/services/), then models, then routes. Add type
annotations to any untyped function signatures. Do not change runtime behavior --
only add types and fix type-related issues.
```

**Impact:** Catches entire categories of runtime bugs at CI time in a 526K-line Python backend.

---

## 5. Consolidate the 13 duplicated utc_now() helpers

```
There are 13 duplicate implementations of utc_now() scattered across backend
services. Create a single canonical implementation in
backend/app/core/datetime_utils.py that returns datetime.now(timezone.utc). Find
and replace every inline utc_now definition and every datetime.utcnow() call (which
is deprecated in Python 3.12+) to import from the canonical location. Run the test
suite to verify.
```

**Impact:** Eliminates duplication and future-proofs for Python 3.12+ where `datetime.utcnow()` is deprecated.

---

## 6. Sync frontend/backend validation rules

```
Audit every Pydantic schema in backend/app/schemas/ and compare field constraints
(max_length, min_length, regex patterns, required fields) against the corresponding
frontend form validation in frontend/src/. I know author max_length is 200 on
frontend vs 255 on backend. Find ALL such mismatches, then fix them by updating the
frontend to match the backend as the source of truth. Generate a validation-sync
report as a code comment at the top of each schema file listing the frontend files
that consume it.
```

**Impact:** Validation drift causes silent data corruption and confusing user-facing errors.

---

## 7. Consolidate the reversal/recovery services

```
There are 6 overlapping reversal and recovery services in backend/app/services/
with 4 nearly-identical ReversalResult classes (50% code duplication). Consolidate
them following the same approach used for the notification services consolidation:
create a unified ReversalService with a single ReversalResult model, then create
thin domain-specific facades for fine reversals, lost item recovery, damage charge
reversals, etc. Maintain all existing API contracts. Run tests after each step.
```

**Impact:** The notification consolidation cut 52% of code. Same pattern applied here should yield similar results.

---

## 8. Add API contract testing with schema snapshots

```
Set up API contract testing for the backend. For every endpoint in
backend/app/api/v1/, generate a response schema snapshot using the Pydantic models.
Create a pytest plugin or conftest fixture that automatically validates each
endpoint's actual response against its schema snapshot. Store snapshots in
backend/tests/snapshots/. Add a CI step that fails if response shapes change
without an explicit snapshot update. Start with the circulation and patron endpoints
as they are the most critical.
```

**Impact:** With 120+ endpoints and 708 models, automated protection against accidental API contract breakage.

---

## 9. Implement a request-scoped database session pattern

```
Audit the backend for database session management. Ensure every route uses a
consistent request-scoped async session via FastAPI's dependency injection
(Depends(get_db)). Check for any services that create their own sessions, any
missing session cleanup, or any routes that pass sessions inconsistently.
Standardize on a single get_async_session dependency in
backend/app/core/database.py with proper error handling and automatic rollback on
exceptions. Fix any session leaks you find.
```

**Impact:** In an async SQLAlchemy app with 120+ routes and 180+ services, inconsistent session management causes connection pool exhaustion and data corruption under load.

---

## 10. Build a performance budget and optimize the frontend bundle

```
Analyze the frontend bundle size using npx vite-bundle-visualizer. Identify the 10
largest dependencies and any code that isn't being tree-shaken. Implement
route-based code splitting using React.lazy() and Suspense for every page in
frontend/src/pages/. Set up a bundle size budget in the Vite config that fails the
build if the main chunk exceeds 200KB gzipped. Move Recharts, date-fns, and any
other heavy libraries to dynamic imports so they only load on the pages that use
them.
```

**Impact:** With 70+ pages and 300+ components, code splitting is the single highest-ROI frontend performance optimization.

---

## Priority Order

| Priority | Prompt | Category | Risk |
|----------|--------|----------|------|
| 1 | #2 - Migrate python-jose | Security | Low |
| 2 | #1 - Extract fetch-or-404 | Code quality | Low |
| 3 | #5 - Consolidate utc_now | Code quality | Low |
| 4 | #4 - Enforce mypy | Reliability | Medium |
| 5 | #6 - Sync validation | Correctness | Medium |
| 6 | #3 - Break mega-components | Maintainability | Medium |
| 7 | #7 - Consolidate reversals | Code quality | Medium |
| 8 | #9 - Session management | Reliability | Medium |
| 9 | #10 - Bundle optimization | Performance | Low |
| 10 | #8 - Contract testing | Testing | Low |

Start with security (#2), then low-risk deduplication (#1, #5), then work up to larger architectural changes.
