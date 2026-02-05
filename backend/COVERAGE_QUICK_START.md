# Coverage Quick Start Guide

## TL;DR

**Global coverage: 85% minimum**
**Critical modules: 90-95% minimum**

## Run Coverage Checks

```bash
# Run tests with coverage (enforces 85% global threshold)
pytest --cov=app --cov-report=term-missing --cov-report=html --cov-fail-under=85

# Check critical module thresholds (90-95%)
pytest --cov=app --cov-report=json --cov-report=term-missing
python scripts/check_coverage_thresholds.py
```

## View Coverage Report

```bash
# Terminal output
pytest --cov=app --cov-report=term-missing

# HTML report (detailed)
pytest --cov=app --cov-report=html
open htmlcov/index.html
```

## Critical Modules (Higher Thresholds)

### 95% Coverage Required
- Authentication & authorization (`auth.py`, `security.py`, `authorization.py`)
- Privacy & data protection (`privacy.py`, `privacy_audit.py`)

### 90% Coverage Required
- Fine management services
- Payment processing (Stripe, payouts)
- Tax compliance & reporting
- Consortium billing
- Patron account security (suspension, recovery)

## Full Documentation

See `/opt/lsc/backend/COVERAGE_POLICY.md` for complete details.

## Configuration

All coverage settings are in `/opt/lsc/backend/pyproject.toml`:
- `[tool.pytest.ini_options]` - Global 85% threshold
- `[tool.coverage.report]` - Critical module documentation
