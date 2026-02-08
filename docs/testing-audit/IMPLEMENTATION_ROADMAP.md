# Testing Audit Implementation Roadmap

## Prioritized by Risk × Impact

Each phase is ordered by the risk of production issues if left unaddressed.
Complexity ratings: **Low** (config + run), **Medium** (design + implement),
**High** (architecture + cross-team coordination).

---

## Phase 1: High-Risk Domain E2E Tests

**Priority: CRITICAL** | **Complexity: Medium**

### What was delivered

| File | Tests | Coverage Target |
|------|-------|----------------|
| `tests/e2e/test_payment_e2e.py` | 17 tests | Finance domain aggregate (PatronAccount) |
| `tests/e2e/test_circulation_e2e.py` | 19 tests | Loan + HoldRequest aggregates |
| `tests/e2e/test_makerspace_e2e.py` | 16 tests | EquipmentBooking aggregate |

### What these tests catch

- **Payment E2E**: Full/partial payments, overpayment rejection, block/unblock
  threshold transitions, replacement costs with processing fees, waiver credits,
  multi-fine account aggregation, event trail consistency
- **Circulation E2E**: Checkout→renewal→return lifecycle, max renewal enforcement,
  overdue→lost→damaged transitions, claims returned workflow, cross-aggregate
  consistency (loan events driving finance actions)
- **Makerspace E2E**: Certification enforcement, booking state machine (all transitions),
  terminal state immutability, time slot preservation, event trail

### What to do next

1. Add database-backed integration E2E tests that exercise the service layer
   (current tests validate domain aggregates directly)
2. Add Playwright E2E tests for staff-facing circulation and payment UI flows
3. Add E2E tests for the fine-free accountability path (reading minutes, checkout pauses)

---

## Phase 2: Chaos Engineering Scenarios

**Priority: HIGH** | **Complexity: Medium**

### What was delivered

| File | Scenarios | Domain |
|------|-----------|--------|
| `tests/chaos/test_domain_chaos.py` | 14 scenarios | Circulation, Finance, Makerspace |

### Scenarios by category

**Circulation chaos (4 scenarios):**
- Concurrent renewal vs overdue marking (race condition)
- Concurrent return vs lost marking
- Double overdue marking idempotency
- Rapid renewal sequence (rate limiting)

**Hold chaos (3 scenarios):**
- Concurrent cancellation vs fulfillment
- Concurrent expiration vs fulfillment
- Queue position integrity under concurrent changes

**Financial chaos (3 scenarios):**
- Concurrent payment vs waiver on same fine
- Rapid fine assessment with correct block threshold
- Block/unblock oscillation around threshold

**Makerspace chaos (2 scenarios):**
- Certification downgrade during active session
- Rapid booking creation same patron

**Cross-domain chaos (3 scenarios):**
- Lost item → replacement charge → item found → waiver
- Blocked patron checkout prevention
- Hold fulfillment with outstanding fines (aggregate independence)

### What to do next

1. Add database-level chaos tests using `SELECT FOR UPDATE` contention simulation
2. Add async concurrency tests using `asyncio.gather` to race actual service methods
3. Integrate with the existing `tests/chaos/test_chaos_resilience.py` infrastructure
   tests for combined domain + infrastructure failure scenarios
4. Consider adding a chaos testing flag to the Locust load test to inject failures
   during load

---

## Phase 3: Property-Based Tests

**Priority: HIGH** | **Complexity: Medium**

### What was delivered

| File | Properties | Domain |
|------|-----------|--------|
| `tests/property/test_financial_properties.py` | 11 property tests | Finance |
| `tests/property/test_scheduling_properties.py` | 9 property tests | Scheduling/Holds/Bookings |

### Financial properties tested

1. **Balance conservation**: total_owed = sum(unpaid fines) after any operation sequence
2. **No negative balances**: total_owed >= 0 and total_paid >= 0, always
3. **Payment reduces exactly**: payment of X reduces total_owed by exactly X
4. **Total paid bounded**: total_paid never exceeds total assessed
5. **Block threshold consistency**: is_blocked iff total_owed >= 1000
6. **Unblock on payment**: paying below threshold always unblocks
7. **Waiver conservation**: waiver reduces owed by exactly (amount - paid)
8. **Replacement additivity**: charged = replacement + processing fee
9. **Default processing fee**: $5.00 when not specified
10. **Grace period monotonicity**: more hours → more days (never fewer)
11. **Status progression**: UNPAID → PARTIAL → PAID (never backwards)

### Scheduling properties tested

