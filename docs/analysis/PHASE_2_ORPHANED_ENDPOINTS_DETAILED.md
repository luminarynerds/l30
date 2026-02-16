# Phase 2: Detailed Orphaned Endpoints Audit

**Date Generated:** 2026-02-16
**Total Backend Endpoints:** 2,668
**Used in Frontend:** 318 (11.9%)
**Orphaned:** 2,350 (88.1%)

## Executive Summary

This audit identifies all backend API endpoints that are not currently being called by the frontend application. Out of 2,668 total endpoints defined across the backend, only 318 (11.9%) are actively used by the frontend, leaving 2,350 orphaned endpoints.

## Summary by Category

The orphaned endpoints have been automatically categorized based on naming patterns and file locations:

### Dead Code: 29 endpoints (1.2%)

- `GET    /admin/templates`
  - File: `/opt/lsc/backend/app/api/v1/sms.py`
- `GET    /admin/templates/{notification_type}`
  - File: `/opt/lsc/backend/app/api/v1/sms.py`
- `PUT    /admin/templates/{notification_type}`
  - File: `/opt/lsc/backend/app/api/v1/sms.py`
- `POST   /hold/{hold_id}`
  - File: `/opt/lsc/backend/app/api/v1/undo_operations.py`
- `DELETE /holds/{hold_id}`
  - File: `/opt/lsc/backend/app/api/v1/book_clubs.py`
- `GET    /holds/{hold_id}`
  - File: `/opt/lsc/backend/app/api/v1/circulation.py`
- `POST   /holds/{hold_id}/mark-not-picked-up`
  - File: `/opt/lsc/backend/app/api/v1/circulation.py`
- `POST   /holds/{hold_id}/suspend`
  - File: `/opt/lsc/backend/app/api/v1/overdrive.py`
- `GET    /holds/{hold_id}/suspend`
  - File: `/opt/lsc/backend/app/api/v1/overdrive.py`
- `POST   /lessons/{lesson_id}/quiz/attempt`
  - File: `/opt/lsc/backend/app/api/v1/learning_quizzes.py`

*...and 19 more endpoints in this category*

### Incomplete Feature: 11 endpoints (0.5%)

- `GET    /admin/royalties/pending`
  - File: `/opt/lsc/backend/app/api/v1/indie_royalties.py`
- `GET    /batches/{batch_id}/add-pending`
  - File: `/opt/lsc/backend/app/api/v1/print_notices.py`
- `POST   /batches/{batch_id}/add-pending`
  - File: `/opt/lsc/backend/app/api/v1/print_notices.py`
- `GET    /board/acquisition-spending`
  - File: `/opt/lsc/backend/app/api/v1/financial_reports.py`
- `GET    /paper-submissions/pending`
  - File: `/opt/lsc/backend/app/api/v1/emergency_operations.py`
- `GET    /prep-notes/incomplete`
  - File: `/opt/lsc/backend/app/api/v1/staff_rooms.py`
- `GET    /reservations/pending`
  - File: `/opt/lsc/backend/app/api/v1/staff/rooms.py`
- `GET    /staff/authors/pending`
  - File: `/opt/lsc/backend/app/api/v1/indie/review.py`
- `GET    /staff/focus-time/approvals/pending`
  - File: `/opt/lsc/backend/app/api/v1/focus_time.py`
- `GET    /staff/marc/pending-cataloging`
  - File: `/opt/lsc/backend/app/api/v1/indie/marc.py`

*...and 1 more endpoints in this category*

### Internal Only: 30 endpoints (1.3%)

- `GET    /safety-system/status`
  - File: `/opt/lsc/backend/app/api/v1/staff/safety.py`
- `POST   /system-status/auto-save`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `GET    /system-status/auto-save/recover`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `POST   /system-status/auto-save/{entry_id}/mark-recovered`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `GET    /system-status/degradation-info`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `GET    /system-status/health-metrics`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `GET    /system-status/health-summary`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `POST   /system-status/issues`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `PUT    /system-status/issues/{issue_id}`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`
- `POST   /system-status/issues/{issue_id}/resolve`
  - File: `/opt/lsc/backend/app/api/v1/system_status.py`

*...and 20 more endpoints in this category*

### Unclear: 2,280 endpoints (97.0%)

- `GET    /access/{database_id}`
  - File: `/opt/lsc/backend/app/api/v1/database_subscriptions.py`
- `POST   /access/{database_id}`
  - File: `/opt/lsc/backend/app/api/v1/database_subscriptions.py`
- `GET    /account`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`
- `DELETE /account`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`
- `GET    /account/cancel-deletion`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`
- `POST   /account/cancel-deletion`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`
- `GET    /account/checkouts`
  - File: `/opt/lsc/backend/app/api/v1/overdrive.py`
- `GET    /account/deletion-eligibility`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`
- `GET    /account/holds`
  - File: `/opt/lsc/backend/app/api/v1/overdrive.py`
- `GET    /account/request-deletion`
  - File: `/opt/lsc/backend/app/api/v1/privacy.py`

*...and 2,270 more endpoints in this category*


## Next Steps

1. **Review unclear category** (2,280 endpoints) - These need manual review to determine their purpose and whether they should be removed
2. **Remove dead_code** (29 endpoints) - These appear to be test/debug/deprecated code and can likely be removed immediately
3. **Evaluate incomplete_feature** (11 endpoints) - Determine if these features should be completed or removed
4. **Document internal_only** (30 endpoints) - If these are truly internal, they should be documented or moved to admin-only routes

## Data Source

Complete detailed data available in: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json`

This file contains every orphaned endpoint organized by category with full file paths.

## Methodology

The audit script (`scripts/audit_orphaned_endpoints.py`):
1. Scans all Python files in `backend/app/api/v1/` for `@router` and `@app` decorator patterns
2. Scans all TypeScript/TSX files in `frontend/src/` for `/api/v1/` endpoint calls
3. Matches backend endpoints against frontend usage
4. Categorizes orphaned endpoints based on naming patterns and keywords
5. Generates comprehensive JSON report with metrics and categorization

## Verification

Analysis tests are available at `backend/tests/analysis/test_endpoint_coverage.py` to verify data integrity.

Run with: `pytest tests/analysis/test_endpoint_coverage.py -v -m analysis`
