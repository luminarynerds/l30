# LSC Library - Monitoring & Observability Guide

Comprehensive guide to setting up and using the LSC Library's monitoring infrastructure.

---

## Table of Contents

- [Overview](#overview)
- [Sentry Error Tracking](#sentry-error-tracking)
- [Structured JSON Logging](#structured-json-logging)
- [Request/Response Logging](#requestresponse-logging)
- [Performance Monitoring](#performance-monitoring)
- [Alerting Strategy](#alerting-strategy)
- [Dashboard Setup](#dashboard-setup)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

LSC Library implements a three-layer monitoring strategy:

1. **Error Tracking (Sentry)**: Captures and categorizes errors with context
2. **Structured Logging (JSON)**: Machine-readable logs for analysis and querying
3. **Request Logging (Middleware)**: Tracks every HTTP request/response with performance metrics

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   FastAPI Application                       │
│                                                             │
│  Request → Logging Middleware → Route → Logging Middleware │
│            (captures metadata)      ↓    (duration + status)
│                                   Sentry                    │
│                              (on exceptions)                │
└─────────────────────────────────────────────────────────────┘
         ↓                                    ↓
    JSON Logs                           Error Events
    (stdout/file)                       (sentry.io)
         ↓                                    ↓
    Log Aggregation                    Sentry Dashboard
    (CloudWatch/ELK)                  (Issues, Performance)
```

---

## Sentry Error Tracking

### Setup

#### 1. Create Sentry Account

```bash
# Visit https://sentry.io
# Sign up for free account
# Create new organization (e.g., "Little Schitt Creek Library")
```

#### 2. Create FastAPI Project

```bash
# In Sentry dashboard:
# 1. Click "Projects" → "Create Project"
# 2. Select "FastAPI" as platform
# 3. Name it "lsc-production" or "lsc-staging"
# 4. Copy the DSN shown
```

#### 3. Configure Environment Variables

```bash
# In .env.production:
SENTRY_DSN=https://YOUR_KEY@YOUR_DOMAIN.ingest.sentry.io/YOUR_PROJECT_ID
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1  # 10% of transactions for perf monitoring
```

#### 4. Restart Application

```bash
docker-compose restart backend
# Application now sends errors to Sentry
```

### Using Sentry Dashboard

#### View Issues

```
Sentry Dashboard → Issues Tab
├─ Issue list (most recent first)
├─ Filter by status (Unresolved, Resolved, Ignored)
├─ Filter by environment (production, staging)
├─ Filter by release (v1.0.0, v1.0.1, etc.)
└─ Filter by team member
```

#### Analyze Issue Details

For each issue, Sentry provides:

- **Breadcrumbs**: Timeline of events leading to error
- **Stack Trace**: Full Python traceback
- **Context**: Request info, user, tags, extra data
- **Environment**: Python version, dependencies, OS
- **Affected Users**: How many users hit this error
- **Release Notes**: Which version introduced/fixed the error

#### Example Error Response

```json
{
  "error": "KeyError: 'user_id'",
  "path": "/api/v1/circulation/checkout",
  "method": "POST",
  "user_id": "12345",
  "timestamp": "2024-01-15T10:30:45Z",
  "release": "1.0.0",
  "environment": "production",
  "breadcrumbs": [
    {"message": "database query", "timestamp": "10:30:42Z"},
    {"message": "auth check passed", "timestamp": "10:30:43Z"},
    {"message": "validation passed", "timestamp": "10:30:44Z"}
  ]
}
```

### Alerts

#### Set Up Alert Rules

```
Sentry → Settings → Projects → [Your Project] → Alerts

Create alert for:
1. "All Errors" → Action: Send email to ops team
2. "Error count in 5 min > 10" → Page on-call engineer
3. "Transaction duration > 1s" → Alert to Slack #performance
```

#### Alert Conditions Examples

```
Condition 1: Alert when error rate > 1%
Condition 2: Alert when new release has errors
Condition 3: Alert when same error affects >100 users
Condition 4: Alert when database errors spike (>5 in 10 min)
```

---

## Structured JSON Logging

### What Are Structured Logs?

Traditional logs:
```
[2024-01-15 10:30:45] ERROR - Failed to save checkout
```

Structured logs (JSON):
```json
{
  "timestamp": "2024-01-15T10:30:45Z",
  "level": "ERROR",
  "logger": "app.api.v1.circulation",
  "message": "Failed to save checkout",
  "request_id": "abc123",
  "user_id": "user_456",
  "duration_ms": 1234,
  "error": "IntegrityError",
  "path": "/api/v1/circulation/checkout"
}
```

**Benefits:**
- Machine-readable (parse by log aggregation tool)
- Queryable (search by field values)
- Structured context (user_id, request_id always present)
- Integration with cloud logging (CloudWatch, ELK, Datadog)

### Log Levels

```
DEBUG    - Detailed info for development (SQL queries, variable values)
INFO     - Normal operation (startup, request received, request completed)
WARNING  - Unexpected but recoverable (retry, fallback used)
ERROR    - Unexpected failure (500 error, database down)
CRITICAL - System is unusable (out of disk, database corruption)
```

### Configure Log Level

```bash
# In .env:
LOG_LEVEL=INFO    # For production
LOG_LEVEL=DEBUG   # For development

# Change without restarting:
# Requires application restart to take effect
```

### Log Locations

```
Logs are written to 3 locations:

1. stdout
   └─ docker-compose logs backend
   └─ CloudWatch (if running on AWS)
   └─ CloudLogging (if running on GCP)

2. logs/app.log
   └─ All application logs (rotating, 100MB max)
   └─ Useful for: Historical analysis, debugging
   └─ Mount as Docker volume for persistence

3. logs/error.log
   └─ ERROR and above only (rotating, 100MB max)
   └─ Useful for: Quick error search
```

### Searching JSON Logs

#### Using jq (command line)

```bash
# View recent logs
docker-compose logs --tail=50 backend | grep '"request.completed"'

# Filter by log level
docker-compose logs backend | jq 'select(.level=="ERROR")'

# Filter by endpoint
docker-compose logs backend | jq 'select(.path=="/api/v1/circulation/checkout")'

# Find slow requests (>1 second)
docker-compose logs backend | jq 'select(.duration_ms > 1000)'

# Count errors by endpoint
docker-compose logs backend | jq -r '.path' | sort | uniq -c

# Find requests by user
docker-compose logs backend | jq 'select(.user_id=="user_123")'
```

#### Using Cloud Logging

**AWS CloudWatch:**
```
CloudWatch Logs → Log Insights → Query
Query: fields @timestamp, level, message, user_id | filter level="ERROR"
```

**Google Cloud Logging:**
```
Cloud Logging → Logs Explorer
Query: resource.type="cloud_run" AND severity="ERROR"
```

**Datadog:**
```
Logs → Search
Query: level:ERROR path:"/api/v1/circulation*"
```

### Log Example: Successful Request

```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "INFO",
  "logger": "app",
  "message": "request.completed",
  "request_id": "req-abc123-def456",
  "method": "POST",
  "path": "/api/v1/circulation/checkout",
  "status_code": 201,
  "duration_ms": 45.3,
  "client": "192.168.1.100",
  "user_agent": "Mozilla/5.0..."
}
```

### Log Example: Error Response

```json
{
  "timestamp": "2024-01-15T10:30:46.456Z",
  "level": "ERROR",
  "logger": "app",
  "message": "request.failed",
  "request_id": "req-xyz789-uvw012",
  "method": "POST",
  "path": "/api/v1/circulation/checkout",
  "duration_ms": 234.5,
  "error": "ItemAlreadyCheckoutError",
  "exc_info": "Traceback (most recent call last)..."
}
```

---

## Request/Response Logging

### Request Logging Middleware

Automatically logs every HTTP request and response.

**What's Logged:**
- Request ID (unique identifier)
- HTTP method and path
- Query parameters
- Request body (with sensitive fields masked)
- Client IP address
- User agent
- Response status code
- Response time (milliseconds)
- Response content length

**What's Masked:**
- `password` fields
- `token` fields
- `secret` fields
- `api_key` fields
- `authorization` headers
- `credit_card` fields
- `email` fields (in requests)

### Adding Request ID Tracking

Request ID is automatically generated if not provided:

```bash
# Client can provide request ID in header:
curl -H "X-Request-ID: my-request-123" http://localhost:8000/api/v1/health

# Response includes the request ID:
# X-Request-ID: my-request-123
# X-Process-Time: 0.045
```

### Tracking Request Through System

```bash
# Search for all log entries with same request ID:
REQUEST_ID="req-abc123"
docker-compose logs backend | grep "$REQUEST_ID"

# Output shows full request lifecycle:
# 1. request.started (when received)
# 2. [Any database queries or service calls]
# 3. request.completed (when response sent)
```

### Performance Insights

```bash
# Find slowest requests
docker-compose logs --since=1h backend | jq 'select(.duration_ms > 500) | {path, duration_ms, status_code}' | sort -k3

# Calculate average response time per endpoint
docker-compose logs --since=1h backend | jq -r '.path' | uniq | while read path; do
  AVG=$(docker-compose logs --since=1h backend | jq "select(.path==\"$path\") | .duration_ms" | awk '{sum+=$1; count++} END {if(count>0) print sum/count}')
  echo "$path: ${AVG}ms"
done

# Identify high-latency endpoints
docker-compose logs --since=1h backend | jq 'select(.duration_ms > 500)' | jq -r '[.path, .duration_ms] | @csv' | column -t -s,
```

---

## Performance Monitoring

### Key Metrics

#### 1. Response Time

**Target:** P50 < 100ms, P95 < 500ms, P99 < 1000ms

```bash
# View response time distribution
docker-compose logs --since=10m backend | jq '.duration_ms' | sort -n

# Calculate percentiles
docker-compose logs --since=1h backend | jq '.duration_ms' | sort -n | awk '
  BEGIN { count=0 }
  { times[count++]=$1 }
  END {
    p50_idx = int(count * 0.50)
    p95_idx = int(count * 0.95)
    p99_idx = int(count * 0.99)
    print "P50: " times[p50_idx] "ms"
    print "P95: " times[p95_idx] "ms"
    print "P99: " times[p99_idx] "ms"
  }
'
```

#### 2. Error Rate

**Target:** < 0.1% (less than 1 error per 1000 requests)

```bash
# Calculate error rate
TOTAL=$(docker-compose logs --since=1h backend | grep '"request.completed"' | wc -l)
ERRORS=$(docker-compose logs --since=1h backend | grep '"request.failed"' | wc -l)
ERROR_RATE=$(echo "scale=4; ($ERRORS / $TOTAL) * 100" | bc)
echo "Error rate: ${ERROR_RATE}%"
```

#### 3. Request Volume

**Metric:** Requests per minute

```bash
# RPM calculation
MIN=10
docker-compose logs --since=${MIN}m backend | grep '"request.completed"' | wc -l | awk -v m=$MIN '{print $1/m " req/min"}'
```

#### 4. Database Performance

```bash
# Slow database queries
docker-compose logs --since=1h backend | grep -i "database\|query" | jq 'select(.duration_ms > 100)'

# Database connection pool usage
docker-compose logs --since=1h backend | grep -i "pool\|connection"
```

### Setting Performance Goals

```
Endpoint                          P95 Target    P99 Target
─────────────────────────────────────────────────────────
GET /api/v1/catalog/search        200ms         500ms
POST /api/v1/circulation/checkout  300ms         800ms
GET /api/v1/users/{id}/profile     100ms         300ms
POST /api/v1/auth/login            400ms         1000ms (includes password hashing)
```

---

## Alerting Strategy

### Alert Severity Levels

```
CRITICAL (Page on-call)
├─ Error rate > 5% (many users affected)
├─ Response time P95 > 5 seconds
├─ Database down / connection pool exhausted
├─ Out of disk space (< 10% free)
└─ Out of memory (> 90% used)

HIGH (Slack notification)
├─ Error rate > 1%
├─ Response time P95 > 1 second
├─ New error type in production
├─ Memory usage > 80%
└─ Disk usage > 70%

MEDIUM (Log and track)
├─ Error rate > 0.5%
├─ Response time P95 > 500ms
├─ Specific endpoint slow (>1s)
└─ Authentication failures spike
```

### Setting Up Alerts

#### Option 1: Sentry Alerts

```
Sentry → Settings → Projects → [Project] → Alerts
├─ All Errors → Send to Slack #errors
├─ Spike detection → Page engineer
├─ New issue → Assign to on-call
└─ Performance → Alert if transactions > 1s
```

#### Option 2: Cloud Monitoring

**AWS CloudWatch:**
```bash
# Create alarm if error count > 50 in 5 min
aws cloudwatch put-metric-alarm \
  --alarm-name lsc-high-error-rate \
  --alarm-description "Alert if error rate is high" \
  --metric-name ErrorCount \
  --statistic Sum \
  --period 300 \
  --threshold 50 \
  --comparison-operator GreaterThanThreshold \
  --alarm-actions arn:aws:sns:region:account:topic-name
```

**Datadog:**
```python
# Create monitor if avg response time > 1 second
from datadog import api
api.Monitor.create(
    type="metric alert",
    query="avg:trace.web.request.duration{service:lsc} > 1000",
    name="LSC API slow response time",
    message="Avg response time exceeded 1s @pagerduty"
)
```

#### Option 3: Manual Monitoring Script

```bash
# Create /opt/lsc/monitor.sh
#!/bin/bash
ERRORS=$(docker-compose logs --since=10m backend | grep '"level": "ERROR"' | wc -l)
if [ $ERRORS -gt 20 ]; then
  echo "Alert: $ERRORS errors in last 10 minutes" | \
  curl -X POST -d @- \
  https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
fi
```

---

## Dashboard Setup

### Sentry Performance Dashboard

```
Sentry → Performance Tab
├─ Transaction list (slowest first)
├─ Error rate trend
├─ Response time distribution
├─ Top affected endpoints
└─ Performance by release
```

### Custom Dashboards

#### Grafana (with Prometheus)

```json
{
  "dashboard": {
    "title": "LSC Library Monitoring",
    "panels": [
      {
        "title": "Error Rate",
        "targets": [{"expr": "rate(http_requests_total{status=~'5..'}[5m])"}]
      },
      {
        "title": "Response Time (P95)",
        "targets": [{"expr": "histogram_quantile(0.95, http_request_duration)"}]
      },
      {
        "title": "Active Requests",
        "targets": [{"expr": "http_requests_in_flight"}]
      }
    ]
  }
}
```

#### CloudWatch Insights Dashboard

```
CloudWatch → Dashboards → Create
Add widgets:
- Line chart: response time over time
- Area chart: error count by endpoint
- Number: current error rate
- Log insights: recent errors
```

---

## Best Practices

### 1. Use Request IDs for Tracing

```python
# In service code
request_id = request.headers.get("x-request-id")
logger.info(f"Processing checkout", extra={"request_id": request_id, "user_id": user_id})
# All logs with same request_id can be correlated
```

### 2. Add Structured Context

```python
# Bad
logger.error("Checkout failed")

# Good
logger.error("Checkout failed", extra={
    "user_id": user_id,
    "item_id": item_id,
    "reason": "item_not_available",
    "duration_ms": elapsed_time,
})
```

### 3. Avoid Logging Sensitive Data

```python
# Bad
logger.debug(f"User password: {password}")  # NEVER log passwords

# Good
logger.debug(f"User {user_id} password validation", extra={"valid": is_valid})
```

### 4. Monitor Trends, Not Just Alerts

```bash
# Weekly review of key metrics
docker-compose logs --since=1w backend | jq '.duration_ms' | awk '{sum+=$1; count++} END {print "Avg response time: " sum/count "ms"}'

# Track error types over time
docker-compose logs --since=1w backend | grep '"level": "ERROR"' | jq -r '.message' | sort | uniq -c
```

### 5. Set Meaningful Alert Thresholds

```
Don't alert on:
- Single errors (spam)
- Intermittent issues (noisy)
- Expected errors (404s, auth failures)

Do alert on:
- Error rate > threshold
- Response time degradation
- New error types
- Resource exhaustion
```

---

## Troubleshooting

### Sentry Not Receiving Events

```bash
# 1. Verify DSN is configured
grep SENTRY_DSN .env.production

# 2. Check Sentry is initialized
docker-compose logs backend | grep -i "sentry"

# 3. Trigger a test error
curl -X GET http://localhost:8000/api/v1/nonexistent-endpoint

# 4. Check Sentry dashboard for event
# May take 1-2 minutes to appear

# 5. Verify network connectivity
docker-compose exec backend ping sentry.io
```

### JSON Logs Not Readable

```bash
# Check log format setting
grep LOG_FORMAT .env.production
# Should be: LOG_FORMAT=json

# If showing as text, restart:
docker-compose restart backend
```

### Missing Request Logs

```bash
# Check log level isn't too high
grep LOG_LEVEL .env.production
# Should be: LOG_LEVEL=INFO or lower

# Verify middleware is active
docker-compose logs backend | head -50
# Should see "request.started" logs

# Check logs directory
ls -la logs/
# Should show app.log and error.log
```

### High Memory Usage

```bash
# JSON logging can use more memory than text
# Solution: Use log aggregation and archive old logs

# Check log file size
ls -lh logs/
# Archive if > 100MB
gzip logs/app.log.* logs/error.log.*
```

### Slow Log Writing

```bash
# If disk is slow, disable file logging (use stdout only)
# Or use log rotation settings in logging.py

# Mount logs directory on faster storage:
# Add to docker-compose.yml:
# volumes:
#   - fast-storage:/app/logs
```

---

## Quick Reference

### Health Check

```bash
curl http://localhost:8000/api/v1/health
```

### View Logs

```bash
docker-compose logs -f backend
```

### Search Errors

```bash
docker-compose logs backend | jq 'select(.level=="ERROR")'
```

### Check Error Rate

```bash
TOTAL=$(docker-compose logs --since=1h backend | grep '"request.completed"' | wc -l)
ERRORS=$(docker-compose logs --since=1h backend | grep '"request.failed"' | wc -l)
echo "Error rate: $(echo "scale=2; ($ERRORS/$TOTAL)*100" | bc)%"
```

### Monitor Response Time

```bash
docker-compose logs --since=10m backend | jq 'select(.duration_ms > 500) | {path, duration_ms}'
```

---

**Last Updated:** January 15, 2026
**Maintained by:** LSC DevOps Team
**Version:** 1.0.0
