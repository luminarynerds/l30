# Coverage Improvement Action Plan

**Report Date:** 2026-02-05
**Current Status:** 39% (BELOW 85% TARGET)
**Compliance:** 0% (0/5 thresholds met)

---

## Quick Summary

Your backend test coverage is currently at **39%**, but your critical domains are much lower:
- Authentication/Security: **24%** (target: 95%)
- Privacy: **61%** (target: 95%)
- Financial: **14%** (target: 90%)
- Patron Accounts: **7%** (target: 90%)

**Action Required:** Write tests for critical modules before production deployment.

---

## Top 5 Immediate Actions

### 1. Fix Test Collection Errors (2-4 hours)
**Files with errors:**
```
tests/integration/test_hold_expiration_notification.py
tests/integration/test_sip2_integration.py
tests/test_performance_database.py
tests/test_performance_load.py
tests/test_review_responses.py
tests/test_seed_idempotency.py
tests/test_seeded_data_loading.py
```

**Action:** Debug and fix AttributeErrors in test setup/fixtures

**Commands to test:**
```bash
cd /opt/lsc/backend
python3 -m pytest tests/test_review_responses.py -v  # Check first error
```

---

### 2. Test Tax Compliance Service (16-20 hours)
**File:** `app/services/tax_compliance_service.py` (0% coverage, 132 statements)

**Current State:** Completely untested

**What to test:**
- Tax rate calculations
- Compliance report generation
- Tax threshold validation
- Error handling for edge cases

**Example test structure:**
```python
# tests/services/test_tax_compliance_service.py
import pytest
from app.services.tax_compliance_service import TaxComplianceService

class TestTaxComplianceService:
    def test_calculate_tax_rate(self):
        """Test tax rate calculation for different jurisdictions"""
        service = TaxComplianceService()
        # Add tests...

    def test_generate_report(self):
        """Test compliance report generation"""
        # Add tests...

    def test_validate_thresholds(self):
        """Test threshold validation"""
        # Add tests...
```

---

### 3. Test Suspension Service (12-16 hours)
**File:** `app/services/suspension_service.py` (0% coverage, 168 statements)

**Current State:** Completely untested

**What to test:**
- User suspension logic
- Suspension reason validation
- Suspension duration tracking
- Appeals process
- Suspension lifting

**Key flows to cover:**
- Suspend active patron
- Attempt to use account while suspended
- Appeal suspension
- Lift suspension
- Permanent suspension

---

### 4. Expand Auth Tests (24-32 hours)
**Files:**
- `app/api/v1/auth.py` (22% coverage)
- `app/core/security.py` (27% coverage)
- `app/core/authorization.py` (24% coverage)

**Current Issues:**
- Only 24% of authentication code tested
- 548 statements untested
- Critical for security

**What to test:**
- All auth endpoints (login, logout, token refresh)
- Permission/role validation
- OAuth flows
- Token expiration
- Multi-factor authentication
- Session management

**Commands:**
```bash
# Run existing auth tests
python3 -m pytest tests/api/v1/test_auth.py -v --cov=app.api.v1.auth

# Check coverage gaps
python3 -m coverage report --include=app/api/v1/auth.py,app/core/security.py --skip-empty
```

---

### 5. Test Financial Services (20-28 hours)
**Files:**
- `app/services/fine_service.py` (20% coverage)
- `app/services/stripe_connect_service.py` (19% coverage)

**Critical workflows:**
- Fine calculation
- Fine payment processing
- Stripe integration
- Payment confirmation
- Receipt generation
- Refunds

**Test plan:**
```python
# tests/services/test_fine_service.py
class TestFineService:
    def test_calculate_fine(self):
        """Test fine amount calculation"""

    def test_process_payment(self):
        """Test payment processing"""

    def test_apply_payment(self):
        """Test applying payment to account"""

    def test_generate_receipt(self):
        """Test receipt generation"""
```

---

## Weekly Progress Targets

### Week 1 (Target: 50% compliance)
- [ ] Fix 7 test collection errors
- [ ] Achieve 50% global coverage
- [ ] Reach 80% on top 3 critical modules
- **Estimated Effort:** 40-48 hours
- **Resources Needed:** 1-2 senior developers

### Week 2 (Target: 70% compliance)
- [ ] Complete tax compliance tests
- [ ] Complete suspension service tests
- [ ] Achieve 70% global coverage
- **Estimated Effort:** 30-40 hours

### Week 3 (Target: 85% compliance)
- [ ] Complete auth module tests
- [ ] Complete financial service tests
- [ ] Achieve 85% global coverage
- **Estimated Effort:** 35-45 hours

