# HTTP 405 Error Monitoring and Alerting Setup

## Overview

This document describes the comprehensive HTTP 405 (Method Not Allowed) error monitoring system implemented in the LSC Library API. This system tracks, analyzes, and alerts on HTTP 405 errors in real-time.

## Why Monitor 405 Errors?

HTTP 405 errors indicate that a client is trying to use an HTTP method (GET, POST, DELETE, etc.) that is not supported by the target endpoint. These errors often indicate:

- **Client bugs**: SDK or client code using wrong HTTP method
- **API inconsistencies**: Endpoints missing expected methods
- **Route conflicts**: Multiple routes shadowing each other
- **Documentation gaps**: Documentation describing unavailable endpoints
- **Bruteforce attempts**: Automated tools scanning for endpoints

## Architecture

### Components

1. **RequestLoggingMiddleware** (`logging_middleware.py`)
   - Intercepts all HTTP requests
   - Records 405 errors with full context
   - Tracks errors in circular buffer (10,000 events max)
   - Sends alerts to Sentry when thresholds exceeded

2. **HTTP405Tracker** (`logging_middleware.py`)
   - In-memory circular buffer of 405 events
   - Tracks errors by endpoint and client IP
   - Calculates trends and patterns
   - Provides query interfaces

3. **HTTP405MonitoringService** (`services/http_405_monitoring_service.py`)
   - Analyzes 405 error patterns
   - Detects client behavior patterns
   - Generates remediation suggestions
   - Provides health metrics

4. **Monitoring API Endpoints** (`api/v1/monitoring.py`)
   - `/api/v1/admin/monitoring/http-405-metrics` - Complete metrics
   - `/api/v1/admin/monitoring/http-405-trend` - Trend analysis
   - `/api/v1/admin/monitoring/http-405-debug/{method}/{path}` - Debug context
   - `/api/v1/admin/monitoring/http-405-health` - System health

5. **Sentry Integration** (`core/monitoring.py`)
   - Captures 405 events as warnings
   - Routes critical alerts properly
   - Groups errors by endpoint
   - Tracks alert thresholds

## Alert Thresholds

The system uses tiered alert thresholds:

| Threshold | Errors/Hour | Severity | Action |
|-----------|------------|----------|--------|
| Low       | 20         | Blue     | Dashboard notification |
| Medium    | 50         | Yellow   | Alert to team |
| High      | 100        | Orange   | Page on-call engineer |
| Critical  | 150        | Red      | Immediate escalation |

Default alert threshold is **50 errors/hour** (High severity).

## Getting Started

### 1. Configuration

The 405 monitoring is enabled by default. Key environment variables:

```bash
# Already configured in main.py
SENTRY_DSN=https://your-key@sentry.io/project-id
SENTRY_ENVIRONMENT=production|staging|development
```

### 2. Accessing Metrics

#### Via API (Admin Only)

```bash
# Get complete metrics
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics

# Response:
{
  "summary": {
    "total_errors_24h": 42,
    "total_errors_1h": 3,
    "error_rate_per_hour": 1.75,
    "peak_hour": "2024-02-03 15:00",
    "unique_endpoints": 8,
    "unique_clients": 5
  },
  "alert_status": {
    "status": "ok",
    "severity": "low",
    "errors_last_hour": 3,
    "threshold": 50,
    "should_alert": false,
    "alert_message": "405 error rate normal"
  },
  "top_endpoints": [...],
  "problematic_clients": [...]
}
```

```bash
# Get trend data (hourly buckets)
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-trend?hours=24&bucket_minutes=60

# Response:
{
  "hours": 24,
  "bucket_minutes": 60,
  "buckets": [
    {"timestamp": "2024-02-02 00:00", "count": 5},
    {"timestamp": "2024-02-02 01:00", "count": 3},
    ...
  ]
}
```

```bash
# Get debugging context for specific endpoint
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  'https://api.littleschitt.com/api/v1/admin/monitoring/http-405-debug?method=POST&path=/api/v1/books/search'

# Response:
{
  "endpoint": "POST /api/v1/books/search",
  "error_count": 5,
  "first_occurrence": "2024-02-02T14:30:00Z",
  "last_occurrence": "2024-02-03T15:45:00Z",
  "client_ips": ["192.168.1.100", "10.0.0.5"],
  "user_agents": ["Mozilla/5.0..."],
  "user_ids_affected": [123, 456],
  "sample_errors": [...],
  "remediation_suggestions": [
    "Ensure POST is supported on /api/v1/books/search",
    "Check route analysis tool output for route conflicts",
    "Verify path parameters are correctly defined",
    "Verify CORS configuration includes POST method"
  ]
}
```

