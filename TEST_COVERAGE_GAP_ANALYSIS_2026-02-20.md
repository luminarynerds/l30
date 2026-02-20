# LSC Test Coverage Gap Analysis (2026-02-20)

## Scope and method

This analysis combines:
1. **Configured backend coverage targets** from `backend/pyproject.toml`.
2. **Measured API integration coverage** using `scripts/check-api-coverage.py` against current backend routes and frontend service calls.
3. **Static inventory checks** of API/services files vs test modules to identify likely blind spots.

> Note: Full `pytest --cov=app` could not run in this environment because Python build dependencies are unavailable (`hatchling` download blocked by proxy), so line-level runtime coverage could not be recomputed here.

## Actual coverage percentage (measurable now)

### 1) Backend API ↔ Frontend API-call integration coverage
- Total backend endpoints discovered: **3,464**
- Frontend API calls discovered: **21**
- Matched endpoints: **5**
- Uncovered backend endpoints: **3,459**
- Orphaned frontend calls: **16**
- **Actual integration coverage: 0.14%**

Source: `/workspace/lsc/tmp-api-coverage.json` produced by:
```bash
python scripts/check-api-coverage.py \
  --backend /workspace/lsc/backend/app/api/v1 \
  --frontend /workspace/lsc/frontend/src/services \
  --json-output /workspace/lsc/tmp-api-coverage.json
```

### 2) Existing endpoint audit baseline (historical)
- Previous endpoint usage audit reports **11.9% coverage** (318 used / 2,668 total).

This is not line coverage; it is endpoint usage/connection coverage from prior audit artifacts.

## Critical paths without tests (highest concern)

Using the critical-domain list defined in `backend/pyproject.toml` and static test-mapping:

### Gaps in critical domain modules
- `app/services/privacy_audit.py` — no obvious dedicated test module.
- `app/services/fine_reversal_service.py` — no obvious dedicated test module.
- `app/services/fine_jobs.py` — no obvious dedicated test module.
- `app/services/fine_policy_service.py` — no obvious dedicated test module.
- `app/services/payout_notification_service.py` — no obvious dedicated test module.
- `app/services/payout_scheduler_service.py` — no obvious dedicated test module.
- `app/services/tax_compliance_service.py` — no obvious dedicated test module.
- `app/services/tax_reporting_service.py` — no obvious dedicated test module.
- `app/services/consortium_billing_service.py` — no obvious dedicated test module.
- `app/services/consortium_billing_scheduler.py` — no obvious dedicated test module.
- `app/services/consortium_invoice_export_service.py` — no obvious dedicated test module.
- `app/services/patron_recovery_service.py` — no obvious dedicated test module.

### Endpoint-heavy areas with low frontend integration coverage
Top files by uncovered endpoint count (from integration coverage report):
- `api/v1/cannabis_strains.py` (77)
- `api/v1/staff_makerspace.py` (71)
- `api/v1/branches.py` (61)
- `api/v1/equipment.py` (53)
- `api/v1/immigrant_services.py` (47)
- `api/v1/usage_statistics.py` (47)
- `api/v1/storytime.py` (46)
- `api/v1/print_notices.py` (45)
- `api/v1/rfid.py` (43)
- `api/v1/makerspace.py` (42)

## Error handling currently under-tested

High-risk error paths that should be explicitly verified with failure tests:
- External/network dependencies (Stripe, NCIP, SIP2, EDI, notifications delivery channels).
- Background scheduler/job execution failure and retry logic (`*_jobs.py`, `job_*` modules).
- Financial reversals and payout workflows (idempotency, partial failure, rollback).
- Privacy/audit event recording on exceptional paths.

Why this is risky: these are exactly the domains listed as high-threshold in `pyproject.toml` (90–95% expected), yet several have no obvious dedicated tests.

## Edge cases unexercised (probable gaps)

