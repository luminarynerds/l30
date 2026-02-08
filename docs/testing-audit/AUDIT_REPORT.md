# LSC Testing Audit Report

## Executive Summary

LSC maintains 85%+ global test coverage with 90-95% on critical domains. This audit
identifies the high-risk 20% of code responsible for the majority of potential production
issues and delivers actionable test infrastructure: E2E tests, chaos engineering scenarios,
mutation testing, and property-based tests.

**Key findings:**
- **33 unimplemented TODO endpoints** across circulation, makerspace, and fines APIs
- **Makerspace domain** is the highest-risk area: 3,500+ LOC of service code with only 3 test files
- **Financial calculations** lack property-based validation for edge cases (rounding, partial payments, boundary thresholds)
- **Existing chaos tests** simulate failures but don't exercise actual domain logic under failure conditions
- **Hold queue management** has legacy NULL `expires_at` handling that can block items indefinitely

---

## 1. High-Risk Code Identification (80/20 Analysis)

### Risk Scoring Methodology

Each module scored on: **Financial Impact** (0-10), **Data Integrity Risk** (0-10),
**Concurrency Complexity** (0-10), **Unimplemented Code** (0-10), **Test Coverage Gap** (0-10).

### Tier 1: Critical Risk (Immediate Action)

| Module | Risk Score | Files | LOC | Test Files | Key Risk |
|--------|-----------|-------|-----|------------|----------|
| **Makerspace Services** | 45/50 | 12 | 3,500 | 3 | 23 TODO stubs, payment processing, cost calculations |
| **Fine/Payment Processing** | 42/50 | 18 | 1,700 | 8 | Financial calculations, race conditions in payments |
| **Circulation State Machine** | 40/50 | 14 | 2,000 | 11 | Multi-state lifecycle, 6 TODO stubs, cross-domain fines |

### Tier 2: High Risk (Near-Term)

| Module | Risk Score | Files | LOC | Test Files | Key Risk |
|--------|-----------|-------|-----|------------|----------|
| **Hold Queue Management** | 35/50 | 8 | 350 | 6 | Concurrent position management, NULL expires_at legacy |
| **Patron Account Lifecycle** | 33/50 | 12 | 1,200 | 12 | Status transitions, COPPA compliance, suspension logic |
| **Stripe Integration** | 32/50 | 3 | ~500 | 1 | Anti-corruption layer, payment webhooks |

### Tier 3: Moderate Risk (Scheduled)

| Module | Risk Score | Files | LOC | Test Files | Key Risk |
|--------|-----------|-------|-----|------------|----------|
| **Consortium Billing** | 28/50 | 4 | ~600 | 2 | Scheduled billing, invoice generation |
| **Auth/Authorization** | 25/50 | 3 | ~500 | 7 | Token rotation, permission caching stampede |
| **Notification System** | 20/50 | 5 | ~400 | 3 | SMS/email delivery, hold notification timing |

### The Critical 20% (Files That Cause 80% of Issues)

```
backend/app/services/makerspace_service.py          (1,985 lines, 9 service classes)
backend/app/services/fine_service.py                (472 lines, financial calculations)
backend/app/services/hold_service.py                (351 lines, queue concurrency)
backend/app/services/fine_policy_service.py         (591 lines, policy enforcement)
backend/app/domain/finance/aggregates/patron_account.py (314 lines, event sourcing)
backend/app/domain/circulation/aggregates/loan.py   (258 lines, state machine)
backend/app/domain/circulation/services/circulation_domain_service.py (100 lines)
backend/app/api/v1/staff/circulation.py             (918 lines, 2 TODOs)
backend/app/api/v1/staff/fines.py                   (1,220 lines, 3 TODOs)
backend/app/api/v1/staff/makerspace.py              (1,483 lines, 18 TODOs)
backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py (Stripe integration)
```

These 11 files (~8,700 LOC) represent ~4% of backend source files but contain the
highest-complexity business logic, financial operations, and concurrency-sensitive code.

---

## 2. Specific Vulnerabilities Identified

### 2.1 Financial Calculation Risks

- **Block threshold hardcoded**: `BLOCK_THRESHOLD_CENTS = 1000` ($10.00) in `PatronAccount`
  with no per-library configurability
- **Decimal/int mixing**: Domain aggregate uses `int` (cents) while service layer uses
  `Decimal`. Conversion boundary at `fine_service.py:159` (`OVERDUE_FINE_PER_DAY * overdue_days`)
- **Grace period rounding**: `ceil((overdue_hours - OVERDUE_GRACE_HOURS) / 24)` at
  `fine_service.py:89` - edge case at exactly 24-hour boundaries
- **Replacement cost + processing fee**: `patron_account.py:190` adds fees inline with
  no upper bound validation

### 2.2 Concurrency Risks

- **Hold queue position gap**: When multiple holds expire simultaneously,
  `process_expired_holds` repositions sequentially but doesn't guarantee contiguous positions
- **Payment race window**: `record_fine_payment` uses `SELECT FOR UPDATE` but the
  `balance` property computation happens in Python, not SQL
- **Makerspace double-booking**: `get_availability` reads without locks; between
  availability check and reservation creation, another user could book the same slot

### 2.3 State Machine Risks

- **Loan.mark_damaged**: Can be called on any non-returned status (`loan.py:197`),
  setting status to either `RETURNED_DAMAGED` or `DAMAGED` depending on current state.
  No explicit guard for `LOST` -> `DAMAGED` transition
- **Hold expiration race**: `HoldRequest.expire()` only allows READY status, but
  concurrent fulfillment could race with expiration

### 2.4 Missing Test Coverage

- **Makerspace payment refunds**: No test for partial refund calculations
- **Consortium billing scheduler**: Untested scheduled execution paths
- **Fine reversal service**: Limited integration test coverage
- **Makerspace safety incidents**: No test for severity escalation workflows

---

## 3. Implementation Roadmap

### Phase 1: High-Risk Domain E2E Tests (Priority: CRITICAL)
- See: `backend/tests/e2e/` - new test files
- Focus: Payment workflows, circulation state transitions, makerspace booking

### Phase 2: Chaos Engineering (Priority: HIGH)
- See: `backend/tests/chaos/test_domain_chaos.py`
- Focus: Circulation and makerspace under failure conditions

### Phase 3: Property-Based Tests (Priority: HIGH)
- See: `backend/tests/property/`
- Focus: Financial calculations, scheduling fairness

### Phase 4: Mutation Testing (Priority: MEDIUM)
- See: `backend/mutmut_config.py` and CI workflow
- Focus: Critical domain logic mutation survival detection

### Dependency Installation

Add to `pyproject.toml` `[project.optional-dependencies]`:
```toml
testing-advanced = [
    "hypothesis>=6.100.0",
    "mutmut>=2.4.0",
]
```
