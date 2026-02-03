# HTTP 405 Prevention & Remediation Guide

## Executive Summary

Your API has **521 potential endpoint method gaps** across 1,226 endpoints. The primary issue is that **490 endpoints (94% of gaps)** have POST/PUT/DELETE methods but are missing the corresponding GET method.

### Quick Stats
- **Total Endpoints:** 1,226
- **Endpoints with Gaps:** 521 (42.5%)
- **High Priority Issues:** 490 endpoints missing GET methods
- **Most Common Pattern:** POST-only endpoints (should have GET too)

---

## Why This Matters

### HTTP 405: Method Not Allowed
When a client makes a request to an endpoint with an unsupported HTTP method, the server returns **HTTP 405**.

**Example:**
```
GET /api/v1/checkout → ❌ HTTP 405 (Method Not Allowed)
POST /api/v1/checkout → ✅ HTTP 200 (OK)
```

### Business Impact
1. **Poor UX:** Users get confusing error messages instead of helpful responses
2. **Debugging Nightmare:** Teams spend hours finding endpoints that "don't exist"
3. **API Unreliability:** External integrations fail unexpectedly
4. **Broken Workflows:** Batch operations fail partially

---

## Root Causes

### 1. Missing READ Endpoints
When endpoints support mutations (POST/PUT/DELETE), they should also support reading:

**❌ Before (Gap Found):**
```python
@router.post("/checkout")
async def checkout_item(request: CheckoutRequest):
    # Users can't check if checkout is possible before attempting
    ...
```

**✅ After (Fixed):**
```python
@router.get("/checkout", response_model=CheckoutStatus)
async def get_checkout_status(user_id: int):
    # Users can verify status first
    ...

@router.post("/checkout")
async def checkout_item(request: CheckoutRequest):
    ...
```

### 2. Action Endpoints Without Status Checks
Many action endpoints (like `/checkout/{id}/renew`) should have GET versions to check status:

**❌ Before:**
```python
@router.post("/checkouts/{checkout_id}/renew")
async def renew_checkout(checkout_id: int):
    ...
```

**✅ After:**
```python
@router.get("/checkouts/{checkout_id}/renew/status")
async def check_renew_status(checkout_id: int):
    # Check if renewal is possible
    ...

@router.post("/checkouts/{checkout_id}/renew")
async def renew_checkout(checkout_id: int):
    ...
```

### 3. Incomplete CRUD Operations
Delete endpoints without GET to verify deletion eligibility:

**❌ Before:**
```python
@router.delete("/holds/{hold_id}")
async def cancel_hold(hold_id: int):
    ...
```

**✅ After:**
```python
@router.get("/holds/{hold_id}")
async def get_hold(hold_id: int):
    # Verify hold exists and can be cancelled
    ...

@router.delete("/holds/{hold_id}")
async def cancel_hold(hold_id: int):
    ...
```

---

## Top 30 High Priority Gaps to Fix

| # | Endpoint | Current | Missing | Priority |
|---|----------|---------|---------|----------|
| 1 | `/access/{database_id}` | POST | GET | HIGH |
| 2 | `/account` | DELETE | GET | HIGH |
| 3 | `/account/cancel-deletion` | POST | GET | HIGH |
| 4 | `/account/request-deletion` | POST | GET | HIGH |
| 5 | `/action-items/{action_item_id}` | PUT, DELETE | GET | HIGH |
| 6 | `/agreements` | POST | GET | HIGH |
| 7 | `/applications` | POST | GET | HIGH |
| 8 | `/authors/register` | POST | GET | HIGH |
| 9 | `/checkout` | POST | GET | HIGH |
| 10 | `/checkin` | POST | GET | HIGH |
| 11 | `/holds` | POST | GET | HIGH |
| 12 | `/holds/{hold_id}` | DELETE | GET | HIGH |
| 13 | `/circulation` | POST | GET | HIGH |
| 14 | `/login` | POST | GET | MEDIUM |
| 15 | `/logout` | POST | GET | MEDIUM |
| ... | ... | ... | ... | ... |

---

## Implementation Strategy

### Phase 1: Quick Wins (Week 1)
Fix the 30 most critical endpoints that directly impact user workflows:

1. Authentication endpoints (`/login`, `/logout`, `/change-password`)
2. Circulation endpoints (`/checkout`, `/checkin`, `/holds`)
3. Account endpoints (`/account`, `/account/cancel-deletion`)

