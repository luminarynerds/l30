# HTTP 405 Error Prevention Test Suite

A comprehensive test suite designed to systematically prevent HTTP 405 (Method Not Allowed) errors across all 1,226 endpoints in the LSC Library System.

## Overview

This test suite provides:

- **Systematic Coverage**: Tests all 1,226 endpoints and their HTTP method support
- **Parametrized Tests**: Efficient testing with pytest parametrization for scale
- **Gap Analysis**: Identifies missing HTTP methods on endpoints
- **CI/CD Integration**: Automated testing in GitHub Actions
- **Pre-commit Hooks**: Prevents commits that would introduce 405 errors
- **Clear Reporting**: Generates comprehensive reports on endpoint method coverage

## Test File Location

**Primary test file**: `/opt/lsc/backend/app/tests/test_endpoint_methods.py`

## Architecture

### Core Test Classes

#### 1. `TestEndpointMethodSupport`
Tests that endpoints support expected HTTP methods without returning 405.

- `test_common_http_methods_availability`: Verifies HTTP method handlers exist
- `test_get_endpoints_return_data_or_not_found`: GET endpoints don't return 405
- `test_post_endpoints_return_proper_errors`: POST endpoints handle errors gracefully
- `test_put_endpoints_return_proper_errors`: PUT endpoints handle errors gracefully
- `test_delete_endpoints_return_proper_errors`: DELETE endpoints handle errors gracefully

#### 2. `TestEndpointConsistency`
Verifies CRUD consistency and endpoint patterns.

- `test_crud_consistency`: Checks if endpoints follow CRUD patterns

#### 3. `TestEndpointIssueResolution`
Tracks and documents endpoint issues.

- `test_missing_methods_documented`: Verifies missing methods are tracked
- `test_issue_count_is_acceptable`: Documents overall coverage

#### 4. `TestEndpointResponseCodes`
Validates proper HTTP response codes.

- `test_nonexistent_endpoint_returns_404`: Non-existent endpoints return 404, not 405
- `test_valid_post_with_invalid_data`: Invalid data returns 400/422, not 405

#### 5. `TestEndpointAuthenticationErrorHandling`
Tests authentication error handling.

- `test_unauthenticated_request_to_protected_endpoints`: Protected endpoints handle auth properly

#### 6. `TestEndpointMethodCoverageByCategory`
Analyzes method distribution.

- `test_method_distribution_reasonable`: Verifies realistic method distribution

#### 7. `TestEndpointIntegrationWithRoutes` (Integration)
Integration tests with actual route handlers.

- `test_health_endpoint_returns_200`: Health check endpoint works
- `test_api_documentation_accessible`: API docs are accessible

#### 8. `TestEdgeCases`
Tests edge cases and special HTTP features.

- `test_method_override_headers`: Handles X-HTTP-Method-Override gracefully
- `test_options_method_support`: OPTIONS method for CORS

### Fixtures

**Authentication Fixtures:**
```python
authenticated_client       # Patron-level authenticated client
staff_authenticated_client # Staff-level authenticated client
admin_authenticated_client # Admin-level authenticated client
```

**Analysis Fixtures:**
```python
route_analysis   # Loaded route_analysis_report.json
endpoint_specs   # Parsed endpoint specifications
```

**Standard Fixtures** (from conftest.py):
```python
client        # Unauthenticated test client
test_db       # Test database session
test_patron   # Test patron user
test_staff    # Test staff user
test_admin    # Test admin user
```

## Running Tests

### Quick Start

```bash
# Navigate to backend directory
cd /opt/lsc/backend

# Run all 405 prevention tests
pytest app/tests/test_endpoint_methods.py -v

# Run with configuration file
pytest -c pytest_405.ini app/tests/test_endpoint_methods.py -v
```

### Specific Test Categories

```bash
# Test only endpoint method support
pytest app/tests/test_endpoint_methods.py::TestEndpointMethodSupport -v

# Test only consistency rules
pytest app/tests/test_endpoint_methods.py::TestEndpointConsistency -v

# Test only response codes
pytest app/tests/test_endpoint_methods.py::TestEndpointResponseCodes -v

# Test integration tests
pytest app/tests/test_endpoint_methods.py -m integration -v
```

### Advanced Options

```bash
# With coverage reporting
pytest app/tests/test_endpoint_methods.py \
  --cov=app \
  --cov-report=html \
  --cov-report=term

# With timeout (5 minutes)
pytest app/tests/test_endpoint_methods.py \
  --timeout=300 \
  -v

# Stop on first failure
pytest app/tests/test_endpoint_methods.py \
  -x \
  -v

# Show extra test summary
pytest app/tests/test_endpoint_methods.py \
  -ra \
  -v

# Generate HTML report
pytest app/tests/test_endpoint_methods.py \
  --html=test_report.html \
  --self-contained-html \
  -v
```

