# Panic Alert System Monitoring Setup

## Overview
This document outlines the monitoring strategy for the panic alert system, including key metrics, alerting thresholds, and configuration templates.

## Key Metrics to Monitor

### 1. Alert Creation Metrics
- **alert_creation_total** (counter): Total number of panic alerts created
  - Labels: `status` (success/failure), `alert_type`
- **alert_creation_rate** (gauge): Rate of alerts per minute
- **alert_creation_errors** (counter): Failed alert creation attempts
  - Labels: `error_type`, `user_id`

### 2. Email Delivery Metrics
- **email_send_total** (counter): Total emails sent
  - Labels: `status` (success/failure), `email_type`
- **email_send_failures** (counter): Failed email delivery attempts
  - Labels: `failure_reason`, `recipient_type`
- **email_send_duration_seconds** (histogram): Time to send email
  - Buckets: [0.1, 0.5, 1.0, 2.0, 5.0, 10.0]
- **email_queue_depth** (gauge): Number of emails waiting to be sent

### 3. Response Time Metrics
- **alert_response_time_seconds** (histogram): Time from alert creation to first response
  - Buckets: [60, 300, 600, 1800, 3600]
- **api_request_duration_seconds** (histogram): API endpoint latency
  - Labels: `endpoint`, `method`, `status_code`
  - Buckets: [0.01, 0.05, 0.1, 0.5, 1.0, 5.0]

### 4. System Health Metrics
- **database_connection_pool_active** (gauge): Active database connections
- **database_connection_pool_idle** (gauge): Idle database connections
- **database_query_duration_seconds** (histogram): Database query execution time
  - Labels: `query_type`
- **active_alerts_count** (gauge): Number of currently active alerts
- **websocket_connections_active** (gauge): Active WebSocket connections

### 5. Business Metrics
- **alert_resolution_time_seconds** (histogram): Time to resolve an alert
- **false_alert_rate** (gauge): Percentage of alerts marked as false alarms
- **emergency_contact_availability** (gauge): Percentage of contacts reachable

## Sentry Configuration Template

### Environment Variables
```bash
# Sentry DSN
SENTRY_DSN=https://<key>@<org>.ingest.sentry.io/<project>

# Environment identifier
SENTRY_ENVIRONMENT=production  # or staging, development

# Release version
SENTRY_RELEASE=panic-alert-system@1.0.0

# Sample rate for transactions (0.0 to 1.0)
SENTRY_TRACES_SAMPLE_RATE=0.1

# Sample rate for errors (0.0 to 1.0)
SENTRY_SAMPLE_RATE=1.0
```

### Python Integration (FastAPI)
```python
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration

sentry_sdk.init(
    dsn=os.getenv("SENTRY_DSN"),
    environment=os.getenv("SENTRY_ENVIRONMENT", "production"),
    release=os.getenv("SENTRY_RELEASE"),
    traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
    sample_rate=float(os.getenv("SENTRY_SAMPLE_RATE", "1.0")),
    integrations=[
        FastApiIntegration(),
        SqlalchemyIntegration(),
    ],
    # Tag all events with component
    before_send=lambda event, hint: {
        **event,
        "tags": {**event.get("tags", {}), "component": "panic-alert-system"}
    },
)
```

### Custom Context for Alerts
```python
from sentry_sdk import set_context, capture_exception

def create_panic_alert(alert_data):
    try:
        # Set custom context
        set_context("alert", {
            "user_id": alert_data.get("user_id"),
            "alert_type": alert_data.get("type"),
            "location": alert_data.get("location"),
            "emergency_contacts": len(alert_data.get("contacts", [])),
        })

        # Your alert creation logic
        ...

    except Exception as e:
        capture_exception(e)
        raise
```

## Alert Thresholds for Critical Issues

### Critical Alerts (PagerDuty/Immediate Response)

1. **Email Failure Rate > 10% over 5 minutes**
   - Severity: Critical
   - Action: Immediate investigation, fallback to SMS
   - SLA: 5 minutes response time

2. **Alert Creation Failure Rate > 5% over 2 minutes**
   - Severity: Critical
   - Action: Check database connectivity, API health
   - SLA: 2 minutes response time

3. **API Latency P95 > 2 seconds for 5 minutes**
   - Severity: Critical
   - Action: Scale up infrastructure, check database
   - SLA: 10 minutes response time

4. **Database Connection Pool Exhaustion (>90% active)**
   - Severity: Critical
   - Action: Scale database connections, check for connection leaks
   - SLA: 5 minutes response time

### High Alerts (On-call notification)

