# Comprehensive Testing Strategy for LSC Library System

## Testing Pyramid Architecture

```
              /\
             /  \
            / E2E \        (Frontend UI tests, User scenarios)
           /______\        ~50 tests
          /        \
         / Integration\   (API endpoints, DB interactions, workflows)
        /____________\    ~200 tests
       /              \
      /  Unit Tests    \  (Functions, services, models - mocked)
     /________________\ ~350+ tests
```

---

## 1. Unit Testing Strategy

**Scope:** Isolated functionality with all dependencies mocked

### Coverage Areas
1. **Business Logic Services**
   - Fine calculation algorithms
   - Hold queue management
   - Authorization/permission checks
   - Input validation rules

2. **Model Validation**
   - Constraints enforcement
   - State transition rules
   - Computed properties

3. **Utility Functions**
   - DateTime calculations
   - Email template rendering
   - Response formatting

### Tools & Patterns
```python
# Always mock external dependencies
@patch('app.services.email.send_email', new_callable=AsyncMock)
async def test_fine_calculation(mock_email, test_db):
    # Test logic only, not email delivery
    pass

# Use fixtures for common data
@pytest.fixture
def overdue_checkout(test_patron, test_catalog_item):
    return Checkout(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        due_date=datetime.now(timezone.utc) - timedelta(days=5)
    )
```

### Success Criteria
- >90% function coverage for critical paths
- All edge cases tested
- Mock calls verified (e.g., `assert mock_email.called`)
- Execution time <100ms per test

---

## 2. Integration Testing Strategy

**Scope:** Multiple components working together, real DB, mocked external services

### Coverage Areas
1. **API Endpoint Workflows**
   - Request → Validation → DB → Response
   - Error handling paths
   - Authorization/authentication

2. **Database Workflows**
   - Transaction consistency
   - Foreign key relationships
   - Constraint violations

3. **Cross-Feature Workflows**
   - Checkout → Hold → Expiration → Notification
   - Fine creation → Accrual → Payment → Settlement

### Key Patterns
```python
# Test end-to-end scenarios
@pytest.mark.integration
async def test_checkout_creates_item_status_change(test_db, client):
    # 1. Create initial state
    item = await create_test_item(test_db, status="available")
    patron = await create_test_patron(test_db)

    # 2. Perform action
    response = client.post("/checkouts", json={
        "item_id": item.id, "user_id": patron.id
    })

    # 3. Verify state changed
    assert response.status_code == 201
    result = await test_db.execute(select(CatalogItem).where(CatalogItem.id == item.id))
    updated_item = result.scalar_one()
    assert updated_item.status == ItemStatus.checked_out

# Test error paths
async def test_cannot_checkout_item_currently_checked_out():
    # Verify business rule: only 1 checkout per copy at a time
    pass
```

### Success Criteria
- All happy path workflows tested
- All documented error conditions tested
- Database state verified, not just response
- Execution time <500ms per test

---

## 3. Background Job Testing Strategy

**Critical for production reliability**

### Pattern: Simulate Time Progression
```python
async def test_fine_calculation_after_due_date(test_db, test_patron, test_catalog_item):
    """Verify fines calculated for overdue items"""
    now = datetime.now(timezone.utc)

    # Create checkout due 5 days ago
    checkout = Checkout(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        due_date=now - timedelta(days=5),
        status=CheckoutStatus.active
    )
    test_db.add(checkout)
    await test_db.commit()

    # Run daily fine job
    with patch('app.services.email.send_email', new_callable=AsyncMock):
        await calculate_daily_overdue_fines()

    # Verify fine created
    result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout.id))
    fine = result.scalar_one_or_none()
    assert fine is not None
    assert fine.amount == Decimal("1.25")  # 5 days * $0.25/day
```

### Coverage Areas
- **All Jobs**: Fine calc, hold expiration, notifications, data retention
- **Edge Cases**: Missing related records, concurrent runs, partial failures
- **Error Handling**: Graceful degradation, logging, metrics
- **Idempotency**: Re-running doesn't create duplicates

### Success Criteria
- All jobs have >80% test coverage
- Error paths don't crash system
- Metrics logged for monitoring
- Concurrent execution safe

---

## 4. Workflow Integration Testing Strategy

**End-to-end user journeys through multiple features**

### Pattern: Full User Story Scenarios
```python
class TestCheckoutToFinePaymentWorkflow:
    """Complete user journey from checkout to fine settlement"""

    @pytest.mark.asyncio
    async def test_complete_overdue_to_payment_workflow(self, test_db, client):
        # Setup
        patron = await create_patron(test_db, email="patron@test.com")
        item = await create_item(test_db)

        # 1. Checkout item
        checkout_resp = await checkout_item(client, patron.id, item.id,
                                           due_in_days=14)
        checkout_id = checkout_resp.json()["id"]

        # 2. Simulate time passing (item becomes overdue)
        now = datetime.now(timezone.utc)
        overdue_days = 5
        simulate_time_passage(now + timedelta(days=14 + overdue_days))

        # 3. Run fine calculation job
        with patch('app.services.email.send_email', new_callable=AsyncMock) as mock_email:
            await calculate_daily_overdue_fines()

        # Verify fine created
        fine = await get_fine(test_db, checkout_id)
        assert fine.amount == Decimal("1.25")  # 5 days * $0.25

        # Verify notification sent
        assert mock_email.called

        # 4. Patron pays fine
        payment_resp = await pay_fine(client, patron.id, fine.id,
                                     amount=fine.amount)
        assert payment_resp.status_code == 200

        # 5. Verify fine marked paid
        fine_after = await get_fine(test_db, fine.id)
        assert fine_after.status == FineStatus.paid
```

