# Execution Strategy: Tech Debt + Indie Browse Authors (Parallel)

> **Coordination Plan for Hybrid Parallel Execution**

**Goal:** Execute both remaining initiatives in parallel — tech-debt cleanup (5 independent backend fixes) and indie-browse-authors integration (models + API + frontend) without conflicts.

**Execution Model:** Two isolated worktrees, independent agents, coordinated merge to main.

---

## Workstream 1: Tech Debt Cleanup (Parallel)

**Status:** 5 independent backend fixes, no cross-dependencies
**Plan Location:** `/opt/l30/docs/plans/2026-03-17-remaining-tech-debt.md`
**Worktree:** `.worktrees/tech-debt-cleanup`
**Branch:** `fix/tech-debt-cleanup`

**Tasks:**
1. Encrypt OverDrive patron tokens at rest (encryption.py + overdrive.py)
2. Fix XSS vulnerability in embed rendering (catalog_item.py)
3. Fix hold expiry logic bug (circulation logic)
4. Optimize CIPA patron N+1 query (query refactoring)
5. Remove dead router (cleanup)

**Independence:** Each task modifies different files/modules. Can be parallelized further if needed.

**Success Criteria:**
- All 5 fixes implemented and tested
- No test failures
- Ready to merge to main

---

## Workstream 2: Indie Browse Authors (Parallel)

**Status:** Models/API created but not integrated. Needs DB migration, router registration, frontend implementation.
**Plan Location:** `/opt/l30/docs/plans/2026-03-15-indie-browse-authors.md`
**Worktree:** `.worktrees/indie-browse-authors`
**Branch:** `feat/indie-browse-authors`

**Untracked Files to Integrate:**
- `backend/app/models/staff_author_list.py` ✓ ready
- `backend/app/api/v1/indie/staff_author_lists.py` ✓ ready

**Tasks (from plan):**
1. Create database tables (migration)
2. Register models in __init__.py
3. Add router to main.py
4. Implement frontend components + pages
5. Wire routing

**Success Criteria:**
- Database migration applied
- API endpoints functional
- Frontend browse page renders
- Ready to merge to main

---

## Merge Strategy

Both worktrees operate on different code paths:
- **Tech Debt:** backend fixes (overdrive.py, catalog_item.py, circulation.py, cipa.py, routers)
- **Indie Browse:** new models + indie API router + frontend indie pages

**Merge Order:**
1. Tech-debt cleanup merges first (smaller, safer)
2. Indie-browse-authors merges second (depends on clean main)
3. Full rebuild + deployment

**Conflict Resolution:** Both can safely merge to main with zero conflicts (different files).

---

## Timeline

- **Tech-debt:** Start immediately, estimate 30-45 min (5 simple fixes)
- **Indie-browse-authors:** Start immediately in parallel, estimate 60-90 min (models already done, needs integration + frontend)
- **Merge & Deploy:** Begin once first workstream completes, second follows immediately after

Both should be complete within 2 hours from start.
