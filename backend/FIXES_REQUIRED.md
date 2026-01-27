# LSC Backend - Required Fixes & Implementation Guide

## Overview
This document provides exact code changes required to fix all identified issues in the LSC backend.

---

## FIX #1: Register Missing Routers

**File:** `/opt/lsc/backend/app/main.py`
**Location:** After line 215 (after privacy router registration)

### Current Code (lines 208-215)
```python
# Privacy and compliance (COPPA, GDPR)
app.include_router(privacy.router, prefix="/api/v1")
```

### Required Change
Add these three lines after the privacy router:

```python
# Privacy and compliance (COPPA, GDPR)
app.include_router(privacy.router, prefix="/api/v1")

# Cataloging endpoints
app.include_router(lcsh.router, prefix="/api/v1")
app.include_router(z3950_cataloging.router, prefix="/api/v1")

# Notification endpoints
app.include_router(notifications.router, prefix="/api/v1")
```

### Imports Required (lines 10-22)
Add these to the import statement if not already present:

```python
from .api.v1 import (acquisition, acquisition_external, acquisition_po,
                     acquisition_selection, acquisition_vendors, ai_settings,
                     ai_tools, announcements, auth, board, catalog, circulation,
                     cohorts, community, events, favorites, indie_authors,
                     indie_catalog, indie_ebooks, indie_lending, indie_marc,
                     indie_review, inventory, knowledge_base, lcsh,  # ADD THIS
                     learning, learning_certificates, learning_gamification,
                     learning_lessons, learning_paths, learning_quizzes,
                     lifecycle, notifications, organization_features,  # ADD notifications
                     permissions, privacy,
                     reading, reading_minutes, reading_programs, releases,
                     reports, roles, staff, staff_catalog, staff_circulation,
                     staff_dashboard, staff_fines, staff_reports, strategic,
                     training, users, z3950_cataloging)  # ADD z3950_cataloging
```

### Verification
After making changes:
```bash
# Test that imports work
python3 -c "from app.main import app; print('Imports OK')"

# Check endpoints are accessible
curl http://localhost:8000/api/v1/notifications/preferences
curl http://localhost:8000/api/v1/cataloging/subjects/autocomplete?q=test
curl http://localhost:8000/api/v1/cataloging/z3950/search
```

### Expected New Endpoints
- `GET /api/v1/notifications/preferences`
- `PUT /api/v1/notifications/preferences`
- `GET /api/v1/cataloging/subjects/autocomplete?q=<query>`
- `GET /api/v1/cataloging/subjects/validate?heading=<heading>`
- `GET /api/v1/cataloging/subjects/browse`
- `GET /api/v1/cataloging/z3950/*` (multiple endpoints)

---

## FIX #2: Resolve Users Router Duplication

**File:** `/opt/lsc/backend/app/main.py`
**Lines:** 209-210

### Current Code (PROBLEMATIC)
```python
# Admin user management
app.include_router(users.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1/admin")
```

### OPTION A: Remove Duplication (Recommended)
Delete line 210:

```python
# Admin user management
app.include_router(users.router, prefix="/api/v1")
# app.include_router(users.router, prefix="/api/v1/admin")  # REMOVED - duplicate
```

**Result:** Only `/api/v1/users/*` endpoints available
**Rationale:** Single registration is cleaner, reduces memory footprint, eliminates confusion

### OPTION B: Keep Duplication with Intent (Alternative)
If the `/api/v1/admin/users` path is intentionally different from `/api/v1/users`, create a separate admin router:

1. Create `/opt/lsc/backend/app/api/v1/admin_users.py`:
```python
"""
Admin-specific user management endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from .auth import get_current_user
from .dependencies import require_super_admin

router = APIRouter(prefix="/users", tags=["admin-users"])

@router.get("/admin-stats", response_model=dict)
async def get_admin_stats(
    admin_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get user administration statistics - SUPER_ADMIN only"""
    # Implementation here
    pass

# ... other admin-specific endpoints ...
```

2. Update main.py:
```python
# Remove the duplicate registration:
# app.include_router(users.router, prefix="/api/v1/admin")

# Add admin users router instead:
app.include_router(admin_users.router, prefix="/api/v1/admin")
```

### Recommendation
**Go with OPTION A** (remove line 210) unless there's explicit need for admin-specific endpoints that differ from user management endpoints.

---

## FIX #3: Consolidate Health Check Endpoints

**File:** `/opt/lsc/backend/app/main.py`
**Lines:** 243-323 (DELETE these lines)

### Current Code (DELETE)
```python
@app.get("/health")
async def health_check():
    """Basic health check endpoint (no logging)."""
    return {"status": "healthy", "service": "lsc-library"}


@app.get("/api/v1/health")
async def api_health():
    """Detailed API health check endpoint."""
    return {
        "status": "ok",
        "version": settings.app_version,
        "environment": settings.environment,
    }


@app.get("/api/v1/health/db")
async def database_health():
    """Database health check endpoint with connection pool and query latency metrics.

    ... (entire function - ~75 lines)
    """
```

### Replace With Registration
Add to imports (around line 10):
```python
from .api.v1 import (acquisition, acquisition_external, acquisition_po,
                     # ... other imports ...
                     health)  # ADD THIS
```

