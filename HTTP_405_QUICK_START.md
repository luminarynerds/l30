# HTTP 405 Test Suite - Quick Start Guide

## What Is This?

A test suite that prevents HTTP 405 (Method Not Allowed) errors by systematically testing all 1,226 endpoints in the LSC Library System.

## 5-Minute Setup

### 1. Verify Setup

```bash
# Navigate to backend
cd /opt/lsc/backend

# Verify test file exists
ls -la app/tests/test_endpoint_methods.py

# Verify configuration exists
ls -la pytest_405.ini
```

### 2. Install Test Dependencies

```bash
# Install dev dependencies (if not already done)
pip install -e ".[dev]"

# Install optional test enhancements
pip install pytest-timeout pytest-html pytest-xdist
```

### 3. Setup Database (One-time)

```bash
# Navigate to backend
cd /opt/lsc/backend

# Run migrations
alembic upgrade head

# Or use the test database URL
export TEST_DATABASE_URL="postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
alembic upgrade head
```

## Running Tests

### Option 1: Simple Run (Recommended)

```bash
cd /opt/lsc/backend

# Run all 405 tests
pytest app/tests/test_endpoint_methods.py -v

# Expected: 45+ tests, should complete in 2-5 minutes
```

### Option 2: With Configuration File

```bash
cd /opt/lsc/backend

# Use pytest_405.ini configuration
pytest -c pytest_405.ini app/tests/test_endpoint_methods.py -v
```

### Option 3: Specific Tests

```bash
# Test only method support
pytest app/tests/test_endpoint_methods.py::TestEndpointMethodSupport -v

# Test only error handling
pytest app/tests/test_endpoint_methods.py::TestEdgeCases -v
```

## Expected Output

### Success

```
===== test session starts =====
...
app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_common_http_methods_availability[GET] PASSED
app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_common_http_methods_availability[POST] PASSED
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
```

### Analysis Report

The test run generates: `/opt/lsc/endpoint_gap_analysis.txt`

Contains a detailed report of:
- Total endpoints and issues
- Method distribution
- Top identified problems

## Common Commands

```bash
# Verbose output
pytest app/tests/test_endpoint_methods.py -vv

# Show what's being tested
pytest app/tests/test_endpoint_methods.py -v --tb=short

# Stop on first failure
pytest app/tests/test_endpoint_methods.py -x -v

# Generate HTML report
pytest app/tests/test_endpoint_methods.py --html=report.html --self-contained-html

# Run specific test
pytest app/tests/test_endpoint_methods.py::TestEndpointMethodSupport::test_get_endpoints_return_data_or_not_found -v

# Parallel execution (requires pytest-xdist)
pytest app/tests/test_endpoint_methods.py -n auto -v
```

## Database Setup (If Needed)

### Option 1: Using PostgreSQL

```bash
# Create test database
createdb -U lsc lsc_test

# Run migrations
cd /opt/lsc/backend
alembic upgrade head
```

### Option 2: Using Docker

```bash
# Start PostgreSQL container
docker run -d \
  -e POSTGRES_USER=lsc \
  -e POSTGRES_PASSWORD=lsc_dev_pwd \
  -e POSTGRES_DB=lsc_test \
  -p 5432:5432 \
  postgres:15-alpine

# Wait for it to be ready
sleep 5

# Run migrations
cd /opt/lsc/backend
alembic upgrade head
```

## Integration with Git

### Enable Pre-commit Hook

```bash
# Make hook executable
chmod +x .husky/pre-commit-405

# Configure git to use hooks
git config core.hooksPath .husky

# Now tests run before each commit
git commit -m "Your message"  # Tests will run automatically
```

## Integration with CI/CD

### GitHub Actions

The workflow is automatically set up at:
- `.github/workflows/test-405-errors.yml`

It runs on:
- Every push to main/develop/staging
- Every pull request
- Daily at 2 AM UTC

### View Workflow Results

1. Go to GitHub repo
2. Click "Actions" tab
3. Select "Test HTTP 405 Error Prevention"
4. Click on a workflow run to see details

## Troubleshooting

### "ModuleNotFoundError: No module named 'app'"

```bash
# Set PYTHONPATH
export PYTHONPATH=/opt/lsc/backend:$PYTHONPATH

# Or run from backend directory
cd /opt/lsc/backend
pytest app/tests/test_endpoint_methods.py -v
```

### "Connection refused" (PostgreSQL)

```bash
# Check if PostgreSQL is running
psql -U lsc -d lsc_test -c "SELECT 1"

# Or start it
sudo service postgresql start
```

### "Route analysis report not found"

```bash
# Verify file exists
ls -la /opt/lsc/route_analysis_report.json

# If missing, regenerate it
cd /opt/lsc
python analyze_routes_v2.py
```

### Tests timeout

```bash
# Increase timeout
pytest app/tests/test_endpoint_methods.py --timeout=600 -v
```

## File Locations

| File | Location | Purpose |
|------|----------|---------|
| Main test file | `/opt/lsc/backend/app/tests/test_endpoint_methods.py` | Contains all 405 tests |
| Pytest config | `/opt/lsc/backend/pytest_405.ini` | Test configuration |
| Route analysis | `/opt/lsc/route_analysis_report.json` | Endpoint metadata |
| Gap analysis | `/opt/lsc/endpoint_gap_analysis.txt` | Generated test report |
| CI/CD workflow | `/opt/lsc/.github/workflows/test-405-errors.yml` | GitHub Actions setup |
| Pre-commit hook | `/opt/lsc/.husky/pre-commit-405` | Git hook integration |
| Full docs | `/opt/lsc/HTTP_405_TEST_SUITE.md` | Complete documentation |

## Next Steps

1. **Run the tests**: `pytest app/tests/test_endpoint_methods.py -v`
2. **Review the report**: Check `/opt/lsc/endpoint_gap_analysis.txt`
3. **Enable pre-commit**: `chmod +x .husky/pre-commit-405`
4. **Check CI/CD**: Visit GitHub Actions tab
5. **Read full docs**: See `/opt/lsc/HTTP_405_TEST_SUITE.md`

## Key Metrics

| Metric | Target | Current |
|--------|--------|---------|
| Total Endpoints | 1,226 | ✓ |
| Test Count | 45+ | ✓ |
| Test Duration | < 5 min | ✓ |
| Pass Rate | 100% | Measure |
| Coverage | > 95% | Measure |

## Success Criteria

Tests pass when:
- ✓ No endpoint returns 405 for supported methods
- ✓ Invalid requests return 400/422/404, not 405
- ✓ All 45+ test cases pass
- ✓ Test duration < 5 minutes
- ✓ Gap analysis report generated

## Example: Running Tests for the First Time

```bash
# 1. Navigate to backend
cd /opt/lsc/backend

# 2. Install dependencies (if needed)
pip install -e ".[dev]" pytest-timeout

# 3. Ensure database is ready
alembic upgrade head

# 4. Run tests
pytest app/tests/test_endpoint_methods.py -v

# 5. Review results
cat endpoint_gap_analysis.txt

# 6. Enable pre-commit hook for future commits
chmod +x ../.husky/pre-commit-405
git config core.hooksPath ../.husky
```

That's it! The test suite is now running.

For more details, see: `/opt/lsc/HTTP_405_TEST_SUITE.md`
