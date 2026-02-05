# TODO: Refactor Plan for the 5 Largest Refactorable Files

This document tracks the **largest refactorable code files** in the repo and defines concrete next steps.

## Selection rules
- Measured size from tracked files (`git ls-files`).
- Included only refactorable app/test source files.
- Excluded generated/compiled artifacts, lockfiles, images, reports, backups, and migration snapshots.

## Top 5 targets

| Priority | File | Size (bytes) | Why this is a hotspot | TODO |
|---|---|---:|---|---|
| P1 | `frontend/src/pages/StaffPatronsPage.tsx` | 219224 | Page combines data loading, filters, table rendering, dialogs, and actions in one unit. | Split into feature modules (`components/`, `hooks/`, `types/`, `utils/`), keep page as orchestrator only. |
| P2 | `backend/app/services/scheduler_service.py` | 119923 | Service mixes business rules, side effects, and orchestration, making change-risk high. | Extract pure scheduling rule engine, isolate DB/task side effects behind adapters, add contract tests. |
| P3 | `backend/tests/integration/test_admin_course_management.py` | 100619 | Large integration test file has repeated setup and payload boilerplate. | Introduce shared fixtures/builders, group by scenario, parametrize repeated cases. |
| P4 | `frontend/src/services/staff-api.ts` | 98859 | API client is monolithic and crosses multiple domains. | Split by domain (`patrons`, `circulation`, `rooms`, `reports`) with shared transport/error layer. |
| P5 | `frontend/src/pages/StaffLostDamagedPage.tsx` | 89210 | Page has tightly coupled UI + workflow logic. | Extract table, dialogs, and form workflows into focused components/hooks. |

---

## Detailed checklist

### 1) `frontend/src/pages/StaffPatronsPage.tsx`
- [ ] Create `frontend/src/features/staff-patrons/` with `components`, `hooks`, `utils`, `types`.
- [ ] Move filter/search state into `useStaffPatronsFilters`.
- [ ] Move mutation/action handlers into `useStaffPatronsActions`.
- [ ] Add integration tests for: filter, bulk actions, modal save paths.

### 2) `backend/app/services/scheduler_service.py`
- [ ] Extract pure helpers for overlap checks, slot generation, and conflict scoring.
- [ ] Move external effects (DB writes, queue/events) behind explicit interfaces.
- [ ] Add unit tests for edge windows (DST boundaries, same-day overlap, rule exceptions).
- [ ] Add module docstring with service boundaries and invariants.

### 3) `backend/tests/integration/test_admin_course_management.py`
- [ ] Build fixture factories for users/courses/enrollments.
- [ ] Replace repeated request JSON literals with small payload builders.
- [ ] Parametrize validation/error variants.
- [ ] Keep only highest-signal end-to-end scenarios in this file; move narrow cases to focused modules.

### 4) `frontend/src/services/staff-api.ts`
- [ ] Create domain clients (`staff-api.patrons.ts`, `staff-api.circulation.ts`, etc.).
- [ ] Add shared typed request helper + centralized error normalization.
- [ ] Ensure each domain exports explicit request/response types.
- [ ] Add API contract tests for critical endpoint mappers.

### 5) `frontend/src/pages/StaffLostDamagedPage.tsx`
- [ ] Extract presentational components for list/table and each modal.
- [ ] Move branching business logic into named helpers/selectors.
- [ ] Isolate form state/validation in custom hooks.
- [ ] Add component tests for lost-item and damaged-item happy/error flows.

---

## Repro command

```bash
python - <<'PY'
import os, subprocess

tracked = subprocess.check_output(['git', 'ls-files'], text=True).splitlines()
rows = []

for path in tracked:
    lower = path.lower()

    # Skip non-refactor targets
    if (
        'node_modules/' in lower
        or '/.venv/' in lower
        or lower.endswith(('.png', '.jpg', '.jpeg', '.gif', '.svg', '.so', '.min.js.map'))
        or lower.endswith(('package-lock.json', 'uv.lock', '.sql', '.bak', '.html'))
        or '/alembic/versions/' in lower
        or 'coverage' in lower
        or 'report' in lower
    ):
        continue

    # Keep common source/test extensions
    if not lower.endswith((
        '.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'
    )):
        continue

    try:
        rows.append((os.path.getsize(path), path))
    except OSError:
        pass

for size, path in sorted(rows, reverse=True)[:5]:
    print(f"{size}\t{path}")
PY
```
