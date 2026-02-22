# Phase 3: Removal Log

**Start Date**: February 22, 2026
**Status**: In Progress - Batch 1 Starting
**Target**: Remove 29 dead code endpoints

---

## Week 1: Dead Code Removal (29 endpoints)

### Files with Dead Code Endpoints

| File | Count | Status |
|------|-------|--------|
| `/backend/app/api/v1/board/reports.py` | 3 | Pending |
| `/backend/app/api/v1/book_clubs.py` | 1 | Pending |
| `/backend/app/api/v1/circulation.py` | 2 | Pending |
| `/backend/app/api/v1/import_routes.py` | 1 | Pending |
| `/backend/app/api/v1/learning_quizzes.py` | 3 | Pending |
| `/backend/app/api/v1/overdrive.py` | 2 | Pending |
| `/backend/app/api/v1/patron_boundaries.py` | 1 | Pending |
| `/backend/app/api/v1/patron_communication.py` | 3 | Pending |
| `/backend/app/api/v1/sms.py` | 3 | Pending |
| `/backend/app/api/v1/staff/outreach.py` | 5 | Pending |
| `/backend/app/api/v1/strategic/templates.py` | 2 | Pending |
| `/backend/app/api/v1/undo_operations.py` | 1 | Pending |
| `/backend/app/api/v1/workflows.py` | 2 | Pending |

---

## Progress

- **Total Endpoints (from PHASE_2 audit)**: 29
- **Removed**: 0
- **In Progress**: Learning Domain Analysis (Batch 1 - Revised)
- **Estimated Time**: 2-3 hours
- **Risk Level**: VERY LOW

---

## Execution Status

✅ **Analysis Complete - Switched to Verified Approach**

Previous audit data was unreliable (93% incorrect file mappings). Now using UI/API coverage verification tooling (PR #924) to identify truly orphaned endpoints.

**Learning Domain Analysis** (94 backend-only endpoints):
- ✅ 72 endpoints DEFINED in source code → KEEP (for now)
- ❌ 22 endpoints NOT in source code → **SAFE TO REMOVE**
- No scheduler usage found
- No test references to removed endpoints
- No internal service usage

Ready to document findings in PR.