```bash
# Get 405 monitoring system health
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-health

# Response:
{
  "system_status": "operational",
  "events_tracked": 2453,
  "max_capacity": 10000,
  "capacity_utilization_percent": 24.53,
  "total_unique_endpoints": 156,
  "total_unique_clients": 89,
  "errors_24h": 42,
  "error_rate_per_hour": 1.75
}
```

### 3. Dashboard Integration

#### Sentry

The system automatically sends 405 errors to Sentry with proper tagging:

1. Go to your Sentry project
2. Create alerts for tag `alert_routing:http_405_errors`
3. Set up notification channels:
   - Slack channel
   - Email notifications
   - PagerDuty integration

#### Grafana

If using Prometheus for metrics, use these queries:

```promql
# Total 405 errors in last 24 hours
increase(http_requests_total{status="405"}[24h])

# 405 errors per minute
rate(http_requests_total{status="405"}[1m])

# 405 errors by endpoint
http_requests_total{status="405"} by (endpoint)

# 405 errors by client IP
http_requests_total{status="405"} by (client_ip)
```

#### DataDog

Custom metrics available:

- `lsc.http.405.total` - Total count of 405 errors
- `lsc.http.405.rate` - Rate of 405 errors
- `lsc.http.405.by_endpoint` - Errors grouped by endpoint
- `lsc.http.405.by_client` - Errors grouped by client IP

## Sentry Configuration

### Alert Rules

#### Rule 1: High 405 Error Rate

```
Condition: count() > 50 in last 1h
Severity: high
Actions: Send to Slack #engineering, Email
```

#### Rule 2: Critical 405 Error Rate

```
Condition: count() > 100 in last 1h
Severity: critical
Actions: Page on-call, Send to Slack #incidents, Email ops team
```

#### Rule 3: Sustained 405 Errors

```
Condition: count() > 20 in last 1h, repeated 4 times
Severity: medium
Actions: Send to Slack #engineering
```

### Setting Up in Sentry

1. Navigate to **Alerts** → **Create Alert Rule**
2. Choose **Issues** or **Metric Alert**
3. Configure conditions:
   ```
   IF: tag:http_status equals 405
   AND: count() is greater than 50
   FOR: 1 hour
   ```
4. Add actions:
   - Send message to Slack channel
   - Send email notification
   - Trigger PagerDuty incident (if critical)

### Custom Fingerprinting

The system automatically groups 405 errors by endpoint using custom fingerprints:

```python
# In core/monitoring.py _before_send_sentry()
event["fingerprint"] = ["http_405", endpoint]
```

This ensures that all 405 errors on the same endpoint are grouped together in Sentry.

## Client Behavior Pattern Detection

The system detects suspicious client patterns:

### 1. Automated Client

```
Pattern: 20+ errors, single user agent
Interpretation: Likely a bot or automated client
Action: Check for bruteforce attempts, consider rate limiting
```

### 2. Endpoint Enumeration

```
Pattern: 10+ errors, 50%+ unique endpoints
Interpretation: Client scanning for available endpoints
Action: Review security logs, check for unauthorized access attempts
```

### 3. Rapid-Fire Requests

```
Pattern: 3+ errors within 60 seconds
Interpretation: Client making rapid repeated requests
Action: Check for network issues, race conditions, or misconfigured retry logic
```

### 4. Normal Client Behavior

```
Pattern: <3 errors, normal user agent, single endpoint
Interpretation: Expected user-facing client behavior
Action: No special action needed, likely app bug on client side
```

## Debugging 405 Errors

### Step 1: Identify the Endpoint

Use the monitoring dashboard to find which endpoint is returning 405:

```bash
curl https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
# Look at "top_endpoints" section
```

### Step 2: Check Route Definition

Verify the endpoint is properly defined in its router:

```bash
# Search for the endpoint in routers
grep -r "def.*your_endpoint" backend/app/api/v1/*.py
```

### Step 3: Verify HTTP Method Support

Check that the HTTP method is actually implemented:

```python
# router.py
@router.post("/your-endpoint")  # This should match client's method
async def your_endpoint():
    return {"data": "value"}
```

### Step 4: Check Route Registration

Verify the router is included in main.py:

```bash
grep -n "include_router.*your_router" backend/app/main.py
```

### Step 5: Review CORS Configuration

Ensure the method is allowed in CORS settings:

