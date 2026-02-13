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
   - Query: `count(event_type="email_send_failure") / count(event_type="email_send_attempt") > 0.10`
   - Action: Immediate investigation, fallback to SMS
   - SLA: 5 minutes response time
   - Runbook: `/docs/runbooks/email-service-degradation.md`

2. **Alert Creation Failure Rate > 5% over 2 minutes**
   - Severity: Critical
   - Query: `count(level="ERROR" AND event_type="database_error" AND operation="create_panic_alert")`
   - Action: Check database connectivity, API health
   - SLA: 2 minutes response time
   - Runbook: `/docs/runbooks/database-connection-issues.md`

3. **API Latency P95 > 2 seconds for 5 minutes**
   - Severity: Critical
   - Query: `p95(api_request_duration_seconds{endpoint="/api/v1/panic-alerts"}) > 2`
   - Action: Scale up infrastructure, check database
   - SLA: 10 minutes response time
   - Runbook: `/docs/runbooks/api-performance-issues.md`

4. **Database Connection Pool Exhaustion (>90% active)**
   - Severity: Critical
   - Query: `database_connection_pool_active / (database_connection_pool_active + database_connection_pool_idle) > 0.90`
   - Action: Scale database connections, check for connection leaks
   - SLA: 5 minutes response time
   - Runbook: `/docs/runbooks/database-connection-issues.md`

5. **No Panic Alert Notifications Sent After Creation**
   - Severity: Critical
   - Query: `count(event_type="alert_created") > 0 AND count(event_type="notification_sent") = 0 over 1 minute`
   - Action: Check notification service, verify recipient preferences
   - SLA: 2 minutes response time
   - Runbook: `/docs/runbooks/notification-failure.md`

### High Alerts (On-call notification)

1. **Email Failure Rate > 5% over 10 minutes**
   - Severity: High
   - Query: `count(event_type="email_send_failure") / count(event_type="email_send_attempt") > 0.05`
   - Action: Monitor and investigate root cause
   - Runbook: `/docs/runbooks/email-service-degradation.md`

2. **Alert Creation Rate Spike (>200% of baseline)**
   - Severity: High
   - Query: `rate(count(event_type="alert_created")[5m]) > 2 * avg(rate(count(event_type="alert_created")[5m])[1h])`
   - Action: Check for system-wide issues or attacks
   - Runbook: `/docs/runbooks/high-alert-rate.md`

3. **API Latency P95 > 1 second for 10 minutes**
   - Severity: High
   - Query: `p95(api_request_duration_seconds{endpoint="/api/v1/panic-alerts"}) > 1`
   - Action: Investigate slow queries, optimize code
   - Runbook: `/docs/runbooks/api-performance-issues.md`

4. **Active Alerts Count > 1000**
   - Severity: High
   - Query: `active_alerts_count > 1000`
   - Action: Check for unusual patterns, potential mass incident
   - Runbook: `/docs/runbooks/mass-panic-alert.md`

5. **Unacknowledged Alerts Older Than 5 Minutes**
   - Severity: High
   - Query: `count(status="ACTIVE" AND age_seconds > 300)`
   - Action: Contact on-call responders, verify notification delivery
   - Runbook: `/docs/runbooks/unacknowledged-alerts.md`

### Medium Alerts (Team notification)

1. **Email Send Duration P95 > 5 seconds**
   - Severity: Medium
   - Query: `p95(send_duration_seconds{event_type="email_send_success"}) > 5`
   - Action: Check email service provider status
   - Runbook: `/docs/runbooks/slow-email-delivery.md`

2. **Database Query Duration P95 > 500ms**
   - Severity: Medium
   - Query: `p95(database_query_duration_seconds{query_type="panic_alert"}) > 0.5`
   - Action: Review slow query logs, add indexes
   - Runbook: `/docs/runbooks/slow-database-queries.md`

3. **False Alert Rate > 20%**
   - Severity: Medium
   - Query: `count(false_alert=true) / count(event_type="alert_resolved") > 0.20`
   - Action: Review alert criteria, user education
   - Runbook: `/docs/runbooks/high-false-alert-rate.md`

4. **High Response Time (P95 > 10 minutes)**
   - Severity: Medium
   - Query: `p95(response_time_seconds{event_type="alert_acknowledged"}) > 600`
   - Action: Review responder availability and notification delivery
   - Runbook: `/docs/runbooks/slow-response-times.md`

## Log Patterns to Watch For

### Critical Error Patterns

```regex
# Email sending failures
ERROR.*email.*failed|ERROR.*smtp.*connection|ERROR.*send.*mail.*timeout
ERROR.*email_send_failure.*panic_alert

# Database connection issues
ERROR.*database.*connection.*failed|ERROR.*pool.*timeout|ERROR.*deadlock
ERROR.*database_error.*panic_alert

# Authentication failures (potential attack)
WARNING.*authentication.*failed.*consecutive|ERROR.*invalid.*token.*rate

# Alert creation failures
ERROR.*create.*alert.*failed|ERROR.*insert.*panic_alert.*failed
ERROR.*event_type.*database_error.*operation.*create_panic_alert

# External service timeouts
ERROR.*timeout.*emergency.*contact|ERROR.*sms.*gateway.*unavailable

# API errors in panic alert system
ERROR.*event_type.*api_error.*panic.*alert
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

# Panic alert creation (high priority)
WARNING.*event_type.*alert_created
WARNING.*Panic alert created.*PA-

# Notification broadcasts
WARNING.*event_type.*notification_sent
WARNING.*notifications sent to.*recipients
```

### Info Patterns (for trends)

```regex
# Successful operations
INFO.*alert.*created.*successfully|INFO.*email.*sent.*successfully
INFO.*event_type.*email_send_success

# Alert lifecycle events
INFO.*event_type.*alert_acknowledged
INFO.*event_type.*alert_resolved
INFO.*event_type.*status_transition

# User activity
INFO.*user.*login|INFO.*alert.*resolved

# Email delivery tracking
INFO.*event_type.*email_send_attempt
INFO.*Email send attempt for alert PA-

# System events
INFO.*service.*started|INFO.*health.*check.*passed
```

### Structured Log Fields for Panic Alerts

When querying logs, look for these structured fields:

```json
{
  "event_type": "alert_created | alert_acknowledged | alert_resolved | email_send_success | email_send_failure | api_error | database_error",
  "alert_id": "<numeric alert ID>",
  "alert_number": "PA-XXXXXX",
  "user_id": "<triggering user ID>",
  "branch_id": "<branch ID>",
  "activation_source": "keyboard_shortcut | physical_button | hidden_ui_button",
  "location": "<branch name or location>",
  "recipient_email": "<email address (for email events)>",
  "recipient_user_id": "<user ID of recipient>",
  "error_message": "<error details>",
  "error_type": "<exception type>",
  "response_time_seconds": "<time from creation to acknowledgment>",
  "resolution_time_seconds": "<time from creation to resolution>",
  "send_duration_seconds": "<email send duration>",
  "false_alert": true/false,
  "timestamp": "ISO-8601 timestamp"
}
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