1. **Queue position sequential**: positions are 1-indexed and contiguous
2. **FIFO fairness**: position 1 is always served first
3. **Expiration after ready**: expires_date >= ready_date
4. **No invalid hold states**: random action sequences never produce invalid states
5. **Cancelled is permanent**: cancelled holds stay cancelled
6. **Time slot ordering**: end > start always
7. **Non-overlap detection**: gapped slots are correctly identified
8. **Certification reflexive, transitive, NONE-compatible**
9. **Booking terminal states absorbing**: completed/cancelled/no-show are permanent

### Dependencies

```toml
# Add to pyproject.toml [project.optional-dependencies]
testing-advanced = [
    "hypothesis>=6.100.0",
]
```

### What to do next

1. Add property tests for the service layer (fine_service.py calculations)
2. Add property tests for makerspace cost calculations (hourly rate × time + consumables)
3. Add property tests for the reading minutes calculation (minutes_per_day × new_days)
4. Consider stateful testing with Hypothesis `RuleBasedStateMachine` for full
   account lifecycle (assess → pay → waive → assess → ...) with arbitrary sequences

---

## Phase 4: Mutation Testing

**Priority: MEDIUM** | **Complexity: Low**

### What was delivered

| File | Purpose |
|------|---------|
| `backend/mutmut_config.py` | Mutation testing configuration (skip rules) |
| `.github/workflows/mutation-testing.yml` | CI workflow (weekly + manual trigger) |

### Configuration

- **Skip rules**: Test files, migrations, init files, seed scripts, log-only mutations
- **CI matrix**: 5 parallel jobs targeting the highest-risk modules:
  1. `app/domain/finance/` → tested by payment E2E + unit tests
  2. `app/domain/circulation/` → tested by circulation E2E + race condition tests
  3. `app/domain/makerspaces/` → tested by makerspace E2E tests
  4. `app/services/fine_service.py` → tested by fine service + payment E2E
  5. `app/services/hold_service.py` → tested by hold lifecycle + scheduler tests
- **Schedule**: Weekly Monday 6 AM UTC + manual dispatch
- **Output**: Mutation score per module in GitHub Step Summary + artifact upload

### Dependencies

```bash
pip install mutmut>=2.4.0
```

### What to do next

1. Run initial mutation testing to establish baseline scores
2. Set mutation score thresholds (target: >80% for critical domains)
3. Add mutation testing for `app/services/makerspace_service.py` once test coverage improves
4. Consider adding `cosmic-ray` as an alternative for faster mutation analysis
5. Add mutation score tracking to PR comments (similar to existing API coverage workflow)

---

## Phase 5: Expand Makerspace Coverage (Recommended)

**Priority: HIGH** | **Complexity: High**

The makerspace domain has the worst test-to-code ratio in the entire codebase:
- 3,500+ LOC of service code
- 1,483 LOC of API endpoints
- 23 unimplemented TODO stubs
- Only 3 test files

### Recommended actions

1. **Implement the 23 TODO stubs** or explicitly mark them as `501 Not Implemented`
   with clear error messages (unimplemented endpoints returning 200 is worse than
   returning 501)
2. **Add service-layer tests** for each of the 9 service classes in `makerspace_service.py`:
   - `MakerspaceResourceService` (availability calculation)
   - `CertificationService` (expiration, quiz scoring)
   - `ReservationService` (cost calculation, check-in/out)
   - `JobQueueService` (priority ordering)
   - `ConsumableService` (stock tracking, reorder)
   - `SafetyIncidentService` (severity escalation)
   - `MaintenanceService` (scheduling, overdue detection)
   - `MakerspacePaymentService` (refund validation)
   - `MakerspaceReportsService` (utilization calculations)
3. **Add property tests** for cost calculations (hourly rate × time + consumables)

---

## Dependency Summary

```toml
# pyproject.toml additions
[project.optional-dependencies]
testing-advanced = [
    "hypothesis>=6.100.0",
    "mutmut>=2.4.0",
]
```

---

## Files Delivered

```
docs/testing-audit/
├── AUDIT_REPORT.md                          # Risk analysis and findings
└── IMPLEMENTATION_ROADMAP.md                # This document

backend/tests/e2e/
├── __init__.py
├── test_payment_e2e.py                      # 17 E2E tests for payments/fines
├── test_circulation_e2e.py                  # 19 E2E tests for loans/holds
└── test_makerspace_e2e.py                   # 16 E2E tests for bookings

backend/tests/chaos/
└── test_domain_chaos.py                     # 14 chaos engineering scenarios

backend/tests/property/
├── __init__.py
├── test_financial_properties.py             # 11 property-based financial tests
└── test_scheduling_properties.py            # 9 property-based scheduling tests

backend/mutmut_config.py                     # Mutation testing configuration

.github/workflows/mutation-testing.yml       # CI workflow for mutation testing
```

**Total new tests: 86** (52 E2E + 14 chaos + 20 property-based)
