# LSC Backend Testing Quick Reference

## Test Execution Commands

### Run All Tests
```bash
cd /opt/lsc/backend
pytest tests/ -v
```

### Run Specific Test Suites
```bash
# Unit tests only
pytest tests/unit/ -v

# Integration tests only
pytest tests/integration/ -v

# Chaos tests only
pytest tests/chaos/ -v

# Authentication tests
pytest tests/unit/test_auth_aggressive.py -v

# Input validation tests
pytest tests/unit/test_input_validation_aggressive.py -v

# Concurrency tests
pytest tests/integration/test_concurrency_race_conditions.py -v

# Chaos resilience tests
pytest tests/chaos/test_chaos_resilience.py -v
```

### Run with Coverage
```bash
# With coverage report
pytest tests/unit/test_auth_aggressive.py --cov=app --cov-report=html --cov-report=term

# Without coverage (faster)
pytest tests/unit/test_auth_aggressive.py --no-cov
```

### Run Specific Test Classes or Methods
```bash
# Specific test class
pytest tests/unit/test_auth_aggressive.py::TestPasswordHandlingAggressive -v

# Specific test method
pytest tests/unit/test_auth_aggressive.py::TestPasswordHandlingAggressive::test_hash_password_empty_string -v
```

### Useful Pytest Options
```bash
# Short traceback
pytest tests/unit/test_auth_aggressive.py --tb=short

# Long traceback (detailed)
pytest tests/unit/test_auth_aggressive.py --tb=long

# Stop on first failure
pytest tests/unit/test_auth_aggressive.py -x

# Show local variables in traceback
pytest tests/unit/test_auth_aggressive.py -l

# Verbose with prints
pytest tests/unit/test_auth_aggressive.py -v -s
```

## Test Infrastructure Files

| File | Purpose |
|------|---------|
| `/opt/lsc/backend/tests/conftest.py` | Pytest configuration and fixtures |
| `/opt/lsc/backend/pyproject.toml` | Project dependencies and test config |
| `/opt/lsc/backend/test_auth_aggressive_report.md` | Detailed test results report |
| `/opt/lsc/backend/test_execution_summary.txt` | Quick summary of test run |

## Critical Issues to Fix

### 1. Database Configuration (URGENT)
**File:** `/opt/lsc/backend/tests/conftest.py`  
**Line:** 48  
**Issue:** `connect_args={"check_same_thread": False}` only works with SQLite, not PostgreSQL

**Fix:**
```python
# Replace lines 44-49 with:
connect_args = {}
if "sqlite" in TEST_DATABASE_URL:
    connect_args["check_same_thread"] = False

engine = create_async_engine(
    TEST_DATABASE_URL,
    echo=False,
    future=True,
    connect_args=connect_args,
)
```

### 2. Missing verify_token() Function (URGENT)
**File:** `/opt/lsc/backend/app/core/security.py`  
**Issue:** Tests require `verify_token()` but only `decode_token()` exists

**Fix:** Add this function:
```python
def verify_token(token: str) -> dict[str, Any]:
    """Verify and decode JWT token with comprehensive validation.
    
    Raises:
        jwt.ExpiredSignatureError: Token has expired
        jwt.InvalidSignatureError: Token signature is invalid
        jwt.InvalidTokenError: Token is malformed or invalid
        KeyError: Required claims are missing
    """
    try:
        payload = jwt.decode(
            token, 
            settings.secret_key, 
            algorithms=[settings.algorithm]
        )
        
        # Validate required claims
        if "sub" not in payload:
            raise jwt.InvalidTokenError("Missing 'sub' claim")
        
        return payload
    except jwt.JWTError:
        raise
```

## Test Results Summary

| Category | Tests | Passed | Failed | Errors |
|----------|-------|--------|--------|--------|
| Password Handling | 6 | 3 | 3 | 0 |
| JWT Token Security | 8 | 2 | 6 | 0 |
| Authorization | 5 | 0 | 0 | 5 |
| Session Management | 3 | 0 | 0 | 3 |
| Password Reset | 3 | 0 | 0 | 3 |
| Email Verification | 2 | 0 | 0 | 2 |
| **TOTAL** | **27** | **5** | **9** | **13** |

**Pass Rate:** 18.5% (5/27)  
**Expected After Fixes:** 85%+ (23/27)

## Dependencies Status

All required test dependencies are installed:
- pytest 9.0.2 ✅
- pytest-asyncio 1.3.0 ✅
- pytest-cov 7.0.0 ✅
- coverage 7.13.1 ✅
- aiosqlite 0.22.1 ✅
- asyncpg 0.31.0 ✅

## Test File Statistics

| File | Lines | Category |
|------|-------|----------|
| test_auth_aggressive.py | 505 | Unit |
| test_input_validation_aggressive.py | 344 | Unit |
| test_concurrency_race_conditions.py | 440 | Integration |
| test_chaos_resilience.py | 756 | Chaos |
| **TOTAL** | **2,045** | - |

## Security Findings

### ✅ Working Security Features
- Bcrypt password hashing with salt
- Timing attack protection
- DoS protection (large password rejection)
- NULL byte rejection

### ⚠️ Needs Implementation
- JWT token verification function
- Token blacklisting for logout
- Rate limiting for auth endpoints
- Session management

### ❌ Cannot Test (Blocked)
- Authorization & role escalation
- Concurrent operations
- Password reset flows
- Email verification

## Re-running Tests After Fixes

```bash
# After fixing conftest.py and adding verify_token()
cd /opt/lsc/backend

# Run complete test suite
pytest tests/unit/test_auth_aggressive.py -v --tb=short --no-cov

# Generate coverage report
pytest tests/unit/test_auth_aggressive.py -v --cov=app --cov-report=html

# View HTML coverage report
# Open: /opt/lsc/backend/htmlcov/index.html
```

## Test Reports Location

- **Detailed Report:** `/opt/lsc/backend/test_auth_aggressive_report.md`
- **Quick Summary:** `/opt/lsc/backend/test_execution_summary.txt`
- **Raw Output:** `/tmp/test_auth_aggressive_output.txt`
- **Password Tests:** `/tmp/password_tests_detailed.txt`
- **This Guide:** `/opt/lsc/backend/TESTING_QUICK_REFERENCE.md`

---

**Last Updated:** 2026-01-23  
**Test Suite Version:** 1.0 (Aggressive Security Testing)