### Week 4 (Target: 100% compliance)
- [ ] Achieve 95%+ critical domain coverage
- [ ] Full compliance with two-tier model
- **Estimated Effort:** 20-30 hours

---

## Testing Best Practices

### Use High-Coverage Modules as Templates

These modules have excellent test coverage (95%+):
```
✅ app/api/v1/dependency_checks.py (100%)
✅ app/middleware/error_middleware.py (100%)
✅ app/utils/parsing.py (95%)
```

**Copy their patterns:**
1. Test every function path
2. Include edge cases
3. Test error conditions
4. Mock external calls
5. Use fixtures for setup

### Example High-Quality Test

```python
# From high-coverage modules
import pytest
from app.api.v1.dependency_checks import check_database

class TestDependencyChecks:
    @pytest.fixture
    def db_session(self):
        """Setup database session for tests"""
        session = SessionLocal()
        yield session
        session.close()

    def test_check_database_success(self, db_session):
        """Test successful database check"""
        result = check_database(db_session)
        assert result.is_healthy is True
        assert result.response_time < 1000

    def test_check_database_connection_error(self, mocker):
        """Test database connection error"""
        mocker.patch('app.core.db.get_session',
                    side_effect=ConnectionError)
        with pytest.raises(ConnectionError):
            check_database(None)

    def test_check_database_timeout(self, mocker):
        """Test database timeout"""
        mocker.patch('app.core.db.get_session',
                    side_effect=TimeoutError)
        with pytest.raises(TimeoutError):
            check_database(None)
```

---

## Tools & Commands

### Check Current Coverage
```bash
cd /opt/lsc/backend

# Overall coverage
python3 -m coverage report --include=app/*

# Specific modules
python3 -m coverage report --include=app/services/tax_compliance_service.py

# Critical domains
python3 -m coverage report --include=app/core/security.py,app/services/fine_service.py
```

### Run Tests with Coverage
```bash
# Run all tests with coverage
python3 -m pytest --cov=app --cov-report=term-missing

# Run specific test file
python3 -m pytest tests/services/test_tax_compliance_service.py -v --cov

# Run with HTML report
python3 -m pytest --cov=app --cov-report=html
# Open htmlcov/index.html in browser
```

### Check Against New Thresholds
```bash
# Run critical module checker
python3 scripts/check_coverage_thresholds.py

# This will show which modules fail the 90-95% thresholds
```

---

## Testing Resources

### Documentation
- Read: `/opt/lsc/backend/COVERAGE_POLICY.md` (full coverage policy)
- Read: `/opt/lsc/backend/COVERAGE_TEST_RESULTS.md` (detailed results)
- Reference: Pytest docs at https://docs.pytest.org

### Key Test Files to Study
```
tests/api/v1/test_auth.py - Good auth tests
tests/services/test_*.py - Service test patterns
tests/integration/ - Integration test examples
```

---

## Reporting & Tracking

### Weekly Check-In
```bash
# Generate weekly coverage report
python3 -m coverage report --include=app/* > coverage_$(date +%Y%m%d).txt

# Compare with previous week
diff coverage_20260205.txt coverage_20260212.txt
```

### Track Progress
Use the tracking table in PRODUCTION_READINESS.md to log:
- [ ] Tests written
- [ ] Coverage percentage
- [ ] Blockers encountered
- [ ] Target achievement

---

## Risk Assessment if Tests NOT Written

⚠️ **HIGH RISK:** Deploying without these tests could result in:

1. **Tax Compliance Failures:** Incorrect tax calculations, audit issues
2. **Patron Lockouts:** Suspension service bugs affecting users
3. **Payment Issues:** Financial transaction failures, payment processor errors
4. **Security Breaches:** Untested auth logic could be exploited
5. **Data Loss:** Untested edge cases in critical flows

**Recommendation:** Do NOT deploy to production until critical modules reach 90%+ coverage.

---

## Success Criteria

✅ **Success** when:
- [ ] Global coverage reaches 85%
- [ ] Auth/Security modules reach 95%
- [ ] Financial modules reach 90%
- [ ] Privacy modules reach 95%
- [ ] Suspension service reaches 90%
- [ ] All test collection errors fixed
- [ ] New thresholds enforced in CI/CD (when funded)

---

## Next Steps

1. **TODAY:** Assign developers to top 5 areas
2. **THIS WEEK:** Fix test errors, start critical tests
3. **NEXT 2 WEEKS:** Complete critical module tests
4. **WEEK 4:** Achieve full compliance
5. **ONGOING:** Maintain thresholds and test new code

**Questions?** See COVERAGE_POLICY.md for comprehensive guidance.

---

**Report Generated:** 2026-02-05
**Status:** ACTION REQUIRED ⚠️
**Priority:** CRITICAL - Before production deployment
