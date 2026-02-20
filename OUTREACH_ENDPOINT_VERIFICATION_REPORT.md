# LSC Outreach Verification Report

Date: 2026-02-20
Scope requested:
- Campaign creation and scheduling
- Patron segmentation targeting
- Email campaign delivery
- Social sharing tracking
- Campaign analytics
- A/B testing capabilities
- Endpoint testing and tracking verification

## Runtime test execution status

Attempted to execute integration suites:
- `backend/tests/integration/test_lsc_outreach_verification.py`
- `backend/tests/integration/test_lsc_outreach_endpoints.py`

Execution is currently blocked in this environment because backend test dependencies are not installed (`sqlalchemy` missing), and installing dependencies failed due restricted package index/proxy access.

## Static verification findings

### 1) Campaign creation and scheduling
- Model-level coverage exists in `test_lsc_outreach_verification.py` for campaign creation, scheduling, status transitions, and end-to-end campaign lifecycle.
- API-level coverage in `test_lsc_outreach_endpoints.py` expects `/api/v1/marketing/campaigns` CRUD-style routes.
- `backend/app/api/v1/marketing.py` currently exposes newsletter/interests/alerts/unsubscribe/preferences routes, but no `/campaigns` endpoints.

**Result:** model workflows are represented in tests; campaign API endpoints expected by test suite are not implemented in `marketing.py`.

### 2) Patron segmentation targeting
- Endpoint tests target `/api/v1/staff/tags`, `/api/v1/staff/tags/bulk-assign`, `/api/v1/staff/patron-groups`, and patron-by-tag/group lookups.
- These routes are implemented in `backend/app/api/v1/patron_segmentation.py` under `prefix="/staff"`.

**Result:** endpoint path expectations for patron segmentation align with implemented router paths.

### 3) Email campaign delivery
- Model-level tests cover newsletter signup, double opt-in confirmation, recipient tracking, unsubscribe tokens, and frequency preferences.
- `marketing.py` implements newsletter subscription/confirmation/status/unsubscribe, interests, alerts, and preferences endpoints.

**Result:** newsletter delivery primitives and preference/unsubscribe flows are implemented and represented in tests.

### 4) Social sharing tracking
- Endpoint tests in `test_lsc_outreach_endpoints.py` expect `/api/v1/social/share` and `/api/v1/social/share-stats/{resource_type}/{id}`.
- Implemented social sharing router uses `prefix="/sharing"` with `/track` and `/stats/{resource_type}/{resource_id}`.
- Equivalent effective paths are `/api/v1/sharing/track` and `/api/v1/sharing/stats/...`.

**Result:** tracking endpoints exist, but endpoint test paths in `test_lsc_outreach_endpoints.py` do not match router paths.

### 5) Campaign analytics
- Model-level tests verify campaign metrics fields (`recipients_count`, `opens_count`, `clicks_count`, etc.) and recipient-level engagement states.
- No dedicated campaign analytics endpoint was located in `marketing.py`.

**Result:** analytics data model coverage exists; campaign-analytics API surface appears absent from marketing router.

### 6) A/B testing capabilities
- Model-level tests validate variant creation and comparative metric calculations between two campaign variants.
- No explicit A/B-specific API endpoints were found in `marketing.py`.

**Result:** A/B capability is represented as data/model workflow, not as explicit API endpoints in current marketing router.

## Router registration observations

- `social_sharing` router is registered in `backend/app/api/v1/registry.py`.
- No registration references for `marketing` or `patron_segmentation` were found in the same registry file.

**Impact:** endpoint availability for marketing/segmentation in running app may depend on alternate registration paths not present in `registry.py`; this should be confirmed in deployment config if runtime validation is required.

## Recommended follow-up for full runtime verification

1. Install backend test dependencies in an environment with package-index access.
2. Run outreach integration suites:
   - `pytest tests/integration/test_lsc_outreach_verification.py -o addopts=''`
   - `pytest tests/integration/test_lsc_outreach_endpoints.py -o addopts=''`
3. Align path expectations in endpoint tests vs social sharing router (`/social/*` vs `/sharing/*`).
4. Implement or remove campaign endpoint expectations (`/marketing/campaigns`) based on intended product scope.
