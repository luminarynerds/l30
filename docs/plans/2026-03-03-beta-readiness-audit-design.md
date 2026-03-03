# Beta Readiness Deep Audit + Smoke Suite

**Date:** 2026-03-03
**Status:** Approved
**Goal:** Systematically find every broken endpoint, crashing page, malformed report, and data bug before beta users touch the system.

## Problem

The LSC system has 242 backend routers, 350+ frontend pages, and 12+ PDF/report services. Manual testing catches issues randomly. We need a systematic sweep to find everything broken, then a reusable script to prevent regressions.

## Approach: 4 Phases

### Phase 1: Agent Sweep (Immediate)

Parallel agents hit every endpoint and route on the live server.

**Targets:**
- Every backend GET endpoint (242 routers) with a real staff JWT
- Every backend POST/PUT/PATCH/DELETE with test data (CRUD lifecycle)
- Every frontend route - verify it loads without React crash
- Every PDF/report endpoint - verify valid content-type + non-zero response
- Every public (unauthenticated) endpoint

**Auth:** Generate staff JWT via database (full access test user).

**Output:** Categorized report:
- RED: 500 errors, crashes, timeouts
- YELLOW: unexpected 404s, empty responses, wrong content-types
- GREEN: working as expected

### Phase 2: CRUD & Mutation Testing

For each major domain, test the full lifecycle with disposable test data:

1. CREATE - POST valid payload, verify 201 + response shape
2. READ - GET created resource, verify correctness
3. UPDATE - PATCH/PUT changed fields, verify persistence
4. DELETE - Soft delete, verify removal from listings

**Priority domains:**
1. Circulation (checkout/return/renew)
2. Fines & payments
3. Cash drawer
4. Holds
5. Meeting rooms / tech bookings
6. Acquisitions / purchase orders
7. Reading programs
8. Events
9. Makerspace
10. All remaining CRUD routers

**Schema validation:** Compare response JSON against Pydantic schemas. Flag mismatches.

**Safety:** Dedicated test account. Test data prefixed `__SMOKE_TEST__` for cleanup.

### Phase 3: Reusable Smoke Script

Codify the sweep into `scripts/beta_smoke_test.py`:
- Self-contained: generates own JWT, creates test data, cleans up
- Hits every endpoint (GET + sample mutations)
- Validates response codes and schema shapes
- Outputs RED/YELLOW/GREEN report
- Target run time: under 2 minutes
- Usage: `ssh stacks 'cd /opt/lsc && python scripts/beta_smoke_test.py'`

### Phase 4: Contract Tests

Lock down response shapes:
- Save "golden" response shapes as JSON fixtures in `backend/tests/contract/`
- pytest suite comparing live responses against fixtures
- Catches schema drift
- Integrates with existing `api-contract-tests.yml` CI workflow

## Success Criteria

- Every endpoint categorized (no unknowns)
- All RED issues documented with root cause
- Smoke script runs clean (no REDs) before beta launch
- Contract tests in CI catch future regressions