Prioritize edge-case tests for:
- Boundary dates/times (timezones, DST, due-date cutoffs).
- Monetary arithmetic (rounding, negative balances, overpayment, stale exchange/tax rules).
- Idempotency/replay (duplicate webhook, duplicate POST, retry races).
- Concurrency conflicts (simultaneous checkout/hold/renewal, job lock contention).
- Large payloads and pagination extremes (page size limits, deep offsets).

## Integration points untested or weakly tested

Likely weak integration surfaces from service inventory:
- EDI stack (`edi_parser`, `edi_generator`, `edi_transport`, `edi_processor`, `edi_reconciliation`).
- Notification channel internals (`sms_sender`, `push_sender`, delivery/alerts/reviews templates).
- SIP2 server and NCIP client modules.
- Federated search support modules (`base_client`, `sru_client`, deduplication).
- Scheduler bundles (`maintenance_jobs`, `misc_jobs`, room/job schedulers).

## Permission checks untested

Permission-protected API files identified include:
- `app/api/v1/consortiums.py`
- `app/api/v1/learning_platform.py`
- `app/api/v1/undo_operations.py`
- `app/api/v1/branches.py`
- `app/api/v1/law_enforcement.py`

Risk note: `consortiums.py` is endpoint-dense and appears under-covered in frontend integration mapping, with no clear dedicated permission matrix tests.

## Validation logic untested

Validation-heavy areas that need negative tests (422/400 assertions + error schema checks):
- Pydantic request models in financial/legal/privacy endpoints.
- File/upload and import parsers (CSV/MARC/EDI).
- Search/filter query params (invalid enum/date/range combinations).
- Nested object payloads in board/learning/workflow endpoints.

## Most important gaps (prioritized by risk)

### P0 (blocker for launch confidence)
1. **AuthZ/AuthN + privacy + financial critical-domain coverage evidence is incomplete in practice**, despite strict targets in config.
2. **Extremely low measured API integration coverage (0.14%)** between frontend services and backend endpoints.
3. **Billing/tax/payout/reversal services lack obvious dedicated tests** (high financial/regulatory blast radius).

### P1 (high)
4. Scheduler and background job failure/retry/idempotency coverage.
5. Permission-matrix testing for admin/staff/legal/consortium endpoints.
6. External integration contract tests (Stripe, NCIP, SIP2, EDI, notification providers).

### P2 (medium)
7. Deep edge-case suites for pagination/limits/date boundaries.
8. Broader negative validation suites across complex request schemas.

## Coverage targets for launch

Adopt and enforce a two-tier target model:

### Global target
- **≥85% backend line coverage** (already configured).

### Critical-domain targets (launch gates)
- **95% minimum**: authentication/authorization/privacy modules.
- **90% minimum**: financial/payment/tax/billing modules.
- **90% minimum**: patron account security modules.

### Additional launch gates (recommended)
- **≥80% endpoint integration coverage** for *supported production user journeys* (not every experimental endpoint).
- **100% of permission-protected endpoints** must have at least:
  - one authorized test,
  - one unauthorized/forbidden test,
  - one role-mismatch test.
- **100% of financial endpoints** must include explicit negative/error-path tests.
- **No orphaned frontend API calls** in coverage analyzer output.

## 30-day remediation sequence

1. Build a **critical-path test matrix** (auth, privacy, fines/payments, patron recovery, law enforcement requests).
2. Add **failure-mode tests first** (timeouts, retries, partial failure, compensation).
3. Add **permission matrix tests** by role for each protected router.
4. Add **validation-negative tests** for all high-risk request schemas.
5. Track weekly with:
   - `pytest --cov=app --cov-report=term-missing`
   - `python scripts/check-api-coverage.py ...`
6. Freeze launch only when coverage gates above are green.

---

## Bottom line

Current artifacts indicate substantial confidence gaps in critical and integrated flows. Tests exist in volume, but coverage appears uneven, with especially weak measured endpoint integration and missing dedicated tests across several high-risk service modules. Prioritize P0 gaps immediately.