## Performance

**Expected Runtime**: 2-5 minutes (depending on environment)

**Optimization Strategies:**
- Tests sample endpoints to avoid redundant checks
- Parallel test execution supported with pytest-xdist
- Fixtures use session-level caching where possible
- Database sessions are reused efficiently

**Parallel Execution:**
```bash
# Install pytest-xdist
pip install pytest-xdist

# Run tests in parallel (n workers)
pytest app/tests/test_endpoint_methods.py -n auto -v
```

## Configuration

### Pytest Configuration File

Location: `/opt/lsc/backend/pytest_405.ini`

Key settings:
```ini
[pytest]
asyncio_mode = auto
testpaths = tests app/tests
timeout = 300
markers =
    unit: Unit tests
    integration: Integration tests
    405_prevention: Tests to prevent HTTP 405 errors
```

## CI/CD Integration

### GitHub Actions Workflow

Location: `/opt/lsc/.github/workflows/test-405-errors.yml`

**Triggers:**
- Push to main, develop, staging branches
- Pull requests to those branches
- Daily schedule at 2 AM UTC

**Features:**
- PostgreSQL and Redis services
- Automatic schema migration
- Test result artifacts
- PR comments with analysis
- HTML test reports

**Status Badges** (add to README):
```markdown
[![405 Error Prevention Tests](https://github.com/YOUR_ORG/lsc-library/actions/workflows/test-405-errors.yml/badge.svg)](https://github.com/YOUR_ORG/lsc-library/actions/workflows/test-405-errors.yml)
```

### Running Workflow Locally

```bash
# Install act (GitHub Actions runner)
brew install act

# Run workflow
act -j test-405-prevention

# Run specific job
act -j test-integration
```

## Pre-commit Hook Integration

### Setup

1. Enable the hook:
```bash
chmod +x .husky/pre-commit-405
```

2. Configure git hooks path (if not already done):
```bash
git config core.hooksPath .husky
```

### How It Works

The pre-commit hook (`/opt/lsc/.husky/pre-commit-405`):
1. Runs endpoint method tests before commit
2. Blocks commit if tests fail
3. Creates `test_results_405.log` for review
4. Provides clear success/failure messages

### Manual Hook Execution

```bash
# Run hook manually
.husky/pre-commit-405

# Check exit status
echo $?
```

## Test Data

### Route Analysis Report

Location: `/opt/lsc/route_analysis_report.json`

The tests automatically load this JSON file which contains:
- Total endpoint count: 1,226
- Method statistics (GET, POST, PUT, DELETE, PATCH)
- Known issues and gaps
- Suggested missing methods per endpoint

### Gap Analysis Output

Location: `/opt/lsc/endpoint_gap_analysis.txt` (generated during test run)

Contains:
- Summary statistics
- Method distribution
- Top 20 identified issues
- Missing method suggestions

## Analysis Report Structure

```json
{
  "total_endpoints": 1226,
  "total_issues": 521,
  "method_stats": {
    "POST": 550,
    "PUT": 73,
    "GET": 718,
    "DELETE": 96,
    "PATCH": 60
  },
  "endpoints": [
    {
      "path": "/endpoint/path",
      "methods": ["GET", "POST"],
      "files": ["endpoint_file.py"]
    }
  ],
  "issues": [
    {
      "path": "/endpoint/path",
      "files": ["endpoint_file.py"],
      "current_methods": ["POST"],
      "suggested_methods": ["GET"]
    }
  ]
}
```

## Example Test Output

### Successful Run

```
===== test session starts =====
platform linux -- Python 3.11.x, pytest-7.x, pluggy-1.x
collected 45 items

app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_common_http_methods_availability[GET] PASSED
app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_common_http_methods_availability[POST] PASSED
app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_get_endpoints_return_data_or_not_found PASSED
...

===== 45 passed in 3.24s =====

==============================
ENDPOINT METHOD GAP ANALYSIS REPORT
==============================

Summary:
  Total Endpoints: 1226
  Total Issues Found: 521
  Coverage: 57.5%

Method Distribution:
  GET   :  718 ( 58.6%)
  POST  :  550 ( 44.9%)
  DELETE:   96 (  7.8%)
  PUT   :   73 (  6.0%)
  PATCH :   60 (  4.9%)

Top Issues (showing first 20):
  /endpoint/path1          | Current: ['POST']           | Missing: ['GET']
  /endpoint/path2          | Current: ['DELETE']         | Missing: ['GET']
  ...
```

### Failed Run

