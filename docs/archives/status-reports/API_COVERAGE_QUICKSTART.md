# API Coverage Quickstart Guide

## TL;DR - Critical Findings

**Coverage: 2.24%** (9 of 400 endpoints connected)

### 🔴 4 Critical Blockers (Fix First)
```
POST /api/v1/auth/refresh-token    → Not implemented (users get logged out)
GET  /api/v1/catalog/search         → Not implemented (search broken)
POST /api/v1/circulation/renew      → Not implemented (can't renew items)
POST /api/v1/circulation/returns    → Not implemented (can't return items)
```

### ⚠️ 33 Missing Backend Endpoints
Frontend calls them, backend doesn't have them. See `/opt/lsc/CRITICAL_FINDINGS.txt` for full list with line numbers.

### 📊 392 Orphaned Backend Endpoints (97.76%)
Backend has them, frontend never calls them. May be unused/dead code.

---

## 3 Ways to Check API Coverage

### 1. Static Analysis (Fastest)
```bash
/opt/lsc/scripts/check-api-coverage.py
/opt/lsc/scripts/check-api-coverage.py --html  # Generate HTML report
/opt/lsc/scripts/check-api-coverage.py --help  # See all options
```

**What it does:** Scans code files, compares backend routes vs frontend API calls
**Output:** Console table + JSON + optional HTML report
**Location:** `/opt/lsc/coverage-report.json` and `/opt/lsc/coverage-report.html`

### 2. Runtime Monitoring (Live Traffic)
```bash
# Already enabled by default (ENABLE_ENDPOINT_TRACKING=true)

# View stats (requires admin token)
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:8000/api/v1/admin/endpoint-stats/summary

# Full stats
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:8000/api/v1/admin/endpoint-stats
```

**What it does:** Tracks actual API calls in production/dev
**Endpoints:**
- `GET /api/v1/admin/endpoint-stats/summary` - Quick overview
- `GET /api/v1/admin/endpoint-stats` - Full details
- `POST /api/v1/admin/endpoint-stats/clear` - Reset stats

**Disable:** Set `ENABLE_ENDPOINT_TRACKING=false` in `.env`

### 3. E2E Testing (UI Workflows)
```bash
cd /opt/lsc/frontend
npm run test:api-coverage           # Run coverage tests
cat e2e-api-coverage.json           # View results
```

**What it does:** Exercises UI workflows, tracks which APIs get called
**Output:** Console summary + `e2e-api-coverage.json`

---

## Quick Commands

```bash
# Check coverage now
/opt/lsc/scripts/check-api-coverage.py

# Run E2E coverage tests
cd /opt/lsc/frontend && npm run test:api-coverage

# View runtime stats (requires admin auth)
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/v1/admin/endpoint-stats/summary

# View critical issues
cat /opt/lsc/CRITICAL_FINDINGS.txt

# View machine-readable gaps
cat /opt/lsc/coverage-gaps.json
```

---

## Files You Need

**Analysis Results:**
- `/opt/lsc/CRITICAL_FINDINGS.txt` - Issues with line numbers
- `/opt/lsc/coverage-gaps.json` - Machine-readable data

**Working Tools:**
- `/opt/lsc/scripts/check-api-coverage.py` - Coverage scanner
- `/opt/lsc/backend/app/middleware/endpoint_tracker.py` - Runtime tracking
- `/opt/lsc/frontend/e2e/api-coverage.spec.ts` - E2E tests

**Inventory Data:**
- `/opt/lsc/backend-endpoints.json` - All 400 backend endpoints
- `/opt/lsc/frontend-api-calls.json` - All 226 frontend calls

---

## Fix Priority

**Week 1:** Fix 4 critical blockers (10-20 hrs)
**Week 2:** Implement 33 missing endpoints (16+ hrs)
**Week 3:** Review 392 orphaned endpoints, remove dead code

---

## CI/CD Integration

```yaml
# .github/workflows/api-coverage.yml (already created)
- run: /opt/lsc/scripts/check-api-coverage.py --threshold 80
```

The tool exits with code 1 if coverage is below threshold, blocking deployment.

---

## Runtime Monitoring Details

**Middleware:** `/opt/lsc/backend/app/middleware/endpoint_tracker.py`
**Admin API:** `/opt/lsc/backend/app/api/v1/admin.py`
**Config:** Set `ENABLE_ENDPOINT_TRACKING=true` in `/opt/lsc/backend/.env`

**Performance:** <1ms overhead per request (async, non-blocking)
**Security:** Admin-only access, no sensitive data stored

**Stats Format:**
```json
{
  "enabled": true,
  "total_endpoints": 45,
  "total_requests": 1245,
  "most_accessed": [
    {"endpoint": "GET /api/v1/books", "hit_count": 892}
  ],
  "status_code_distribution": {"200": 1200, "400": 10}
}
```

---

## Need Help?

```bash
/opt/lsc/scripts/check-api-coverage.py --help
```

That's it. Everything you need is in this file.