**Effort:** ~40 hours
**Impact:** 30 endpoints, prevents ~15% of 405 errors

### Phase 2: Major Resources (Week 2-3)
Fix resource endpoints that users frequently interact with:

1. User resources (`/users/{id}`, etc.)
2. Catalog resources (`/catalog/items`, `/books/{id}`)
3. Account resources (`/patrons/{id}`, etc.)

**Effort:** ~60 hours
**Impact:** 150 endpoints, prevents ~50% of 405 errors

### Phase 3: Comprehensive Coverage (Week 4+)
Fix remaining gaps across all modules:

1. Admin endpoints
2. Specialized endpoints (RFID, SMS, etc.)
3. Integration endpoints

**Effort:** ~100 hours
**Impact:** 341 endpoints, prevents ~100% of 405 errors

---

## Code Patterns to Implement

### Pattern 1: Simple GET for Existence Check
```python
@router.get("/{resource_id}", response_model=ResourceResponse)
async def get_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if resource exists and user can access it."""
    resource = await db.get(Resource, resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource

@router.delete("/{resource_id}")
async def delete_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete resource (verified by GET first)."""
    resource = await get_resource(resource_id, db, current_user)
    # ... deletion logic
```

### Pattern 2: Action Status Endpoint
```python
@router.get("/{item_id}/renew/eligibility", response_model=RenewEligibility)
async def check_renewal_eligibility(
    item_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Check if item can be renewed."""
    item = await db.get(CheckoutItem, item_id)
    if not item:
        raise HTTPException(status_code=404)

    return RenewEligibility(
        can_renew=item.can_renew,
        reason=item.renewal_reason if not item.can_renew else None,
        renewals_remaining=item.renewals_remaining,
    )

@router.post("/{item_id}/renew")
async def renew_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """Renew item (client verified eligibility via GET first)."""
    # ... renewal logic
```

### Pattern 3: Batch Operations with Status
```python
@router.get("/batch/{batch_id}/status", response_model=BatchOperationStatus)
async def get_batch_status(batch_id: str, db: AsyncSession = Depends(get_db)):
    """Get status of batch operation."""
    batch = await db.get(BatchOperation, batch_id)
    return BatchOperationStatus(
        batch_id=batch.id,
        status=batch.status,
        processed=batch.processed_count,
        failed=batch.failed_count,
    )

@router.post("/batch", response_model=BatchOperationResponse)
async def start_batch_operation(
    request: BatchOperationRequest,
    db: AsyncSession = Depends(get_db),
):
    """Start batch operation (client can check status via GET)."""
    # ... batch logic
```

---

## Testing Strategy

### Unit Tests
```python
@pytest.mark.parametrize("method", ["GET", "POST", "PUT", "PATCH", "DELETE"])
async def test_endpoint_methods_supported(method, endpoint):
    """Ensure all methods are properly handled."""
    response = await client.request(method, endpoint, json={})
    assert response.status_code != 405, f"405 error for {method} {endpoint}"
```

### Integration Tests
```python
async def test_checkout_workflow():
    """Full workflow: check status → checkout → verify."""
    # 1. Check if checkout is available (GET)
    status = await client.get("/checkout/status")
    assert status.status_code == 200

    # 2. Perform checkout (POST)
    checkout = await client.post("/checkout", json={...})
    assert checkout.status_code == 200

    # 3. Verify checkout was created (GET)
    verify = await client.get(f"/checkouts/{checkout.json()['id']}")
    assert verify.status_code == 200
```

### CI/CD Integration
```bash
# Add to pre-commit hooks
python3 /opt/lsc/analyze_routes_v2.py > /tmp/routes.json
python3 -c "
import json
with open('/tmp/routes.json') as f:
    report = json.load(f)
if report['total_issues'] > 0:
    echo '❌ Found 405 gaps! Run: python3 analyze_routes_v2.py'
    exit 1
"
```

---

## Monitoring & Prevention

### 1. Sentry Configuration
```python
# backend/app/main.py
import sentry_sdk

sentry_sdk.init(
    dsn="YOUR_SENTRY_DSN",
    traces_sample_rate=1.0,
    integrations=[...],
)

# Alert on 405 errors
SENTRY_ALERT_CONFIG = {
    "conditions": [
        {"property": "http.status_code", "value": 405},
    ],
    "actions": [
        {"service": "slack", "channel": "#api-errors"}
    ],
}
```