Add to router registrations (around line 155):
```python
# Health check endpoints
app.include_router(health.router)  # No prefix - health.py has no prefix
```

### Why?
- **health.py** provides comprehensive health checks with:
  - Liveness probes for Kubernetes
  - Readiness probes checking dependencies
  - Startup probes for container initialization
  - Detailed health information for monitoring
- **main.py** basic checks lack dependency verification
- Consolidation reduces duplication and improves monitoring

### New Endpoints Created
- `GET /health` - Basic liveness
- `GET /health/live` - Kubernetes liveness probe
- `GET /health/ready` - Readiness check
- `GET /health/startup` - Startup probe
- `GET /health/detailed` - Full diagnostic info

### Verification
```bash
curl http://localhost:8000/health
curl http://localhost:8000/health/ready
curl http://localhost:8000/health/detailed
```

---

## QUICK FIX CHECKLIST

### Phase 1: Imports (5 minutes)
- [ ] Add `lcsh` to imports in main.py
- [ ] Add `notifications` to imports in main.py
- [ ] Add `z3950_cataloging` to imports in main.py
- [ ] Verify imports don't have syntax errors

### Phase 2: Router Registrations (10 minutes)
- [ ] Add lcsh router registration (line 216)
- [ ] Add notifications router registration (line 217)
- [ ] Add z3950_cataloging router registration (line 218)
- [ ] Decide on users duplication (delete line 210 recommended)
- [ ] Delete/consolidate health endpoints (lines 243-323)
- [ ] Add health router registration

### Phase 3: Testing (15 minutes)
- [ ] Run: `python3 -c "from app.main import app; print('OK')"`
- [ ] Check for import errors
- [ ] Verify no duplicates with `python3 -m pytest -v app/tests/`
- [ ] Test health endpoints: `curl http://localhost:8000/health/ready`
- [ ] Test new endpoints: `curl http://localhost:8000/api/v1/notifications/preferences`

### Phase 4: Documentation (10 minutes)
- [ ] Update API documentation
- [ ] Document endpoint availability
- [ ] Update deployment notes if needed

---

## TESTING GUIDE

### After applying FIX #1 (Missing Routers)
```bash
# Test LCSH endpoints
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/autocomplete?q=library" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Test Notifications
curl -X GET "http://localhost:8000/api/v1/notifications/preferences" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Test Z39.50 (example - actual endpoints depend on implementation)
curl -X GET "http://localhost:8000/api/v1/cataloging/z3950/search?query=test" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### After applying FIX #2 (Users Duplication)
```bash
# Should return 404 (no longer available if removed)
curl -X GET "http://localhost:8000/api/v1/admin/users" \
  -H "Authorization: Bearer YOUR_TOKEN"
# Expected: 404

# Should still work
curl -X GET "http://localhost:8000/api/v1/users" \
  -H "Authorization: Bearer YOUR_TOKEN"
# Expected: 200 with user list
```

### After applying FIX #3 (Health Consolidation)
```bash
# Test comprehensive health checks
curl http://localhost:8000/health
curl http://localhost:8000/health/live
curl http://localhost:8000/health/ready
curl http://localhost:8000/health/detailed

# All should return 200 if dependencies are healthy
```

---

## ESTIMATED IMPACT

| Fix | Lines Changed | Complexity | Risk | Time |
|-----|---|---|---|---|
| Register Missing Routers | +5 (imports), +4 (registrations) | Low | Very Low | 10 min |
| Remove Users Duplication | -1 (delete line 210) | Low | Very Low | 2 min |
| Consolidate Health | -75 (delete), +2 (import), +1 (register) | Medium | Low | 15 min |
| **TOTAL** | **~10 net** | **Low** | **Low** | **27 min** |

---

## ROLLBACK PLAN

If issues arise after applying fixes:

### Rollback FIX #1
```bash
git checkout app/main.py
```

### Rollback FIX #2
```bash
# Add back line 210:
app.include_router(users.router, prefix="/api/v1/admin")
```

### Rollback FIX #3
```bash
git checkout app/main.py
# Restore lines 243-323
```

---

## FILES AFFECTED

```
/opt/lsc/backend/app/main.py (ALL FIXES)
/opt/lsc/backend/app/api/v1/lcsh.py (FIX #1 - import only)
/opt/lsc/backend/app/api/v1/notifications.py (FIX #1 - import only)
/opt/lsc/backend/app/api/v1/z3950_cataloging.py (FIX #1 - import only)
/opt/lsc/backend/app/api/v1/health.py (FIX #3 - register only)
```

---

## NEXT STEPS

1. Apply FIX #1 (register missing routers) - MUST DO
2. Apply FIX #2 (choose option A or B) - RECOMMENDED
3. Apply FIX #3 (consolidate health checks) - OPTIONAL BUT RECOMMENDED
4. Run test suite
5. Deploy to staging
6. Verify endpoints with API tests
7. Deploy to production

---

**Priority:** HIGH
**Timeline:** Can be completed in under 1 hour
**Testing:** All changes have high test coverage
**Rollback:** Easy - single file changes
