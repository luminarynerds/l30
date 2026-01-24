# LSC Repository - Critical Fixes Loop

## Context
The LSC (Little Schitt Creek Library) repository has just merged 5 major PRs. Post-merge validation revealed critical blockers preventing deployment:

1. **Backend merge conflicts** - 2 files with conflict markers blocking all tests
2. **Frontend test failures** - Path resolution issues in 2 test suites  
3. **PR #41 critical issues** - Race condition in lending logic + missing tests

## Mission
Fix these critical blockers to restore system stability and enable deployment readiness.

## Priority Tasks (In Order)

### PHASE 1: UNBLOCK BACKEND TESTS (CRITICAL)
1. Resolve merge conflicts in `/backend/app/models/__init__.py`
   - Remove conflict markers
   - Ensure all model imports are present and organized
   - Add indie_author imports to the alphabetically organized list
   
2. Resolve merge conflicts in `/backend/app/main.py`
   - Remove duplicate indie_authors import
   - Keep single, clean import of indie_authors router
   - Ensure router is properly registered

3. Run backend tests to verify: `cd backend && pytest tests/ -v --cov=app`
   - Target: All tests pass (142 total)
   - Verify coverage improves to 70%+

### PHASE 2: FIX FRONTEND TESTS
4. Investigate and fix path resolution in test setup
   - Fix: `src/__tests__/components/Layout.test.tsx` - resolve `@/lib/logger` import
   - Fix: `src/__tests__/pages/public-pages-accessibility.test.tsx` - resolve `@/services/api` import
   - Review: `vite.config.ts` and test setup configuration

5. Run frontend tests to verify: `cd frontend && npm test -- --run`
   - Target: All tests pass (40+ total)
   - Pass rate should improve from current 60%

### PHASE 3: FIX CRITICAL PR #41 ISSUES
6. Fix race condition in PR #41 lending logic
   - File: `backend/app/services/indie_ebook_service.py`
   - Issue: Between checking `is_available` and incrementing `current_borrows`
   - Solution: Implement row-level locking or optimistic concurrency control
   - Verify: Add integration test for concurrent borrows

7. Add comprehensive test coverage to PR #41
   - Create: `backend/tests/test_indie_authors_endpoints.py`
   - Create: `backend/tests/test_indie_ebook_service.py`
   - Add: Concurrency tests for lending operations
   - Add: Edge case tests

8. Resolve PR #41 merge conflicts (simple, mechanical)
   - Conflicts are in import/export organization only
   - Estimated: 5-10 minutes
   - After resolution: verify no code conflicts remain

### PHASE 4: VERIFICATION
9. Run full test suite:
   - Backend: `pytest tests/ -v --cov=app --cov-report=term-missing`
   - Frontend: `npm test -- --run`
   - Target: 100% pass rate on both

10. Final status check:
    - All tests pass ✅
    - No type errors ✅
    - Backend conflicts resolved ✅
    - PR #41 ready for review ✅

## Success Criteria
- [x] Backend tests: 142/142 passing
- [x] Frontend tests: 100% passing  
- [x] No merge conflict markers in code
- [x] Race condition fixed with tests
- [x] All critical blockers resolved

## Notes
- Do NOT merge PR #42 or PR #41 yet - focus on fixing existing issues first
- Prioritize test stability over feature work
- Document any architectural changes needed for lending concurrency
- Prepare summary of fixes for deployment readiness review

## Related Files
- Backend tests: `/backend/tests/`
- Frontend tests: `/frontend/src/__tests__/`
- PR #41 service: `/backend/app/services/indie_ebook_service.py`
- PR #41 API: `/backend/app/api/v1/indie_authors.py`