```python
# In main.py
app.add_middleware(
    CORSMiddleware,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],  # Include your method
    ...
)
```

### Step 6: Run Route Analysis Tool

Use the included route analysis script:

```bash
cd /opt/lsc
python analyze_routes.py

# Output shows all registered routes:
# GET    /api/v1/books
# POST   /api/v1/books
# DELETE /api/v1/books/{id}
# etc.
```

## Pre-commit Hook Integration

The system includes a pre-commit hook that runs route analysis before commits:

```bash
git commit -m "Add new endpoint"

# Hook runs:
# 1. Route analysis to detect new gaps
# 2. CORS configuration verification
# 3. Frontend accessibility tests

# Output:
# 🔍 Analyzing backend routes for 405 error risks...
# 📊 Running route analysis to detect potential 405 gaps...
# ✅ Route analysis passed - no new endpoint gaps detected
# ✅ All pre-commit checks passed!
```

If route analysis fails:

```bash
# Fix the issues manually
python analyze_routes.py --fix-gaps

# Or try committing again
git commit -m "..."
```

## Monitoring Checklist

### Daily

- [ ] Check Sentry for new 405 errors
- [ ] Review top endpoints and clients in dashboard
- [ ] Verify no critical alerts are firing

### Weekly

- [ ] Analyze trends to identify patterns
- [ ] Review remediation suggestions
- [ ] Check for sustained 405 issues
- [ ] Verify pre-commit hook is running

### Monthly

- [ ] Review alert thresholds and adjust if needed
- [ ] Analyze client patterns for security issues
- [ ] Update endpoint documentation
- [ ] Review and close resolved issues

## Common Issues and Solutions

### Issue: High 405 Rate After Deployment

**Cause**: Missing route registration or HTTP method mismatch

**Solution**:
1. Check recent changes to `main.py`
2. Run `python analyze_routes.py`
3. Verify router includes all required methods
4. Rollback if necessary

### Issue: Specific Client Getting Many 405s

**Cause**: Client using old API version or wrong endpoint

**Solution**:
1. Check client IP and user agent
2. Review client library/SDK version
3. Check API documentation for accuracy
4. Contact client if external

### Issue: Multiple Endpoints Getting 405s

**Cause**: CORS configuration issue or middleware blocking

**Solution**:
1. Check CORS allow_methods in main.py
2. Verify middleware isn't filtering requests
3. Check prefix configuration for routers
4. Run full route analysis

### Issue: Monitoring System at Capacity

**Cause**: Too many 405 errors filling the 10k event buffer

**Solution**:
1. Increase `MAX_EVENTS` in HTTP405Tracker (requires restart)
2. Reduce error source (fix the underlying issue)
3. Archive old data to database if long-term storage needed

## Performance Considerations

- **Memory**: Circular buffer uses ~50KB per 1000 events (500MB max)
- **CPU**: Pattern detection is O(n) where n is events in time window
- **Response Time**: Monitoring API responses <100ms typically
- **Sentry Integration**: Minimal overhead, sampled per Sentry config

## Security

- All monitoring endpoints require admin authentication
- Sensitive data (passwords, tokens) are never logged
- Client IPs are logged for pattern detection
- User IDs only logged if available in request context

## Troubleshooting

### Check if 405 tracking is enabled

```bash
# Test endpoint
curl -X POST https://api.littleschitt.com/api/v1/admin/monitoring/http-405-test
# Should get 405 response

# Check if tracked
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
# Should see recent errors
```

### Verify Sentry integration

```bash
# Check if Sentry DSN is configured
grep SENTRY_DSN .env

# Check Sentry logs
# Go to: https://sentry.io/organizations/your-org/issues/
# Filter: tag:http_status = 405
```

### Check pre-commit hook

```bash
# Verify hook is executable
ls -la .husky/pre-commit
# Should show: -rwxr-xr-x

# Test hook manually
./.husky/pre-commit

# Should see route analysis output
```

## Next Steps

1. **Set up Sentry alerts** - Configure notification channels
2. **Create dashboard** - Use provided Grafana/DataDog configs
3. **Train team** - Share monitoring endpoints and dashboard
4. **Set thresholds** - Adjust alert thresholds for your environment
5. **Monitor** - Check dashboard daily for first week

## References

- Sentry Documentation: https://docs.sentry.io/
- Grafana Alerting: https://grafana.com/docs/grafana/latest/alerting/
- HTTP 405: https://httpwg.org/specs/rfc7231.html#status.405
- FastAPI Routing: https://fastapi.tiangolo.com/tutorial/first-steps/