### Key Workflows to Test
1. **Checkout Workflow** (14 tests)
   - Single item checkout
   - Multi-item checkout
   - Duplicate checkout prevention
   - Item status transitions

2. **Hold Workflow** (16 tests)
   - Place hold
   - Advance queue on item return
   - Promote pending hold to ready
   - Notification on readiness
   - Hold expiration

3. **Fine Workflow** (20 tests)
   - Fine creation on overdue
   - Progressive daily accrual
   - Fine capping
   - Fine waiver
   - Fine payment

4. **Return Workflow** (12 tests)
   - Item return
   - Queue advancement
   - Fine freezing
   - Hold advancement

### Success Criteria
- All critical user journeys tested
- State transitions verified at each step
- Email notifications verified when expected
- Fine calculations accurate

---

## 5. Concurrency & Performance Testing

### Patterns
```python
# Simulate concurrent operations
@pytest.mark.asyncio
async def test_concurrent_checkouts_same_item(test_db):
    """Verify only one user can checkout an item"""
    item = await create_item(test_db, quantity=1)
    patron1, patron2 = await create_patrons(test_db, count=2)

    # Both patrons attempt checkout simultaneously
    results = await asyncio.gather(
        checkout_item(patron1.id, item.id),
        checkout_item(patron2.id, item.id),
        return_exceptions=True
    )

    # One succeeds, one fails
    success_count = sum(1 for r in results if r.status_code == 201)
    assert success_count == 1

# Load testing pattern
@pytest.mark.performance
async def test_fine_calculation_performance_1000_overdue(test_db):
    """Fine calculation completes in <5 seconds for 1000 overdue items"""
    # Create 1000 overdue checkouts
    checkouts = [create_overdue_checkout() for _ in range(1000)]

    import time
    start = time.time()
    await calculate_daily_overdue_fines()
    duration = time.time() - start

    assert duration < 5.0, f"Fine calc took {duration}s, expected <5s"
```

---

## 6. Fixture Architecture

### Core Fixtures (conftest.py)
```python
@pytest.fixture
async def test_patron():
    """Standard test patron"""
    return User(
        email="patron@test.com",
        role=UserRole.PATRON,
        is_active=True
    )

@pytest.fixture
async def test_admin():
    """Staff/admin user"""
    return User(
        email="admin@test.com",
        role=UserRole.STAFF,
        is_active=True
    )

@pytest.fixture
async def test_catalog_item():
    """Sample library item"""
    return CatalogItem(
        title="Test Book",
        author="Test Author",
        isbn="978-1-234567-89-0",
        status=ItemStatus.available
    )

# Factory for reusable fixture generation
@pytest.fixture
def checkout_factory(test_db):
    async def _create_checkout(**kwargs):
        defaults = {
            "user_id": test_patron.id,
            "item_id": test_catalog_item.id,
            "status": CheckoutStatus.active,
            "checked_out_at": datetime.now(timezone.utc),
            "due_date": datetime.now(timezone.utc) + timedelta(days=14),
        }
        defaults.update(kwargs)
        checkout = Checkout(**defaults)
        test_db.add(checkout)
        await test_db.commit()
        return checkout
    return _create_checkout
```

---

## 7. Implementation Roadmap

### Phase 1 (Week 1) - P0 Tests
- [ ] test_scheduler_fine_calculation.py (25 tests)
- [ ] test_scheduler_overdue_notifications.py (15 tests)
- [ ] test_workflow_checkout_to_payment.py (20 tests)
- [ ] test_workflow_hold_lifecycle.py (18 tests)
**Target**: +78 tests, 90% critical job coverage

### Phase 2 (Week 2) - P1 Tests
- [ ] test_scheduler_data_retention.py (12 tests)
- [ ] test_scheduler_concurrency.py (10 tests)
- [ ] test_workflow_multi_item_return.py (8 tests)
**Target**: +30 tests, full background job coverage

### Phase 3 (Week 3) - P2 Polish
- [ ] test_notification_email_integration.py (8 tests)
- [ ] test_fine_policy_advanced.py (12 tests)
**Target**: +20 tests, comprehensive edge case coverage

---

## 8. Quality Gates

### Coverage Targets
- **Unit tests**: >90% coverage on core services
- **Integration tests**: 100% of API endpoints
- **Background jobs**: 80%+ coverage on job functions
- **Workflows**: All happy paths + 3+ error paths each

### Performance Targets
- Individual test: <1 second
- Full suite: <10 minutes
- Background job tests: <2 seconds each
- Integration tests: <500ms each

### Before Merging PR
1. All new tests pass locally
2. Coverage increased or maintained
3. No flaky tests (runs 3x successfully)
4. Performance benchmarks pass

---

## 9. Debugging & Maintenance

### Debugging Flaky Tests
```bash
# Run test multiple times to catch flakiness
pytest tests/integration/test_workflow_checkout.py::TestCheckoutWorkflow::test_concurrent_checkout -v --count=10
```

### Monitoring Test Health
- Run nightly full suite
- Track test duration trends
- Alert on >5% performance regression
- Review failing tests in CI/CD

---

## Success Metrics

After implementation:
- **Test coverage**: 75%+ overall, 90%+ for critical paths
- **Bug detection**: 95%+ of bugs caught in CI before production
- **Developer velocity**: <30min to identify broken feature
- **Production reliability**: 99.9% uptime for background jobs
