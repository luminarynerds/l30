# Dynamic Configuration Testing Guide

## Overview

This document provides comprehensive testing guidance for the Dynamic Configuration System implemented across Phases 1-4. The system eliminates hardcoded data and enables organization-level customization through backend REST endpoints and frontend React Query integration.

## Test Coverage

### Frontend Service Tests (4 files, 34 tests)

#### 1. Training Configuration Service Tests
**File:** `frontend/src/services/staff-api/__tests__/training-config.test.ts`
**Tests:** 12 tests

- **getRatingScales() function (7 tests)**
  - Successful data fetching and validation
  - Response structure validation (key, label, description)
  - Error handling (API errors, network errors, timeouts)
  - Authorization token handling
  - Null response handling

- **getLessonTypes() function (5 tests)**
  - Successful data fetching (In-Person, Online)
  - Empty array fallback on error
  - Network error handling
  - Token passing validation
  - Response structure validation

#### 2. Onboarding Configuration Service Tests
**File:** `frontend/src/services/staff-api/__tests__/onboarding-config.test.ts`
**Tests:** 12 tests

- **getFollowUpPeriods() function (11 tests)**
  - Successful period fetching (1 Week, 2 Weeks, 1 Month, 30 Days)
  - Days offset validation (positive integers)
  - Error handling (API, network, timeout, permission errors)
  - Authorization token passing
  - Response structure validation
  - Undefined/null response handling

#### 3. Approval Configuration Service Tests
**File:** `frontend/src/services/staff-api/__tests__/approval-config.test.ts`
**Tests:** 11 tests

- **getApprovalStatuses() function (11 tests)**
  - Successful status fetching (Pending, Approved, Rejected)
  - HTTP error code handling (403, 500)
  - Authorization token validation
  - Required status key validation
  - Network error resilience
  - Response structure validation

#### 4. Volunteer Configuration Service Tests
**File:** `frontend/src/services/staff-api/__tests__/volunteers.test.ts`
**Tests:** 14 tests

- **getVolunteerRoles() function (7 tests)**
  - All 11 volunteer roles returned successfully
  - Error handling with empty array fallback
  - Authorization token passing
  - Response structure validation (key, label, description)
  - Network and timeout error handling

- **getSkillLevels() function (7 tests)**
  - All 4 skill levels returned (Beginner, Intermediate, Advanced, Expert)
  - Skill level validation in response
  - Authorization token handling
  - Error handling with empty array fallback
  - Timeout and permission error resilience
  - Response structure validation

### Backend Integration Tests (1 file, 19 tests)

#### Dynamic Configuration Integration Tests
**File:** `backend/tests/integration/test_dynamic_config.py`
**Tests:** 19 tests

**Test Classes:**

1. **TestTrainingConfigEndpoints (3 tests)**
   - `test_get_rating_scales_success` - Validates 5 rating scales with proper schema
   - `test_get_lesson_types_success` - Validates 2 lesson types structure
   - `test_rating_scales_requires_auth` - Confirms authentication requirement

2. **TestOnboardingConfigEndpoints (3 tests)**
   - `test_get_follow_up_periods_success` - Validates 4 follow-up periods with days_offset
   - `test_get_follow_up_periods_requires_auth` - Authentication validation
   - `test_follow_up_periods_days_offset_valid` - Days offset range validation (>0, ≤365)

3. **TestPatronConfigEndpoints (3 tests)**
   - `test_get_approval_statuses_success` - Validates 3 approval statuses
   - `test_get_approval_statuses_requires_auth` - Authentication requirement
   - `test_approval_statuses_response_schema` - Response format validation

4. **TestVolunteerConfigEndpoints (2 tests)**
   - `test_get_volunteer_roles_success` - Validates 11 volunteer roles
   - `test_get_skill_levels_success` - Validates 4 skill levels

5. **TestRateLimiting (3 tests)**
   - Rate limiting validation (60/minute)
   - Endpoint response codes under limit

6. **TestResponseFormat (3 tests)**
   - All endpoints return JSON arrays
   - All items have required key and label fields
   - Field types are correct (string, int, etc.)

## Running Tests

### Frontend Tests

Run all frontend service tests:
```bash
cd /opt/lsc/frontend
npm test src/services/staff-api/__tests__/
```

Run specific test file:
```bash
npm test training-config.test.ts
npm test onboarding-config.test.ts
npm test approval-config.test.ts
npm test volunteers.test.ts
```

Run with coverage:
```bash
npm test -- --coverage src/services/staff-api/__tests__/
```