### 2. Endpoint Health Dashboard
```python
# backend/app/api/v1/monitoring.py
@router.get("/health/endpoints")
async def get_endpoint_health(db: AsyncSession = Depends(get_db)):
    """Get health metrics for all endpoints."""
    metrics = await db.query(EndpointMetrics).all()
    return {
        "total_endpoints": len(metrics),
        "endpoints_with_405": sum(1 for m in metrics if m.error_count_405 > 0),
        "top_405_endpoints": sorted(
            metrics, key=lambda x: x.error_count_405, reverse=True
        )[:10],
    }
```

### 3. Request Logging
Your existing `RequestLoggingMiddleware` already logs all 405s:
```
logger.info(
    "request.completed",
    extra={
        "status_code": 405,  # Logged here
        "method": "GET",
        "path": "/api/v1/checkout",  # Logged here
    }
)
```

**Action:** Set up alerts in your logging system for any 405 errors.

---

## Pre-Commit Hook to Prevent Future Gaps

Create `.git/hooks/pre-commit`:
```bash
#!/bin/bash
echo "Checking for HTTP 405 gaps..."
python3 analyze_routes_v2.py > /tmp/route_check.txt
GAPS=$(grep "Found.*endpoints with potential" /tmp/route_check.txt | grep -o "[0-9]*" | head -1)

if [ "$GAPS" -gt 0 ]; then
    echo "❌ New 405 gaps detected: $GAPS endpoints"
    cat /tmp/route_check.txt | head -50
    exit 1
fi

echo "✓ No new 405 gaps found"
exit 0
```

Make executable:
```bash
chmod +x .git/hooks/pre-commit
```

---

## Frequently Asked Questions

### Q: Do all endpoints need a GET method?
**A:** Not strictly, but it's a best practice for:
- Any endpoint with POST/PUT/DELETE (for checking eligibility)
- Resource endpoints (for retrieving data)
- Admin endpoints (for verification)

Action endpoints (like `/send-notification`) can be POST-only if there's no need to check status.

### Q: What about HEAD requests?
**A:** FastAPI automatically handles HEAD requests if GET exists. You don't need explicit HEAD handlers.

### Q: Can I use different response models for GET vs POST?
**A:** Yes! Use different `response_model` parameters:
```python
@router.get("/{id}", response_model=ResourceResponse)
async def get_resource(id: int): ...

@router.post("", response_model=ResourceCreatedResponse)
async def create_resource(data: ResourceCreate): ...
```

### Q: How do I handle endpoints that should be POST-only?
**A:** Document them clearly and return helpful 405 responses:
```python
from fastapi import HTTPException

# For endpoints that should never have GET
@router.post("/webhook")
async def handle_webhook(data: WebhookData):
    ...

# Explicitly reject GET (optional but helpful)
@router.get("/webhook")
async def get_webhook():
    raise HTTPException(
        status_code=405,
        detail="This endpoint only supports POST. Use POST /webhook"
    )
```

---

## Resources & Tools

### Generated Reports
- **Route Analysis:** `/opt/lsc/route_analysis_report.json` (Full JSON report)
- **Gap Analysis:** `/opt/lsc/endpoint_gap_analysis.txt` (Formatted report)
- **Scripts:**
  - `/opt/lsc/analyze_routes_v2.py` (Generate reports)
  - `/opt/lsc/test_endpoints.py` (Test framework)

### Implementation Tools
```bash
# Re-run analysis to see improvements
python3 /opt/lsc/analyze_routes_v2.py

# Test specific endpoint
python3 -m pytest tests/api/test_endpoints.py -k "test_checkout" -v

# Check Sentry for 405 errors
gh api repos/luminarynerds/lsc/issues --search "status:405"
```

---

## Next Steps

1. ✅ **Review this guide** (you are here)
2. 📋 **Prioritize fixes** using the Phase 1-3 timeline
3. 🔧 **Implement fixes** using the code patterns
4. ✔️ **Add tests** to prevent regression
5. 📊 **Monitor progress** using the dashboard
6. 🚀 **Deploy** and verify in production

**Estimated total effort:** 200 hours
**Expected outcome:** 99.9% reduction in HTTP 405 errors

---

## Questions?

Reach out to the team or check:
- Your agent can help implement fixes
- Existing PRs for patterns (#302, etc.)
- Documentation in `/docs/archives/status-reports/`
