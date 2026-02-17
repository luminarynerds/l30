# Phase 3: Code Cleanup & Removal Log

**Project:** LSC Library System API Audit & Cleanup
**Phase:** 3 - Code Cleanup & Endpoint Removal
**Task:** 3.1 - Remove Dead Code Endpoints
**Status:** IN PROGRESS
**Date Started:** February 17, 2026

---

## Task 3.1: Remove Dead Code Endpoints

### Summary
- **Total endpoints to remove:** 29
- **Files affected:** 14
- **Risk level:** VERY LOW
- **Estimated time:** 6-8 hours
- **Progress:** 0/29 complete

### Removal Checklist

#### board/reports.py (3 endpoints)
- [ ] GET /templates/{template_id}
- [ ] PUT /templates/{template_id}
- [ ] DELETE /templates/{template_id}

#### book_clubs.py (1 endpoint)
- [ ] DELETE /holds/{hold_id}

#### circulation.py (2 endpoints)
- [ ] GET /holds/{hold_id}
- [ ] POST /holds/{hold_id}/mark-not-picked-up

#### import_routes.py (1 endpoint)
- [ ] GET /templates/{job_type}

#### learning_quizzes.py (3 endpoints)
- [ ] POST /lessons/{lesson_id}/quiz/attempt
- [ ] GET /lessons/{lesson_id}/quiz/attempt
- [ ] GET /lessons/{lesson_id}/quiz/attempts

#### overdrive.py (2 endpoints)
- [ ] POST /holds/{hold_id}/suspend
- [ ] GET /holds/{hold_id}/suspend

#### patron_boundaries.py (1 endpoint)
- [ ] GET /staff/boundary-templates

#### patron_communication.py (3 endpoints)
- [ ] GET /messages/templates
- [ ] GET /note-templates
- [ ] POST /note-templates

#### sms.py (3 endpoints)
- [ ] GET /admin/templates
- [ ] GET /admin/templates/{notification_type}
- [ ] PUT /admin/templates/{notification_type}

#### staff/outreach.py (5 endpoints)
- [ ] GET /notification-templates/{template_id}
- [ ] PATCH /notification-templates/{template_id}
- [ ] DELETE /notification-templates/{template_id}
- [ ] GET /notification-templates/{template_id}/set-default
- [ ] POST /notification-templates/{template_id}/set-default

#### strategic/templates.py (2 endpoints)
- [ ] GET /templates/seed
- [ ] POST /templates/seed

#### undo_operations.py (1 endpoint)
- [ ] POST /hold/{hold_id}

#### workflows.py (2 endpoints)
- [ ] GET /templates/available
- [ ] POST /templates/{template_key}/instantiate

---

## Removal History

### Removal #1: sms.py - DELETE /admin/templates/{notification_type}

**File:** backend/app/api/v1/sms.py
**Endpoint:** PUT /admin/templates/{notification_type}
**Status:** Pending
**Notes:** Will verify endpoint exists and has no tests/dependencies

### [More removals to follow as they are completed]

---

## Progress Summary

| File | Total | Completed | % Done |
|------|-------|-----------|--------|
| board/reports.py | 3 | 0 | 0% |
| book_clubs.py | 1 | 0 | 0% |
| circulation.py | 2 | 0 | 0% |
| import_routes.py | 1 | 0 | 0% |
| learning_quizzes.py | 3 | 0 | 0% |
| overdrive.py | 2 | 0 | 0% |
| patron_boundaries.py | 1 | 0 | 0% |
| patron_communication.py | 3 | 0 | 0% |
| sms.py | 3 | 0 | 0% |
| staff/outreach.py | 5 | 0 | 0% |
| strategic/templates.py | 2 | 0 | 0% |
| undo_operations.py | 1 | 0 | 0% |
| workflows.py | 2 | 0 | 0% |
| **TOTAL** | **29** | **0** | **0%** |

---

## Quality Assurance

### Before Starting
- [x] Audit data verified (PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json)
- [x] Endpoints identified and categorized
- [x] Removal script reviewed (phase3_remove_dead_endpoints.py)
- [x] Removal log created

### During Removal
- [ ] Each endpoint verified for zero usage
- [ ] Code located and line numbers noted
- [ ] Endpoint deleted cleanly
- [ ] Related tests removed/updated
- [ ] Code compiles after each removal
- [ ] Commit created with clear message

### After All Removals
- [ ] Full test suite passes
- [ ] No import errors
- [ ] Code structure verified
- [ ] Summary commit created
- [ ] Progress logged

---

## Rollback Plan

If issues arise during any removal:
1. Stop the current removal process
2. Identify which endpoint caused the issue
3. Use git to revert: `git revert <commit-hash>`
4. Analyze what went wrong
5. Verify the endpoint still has zero usage
6. Try again with adjusted approach

**Git preserves full history - easy recovery at any point.**

---

**Next Steps:** Begin removal of first endpoint (board/reports.py templates)