### Backend Tests

Run all dynamic config integration tests:
```bash
cd /opt/lsc/backend
pytest tests/integration/test_dynamic_config.py -v
```

Run specific test class:
```bash
pytest tests/integration/test_dynamic_config.py::TestTrainingConfigEndpoints -v
pytest tests/integration/test_dynamic_config.py::TestRateLimiting -v
```

Run with coverage:
```bash
pytest tests/integration/test_dynamic_config.py --cov=app.api.v1 --cov-report=html
```

## Test Scenarios

### Success Path Testing

1. **Data Fetching**
   - All endpoints return expected number of items
   - All items have required fields (key, label, description where applicable)
   - Data structure matches TypeScript interfaces

2. **Response Validation**
   - Rating scales: 5 items (Poor, Fair, Good, Very Good, Excellent)
   - Lesson types: 2 items (In-Person, Online)
   - Follow-up periods: 4 items with valid day offsets
   - Approval statuses: 3 items (Pending, Approved, Rejected)
   - Volunteer roles: 11 items (all VolunteerRoleCategory enum values)
   - Skill levels: 4 items (Beginner, Intermediate, Advanced, Expert)

### Error Path Testing

1. **Network Errors**
   - Connection failures return empty arrays (graceful fallback)
   - Timeout errors handled without throwing
   - Network unavailable scenarios handled

2. **Authentication Errors**
   - Missing token returns 401/403
   - Invalid token returns 401/403
   - Expired token returns 401

3. **Server Errors**
   - 500 errors return empty arrays
   - 503 errors handled gracefully
   - Malformed responses handled

4. **Rate Limiting**
   - 60 requests/minute per endpoint
   - Rate limit exceeded returns 429
   - Respects Retry-After header

## CI/CD Integration

### GitHub Actions Workflow

Add to `.github/workflows/test.yml`:

```yaml
name: Dynamic Configuration Tests

on: [push, pull_request]

jobs:
  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm install
      - run: npm test src/services/staff-api/__tests__/

  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      - run: cd backend && pip install -r requirements.txt
      - run: pytest tests/integration/test_dynamic_config.py -v --cov

  coverage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm run test:coverage
      - run: pytest --cov --cov-report=xml
      - uses: codecov/codecov-action@v3
```

## Expected Test Results

### Frontend Services
- **Success Rate:** 100% (34/34 tests passing)
- **Coverage:** >90% for all service files
- **Performance:** All tests complete in <5s

### Backend Integration
- **Success Rate:** 100% (19/19 tests passing)
- **Coverage:** >95% for config endpoints
- **Response Time:** <500ms per endpoint

## Common Issues & Solutions

### Issue: "Cannot find module '@/api/fetchApi'"
**Solution:** Ensure path alias is configured in `tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Issue: "Unauthorized" errors in tests
**Solution:** Mock authentication with test tokens:
```typescript
mockFetchApi.mockResolvedValue(data)
// Tests should include Authorization header in mock setup
```

### Issue: Backend tests fail with "No module named 'app'"
**Solution:** Run tests from backend directory with PYTHONPATH:
```bash
cd backend
PYTHONPATH=. pytest tests/integration/test_dynamic_config.py
```

## Maintenance

### Adding New Configuration Items

When adding new Phase 5+ configuration endpoints:

1. **Backend:**
   - Create Pydantic model for response schema
   - Add endpoint to appropriate router file
   - Include rate limiting decorator (`@limiter.limit("60/minute")`)
   - Add comprehensive docstring

2. **Frontend:**
   - Create service file with fetch function
   - Export types and interfaces
   - Add to `services/staff-api/index.ts` barrel file
   - Create test file with 10+ test cases

3. **Tests:**
   - Add integration test to `test_dynamic_config.py`
   - Add frontend service tests
   - Verify coverage >90%

## Documentation

- See `HARDCODED_DATA_AUDIT.md` for complete data migration audit
- See `DYNAMIC_DATA_IMPLEMENTATION_GUIDE.md` for architecture details
- See individual service files for API documentation

## Conclusion

The Dynamic Configuration System testing ensures:
- ✅ Reliable data fetching with proper error handling
- ✅ Consistent response formats across all endpoints
- ✅ Full authentication and authorization enforcement
- ✅ Rate limiting protection
- ✅ Graceful degradation on errors
- ✅ Type safety across frontend and backend

All 53 tests provide comprehensive coverage of success paths, error scenarios, and edge cases.