1. **Email Failure Rate > 5% over 10 minutes**
   - Severity: High
   - Action: Monitor and investigate root cause

2. **Alert Creation Rate Spike (>200% of baseline)**
   - Severity: High
   - Action: Check for system-wide issues or attacks

3. **API Latency P95 > 1 second for 10 minutes**
   - Severity: High
   - Action: Investigate slow queries, optimize code

4. **Active Alerts Count > 1000**
   - Severity: High
   - Action: Check for unusual patterns, potential mass incident

### Medium Alerts (Team notification)

1. **Email Send Duration P95 > 5 seconds**
   - Severity: Medium
   - Action: Check email service provider status

2. **Database Query Duration P95 > 500ms**
   - Severity: Medium
   - Action: Review slow query logs, add indexes

3. **False Alert Rate > 20%**
   - Severity: Medium
   - Action: Review alert criteria, user education

## Log Patterns to Watch For

### Critical Error Patterns

```regex
# Email sending failures
ERROR.*email.*failed|ERROR.*smtp.*connection|ERROR.*send.*mail.*timeout

# Database connection issues
ERROR.*database.*connection.*failed|ERROR.*pool.*timeout|ERROR.*deadlock

# Authentication failures (potential attack)
WARNING.*authentication.*failed.*consecutive|ERROR.*invalid.*token.*rate

# Alert creation failures
ERROR.*create.*alert.*failed|ERROR.*insert.*panic_alert.*failed

# External service timeouts
ERROR.*timeout.*emergency.*contact|ERROR.*sms.*gateway.*unavailable
```

### Warning Patterns

```regex
# High load indicators
WARNING.*connection.*pool.*90|WARNING.*memory.*usage.*high

# Slow operations
WARNING.*slow.*query|WARNING.*operation.*exceeded.*threshold

# Rate limiting
WARNING.*rate.*limit.*approached|WARNING.*quota.*80.*percent

# Deprecated API usage
WARNING.*deprecated.*endpoint|WARNING.*legacy.*api
```

### Info Patterns (for trends)

```regex
# Successful operations
INFO.*alert.*created.*successfully|INFO.*email.*sent.*successfully

# User activity
INFO.*user.*login|INFO.*alert.*resolved

# System events
INFO.*service.*started|INFO.*health.*check.*passed
```

### Structured Logging Format

Use JSON structured logging for easier parsing:

```json
{
  "timestamp": "2026-02-13T10:30:45.123Z",
  "level": "ERROR",
  "service": "panic-alert-api",
  "component": "email_service",
  "message": "Failed to send email to emergency contact",
  "context": {
    "alert_id": "alert_123",
    "user_id": "user_456",
    "contact_email": "contact@example.com",
    "error_type": "SMTPConnectionTimeout",
    "retry_count": 3
  },
  "trace_id": "abc123def456",
  "span_id": "span789"
}
```

## Dashboard Recommendations

### Overview Dashboard
- Alert creation rate (last 24h)
- Email success/failure rate (last 1h)
- API latency P50/P95/P99 (last 1h)
- Active alerts count
- System health status

### Email Health Dashboard
- Email send success rate
- Email send duration distribution
- Email queue depth over time
- Failure reasons breakdown
- Top failing recipient domains

### Performance Dashboard
- API endpoint latency by endpoint
- Database query duration by query type
- Connection pool utilization
- Cache hit/miss rates
- Response time distribution

### Business Metrics Dashboard
- Alert resolution time distribution
- False alert rate trend
- Alerts by type breakdown
- Peak alert creation times
- Average response time by severity

## Health Check Endpoints

Implement the following health check endpoints:

- `/health/liveness` - Basic service availability
- `/health/readiness` - Ready to accept traffic (DB connected, services available)
- `/health/deep` - Detailed health check (all dependencies)

## Recommended Tools

- **Metrics**: Prometheus + Grafana
- **Logging**: ELK Stack (Elasticsearch, Logstash, Kibana) or Loki
- **Error Tracking**: Sentry
- **APM**: Sentry Performance or Datadog
- **Alerting**: Prometheus Alertmanager + PagerDuty
- **Uptime Monitoring**: UptimeRobot or Pingdom

## Runbook References

When alerts fire, reference these runbooks:
- Email Service Degradation: `/docs/runbooks/email-service-degradation.md`
- Database Connection Issues: `/docs/runbooks/database-connection-issues.md`
- High Alert Creation Rate: `/docs/runbooks/high-alert-rate.md`
- API Performance Issues: `/docs/runbooks/api-performance-issues.md`
