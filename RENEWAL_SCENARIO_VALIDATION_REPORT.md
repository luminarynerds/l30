# Renewal Scenario Validation Report

Date: 2026-02-20

## Execution status

Attempted to run renewal integration tests:

```bash
pytest backend/tests/integration/test_circulation_endpoints.py -k "renew_checkout_success or renew_fails_when_hold_exists or renew_limit_enforced or renew_fails_when_already_returned"
```

Blocked by missing dependencies in environment (`ModuleNotFoundError: sqlalchemy`) and inability to install build dependencies (`hatchling`) due proxy/network restrictions.

## Scenario matrix

| Requested scenario | Current status | Evidence |
|---|---|---|
| Renew item with no holds waiting | Covered by automated test | `test_renew_checkout_success` validates renewal succeeds and due date increases. |
| Attempt renew when holds exist (should block) | Covered by automated test | `test_renew_fails_when_hold_exists` expects HTTP 400 and hold-related message. |
| Renew at max renewal limit (should block) | Covered by automated test | `test_renew_limit_enforced` expects HTTP 400 with limit-related message. |
| Renew overdue item (new due date from today?) | Behavior implemented and partially tested | Service renew logic sets due date from **now** (`now + loan_period`) and resets overdue status to active; staff override test verifies overdue renewal returns active and future due date. |
| Renew all items for patron at once | Covered by endpoint and automated test | Staff endpoint `/api/v1/staff/patrons/{patron_id}/renew-all` plus `test_renew_all_eligible_items`. |
| Renew specific item from patron account | Covered by endpoint and automated test | Patron endpoint `/api/v1/circulation/renew/{checkout_id}` plus `test_renew_checkout_success`. |
| Renew from staff view vs patron self-service | Covered by endpoint separation and tests | Patron renew endpoint enforces restrictions; staff override endpoint bypasses hold restriction and is tested in `test_staff_override_renew_bypasses_hold_restriction`. |
| Renew item that's been recalled | Gap / not explicitly modeled | No circulation recall status/endpoint found for regular item renewals; closest equivalent is hold-based blocking. |
| Renew with different loan period override | Gap for explicit override control | Renew logic supports role-based loan period, but no explicit per-renew override parameter/endpoint found. |
| Auto-renewal batch process | Gap for circulation renewals | No circulation auto-renew batch job located; only non-circulation renewal jobs (e.g., database subscriptions/compliance). |
| Renewal receipt generation | Gap for renewal-specific receipts | Checkout receipt support exists, but no renewal receipt generation endpoint/service identified. |

## One-click requirement

Current renewal endpoints are one request with no payload:
- Patron: `POST /api/v1/circulation/renew/{checkout_id}`
- Staff override: `POST /api/v1/staff/override-renew/{checkout_id}`
- Staff renew all: `POST /api/v1/staff/patrons/{patron_id}/renew-all`

This satisfies one-click interaction for implemented renewal pathways.