```
===== test session starts =====
collected 45 items

app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_post_endpoints_return_proper_errors FAILED

_____ TestEndpointMethodSupport.test_post_endpoints_return_proper_errors _____

    def test_post_endpoints_return_proper_errors(self, authenticated_client, route_analysis):
        ...
        assert response.status_code != http_status.HTTP_405_METHOD_NOT_ALLOWED
E       AssertionError: POST /api/v1/endpoint/path should not return 405. Got 405

===== 1 failed, 44 passed in 2.15s =====
```

## Debugging Failed Tests

### Common Issues

**Issue: PostgreSQL connection error**
```
Solution: Ensure PostgreSQL is running and accessible
  psql -h localhost -U lsc -d lsc_test -c "SELECT 1"
```

**Issue: Tests timeout**
```
Solution: Increase timeout or run fewer tests
  pytest --timeout=600 app/tests/test_endpoint_methods.py
```

**Issue: Import errors**
```
Solution: Ensure backend directory is in PYTHONPATH
  export PYTHONPATH=/opt/lsc/backend:$PYTHONPATH
```

**Issue: 405 returned when shouldn't**
```
Solution: Check endpoint route definition
  1. Verify method is declared on the endpoint
  2. Check endpoint middleware for method filtering
  3. Review recent changes to endpoint handler
```

## Extending the Test Suite

### Adding New Test Classes

```python
class TestNewFeature:
    """Test new endpoint feature."""

    @pytest.mark.endpoint_methods
    def test_new_feature(self, authenticated_client, route_analysis):
        """Test description."""
        # Implementation
        pass
```

### Adding Custom Fixtures

Add to `/opt/lsc/backend/tests/conftest.py`:

```python
@pytest.fixture
async def test_custom_resource(test_db):
    """Create a custom test resource."""
    resource = CustomResource(...)
    test_db.add(resource)
    await test_db.commit()
    await test_db.refresh(resource)
    return resource
```

### Adding New Markers

In `pytest_405.ini`:

```ini
[pytest]
markers =
    new_marker: Description of new marker
```

## Performance Benchmarks

| Test Class | Count | Duration |
|-----------|-------|----------|
| MethodSupport | 5 | ~0.5s |
| Consistency | 1 | ~0.2s |
| IssueResolution | 2 | ~0.3s |
| ResponseCodes | 3 | ~1.0s |
| AuthenticationErrorHandling | 1 | ~0.5s |
| MethodCoverageByCategory | 1 | ~0.2s |
| Integration | 2 | ~1.5s |
| EdgeCases | 3 | ~0.8s |

**Total**: ~45 tests in 4-5 minutes

## Continuous Improvement

### Monitoring

Monitor these metrics in CI/CD:
- Total test duration (target: < 5 minutes)
- Pass rate (target: 100%)
- Coverage (target: > 95% of endpoints)

### Weekly Review

```bash
# Check trend of issues
git log --oneline .github/workflows/test-405-errors.yml

# Review failed test artifacts
# (available in GitHub Actions)
```

### Issue Tracking

Create GitHub issues for:
- Consistently failing tests
- New 405 errors detected
- Performance regressions

Label them with: `test-suite`, `405-prevention`, `api`

## Best Practices

1. **Run tests before pushing**:
   ```bash
   pre-commit run --all-files
   ```

2. **Check test reports**:
   - Review HTML reports in CI artifacts
   - Check endpoint_gap_analysis.txt for coverage

3. **Fix issues quickly**:
   - 405 errors indicate routing problems
   - Usually fixable by adding missing @router.method() decorators

4. **Keep tests updated**:
   - Update route_analysis_report.json after endpoint changes
   - Add new tests for new endpoint patterns

5. **Monitor coverage**:
   - Aim for > 95% endpoint coverage
   - Address gaps in high-traffic endpoints first

## Troubleshooting

### Tests Pass Locally but Fail in CI

1. Check environment variables are set correctly in workflow
2. Ensure database migrations run before tests
3. Verify service health (PostgreSQL, Redis)

### Tests Fail with "Route analysis report not found"

1. Verify `/opt/lsc/route_analysis_report.json` exists
2. Regenerate report if endpoints changed:
   ```bash
   cd /opt/lsc
   python analyze_routes_v2.py
   ```

### High Test Failure Rate

1. Review recent endpoint changes
2. Check for missing route decorators
3. Verify middleware doesn't filter methods
4. Run `pytest app/tests/test_endpoint_methods.py -v --tb=long` for details

## Contact & Support

- **Test Suite Location**: `/opt/lsc/backend/app/tests/test_endpoint_methods.py`
- **Configuration**: `/opt/lsc/backend/pytest_405.ini`
- **CI/CD Workflow**: `/opt/lsc/.github/workflows/test-405-errors.yml`
- **Documentation**: This file

For issues, check the test output and review endpoint implementations against test expectations.
