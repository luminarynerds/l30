# HTTP 405 Sentry Configuration Guide

## Overview

This guide describes how to set up Sentry alert rules and notifications for HTTP 405 errors in the LSC Library API.

## Prerequisites

- Sentry account with access to your project
- Admin access to Sentry
- Notification channels configured (Slack, Email, PagerDuty, etc.)
- API token from Sentry (optional, for programmatic setup)

## Automatic Sentry Integration

The LSC Library API automatically sends 405 errors to Sentry with proper tagging:

### Tagged Fields

Every 405 event includes these tags:
- `http_status: 405`
- `method: GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS`
- `endpoint: /api/v1/path/to/endpoint`
- `client_ip: 192.168.1.100`
- `alert_routing: http_405_errors|http_405_critical`
- `alert_severity: low|medium|high|critical` (threshold-based)

### Custom Fingerprinting

405 errors are grouped by endpoint to avoid alert fatigue:

```python
# Sentry groups all 405s on the same endpoint together
fingerprint = ["http_405", endpoint_path]
```

This means:
- All 405s on `/api/v1/books` get grouped together
- All 405s on `/api/v1/users` get grouped together
- Single issue per endpoint with occurrence count

## Setting Up Alert Rules in Sentry

### Method 1: Web UI (Easiest)

#### Step 1: Create Base Alert Rule

1. Go to **Alerts** → **Create Alert Rule**
2. Choose **Metric Alert**
3. Configure condition:

```
Metric: count()
Condition: is greater than
Value: 50
Time Window: 1 hour
```

#### Step 2: Add Filter

1. Click **Add Filter** → **tag**
2. Select `http_status`
3. Condition: `equals`
4. Value: `405`

Or filter by alert routing:

1. Click **Add Filter** → **tag**
2. Select `alert_routing`
3. Condition: `equals`
4. Value: `http_405_errors`

#### Step 3: Configure Actions

1. Click **Add Action**
2. Choose notification type:
   - **Send to Slack** → Select channel
   - **Send Email** → Enter addresses
   - **PagerDuty** → Select integration

#### Step 4: Set Alert Rule Name

```
Name: HTTP 405 Error Rate Exceeded
Description: Alert when 405 error rate exceeds threshold
Owner: @api-team
```

#### Step 5: Save

Click **Save Rule**

### Method 2: Configuration File (All Rules)

Create `/opt/lsc/config/sentry_alert_rules.yaml`:

```yaml
# Sentry Alert Rules Configuration
# Import these rules into your Sentry project

alert_rules:
  - name: "HTTP 405 - High Error Rate"
    description: "Alert when 405 errors exceed 50/hour"
    environment: ["production", "staging"]
    conditions:
      - filter: "tag:http_status"
        operator: "equals"
        value: "405"
      - metric: "count()"
        operator: "greater_than_or_equal"
        value: 50
      - time_window: "1h"
    actions:
      - type: "slack"
        channel: "#api-engineering"
        message: |
          405 Error Rate Alert
          Rate: {{ count }} errors/hour
          Threshold: 50 errors/hour
          Top endpoints: {{ top_endpoints }}
          Top clients: {{ top_clients }}
      - type: "email"
        recipients: ["api-team@littleschitt.com"]
      - type: "sentry_issue"
        assignee: "api-team"
    frequency: "5m"  # Check every 5 minutes
    severity: "warning"

  - name: "HTTP 405 - Critical Error Rate"
    description: "Alert at critical threshold (100/hour)"
    environment: ["production"]
    conditions:
      - filter: "tag:http_status"
        operator: "equals"
        value: "405"
      - metric: "count()"
        operator: "greater_than_or_equal"
        value: 100
      - time_window: "1h"
    actions:
      - type: "slack"
        channel: "#incidents"
        message: "CRITICAL: 405 error rate at {{ count }} errors/hour"
      - type: "email"
        recipients: ["ops-team@littleschitt.com", "director@littleschitt.com"]
      - type: "pagerduty"
        service: "API Engineering"
        severity: "critical"
    frequency: "1m"
    severity: "critical"

  - name: "HTTP 405 - Sustained Errors"
    description: "Alert if 405s continue for 4+ hours"
    environment: ["production", "staging"]
    conditions:
      - filter: "tag:http_status"
        operator: "equals"
        value: "405"
      - metric: "count()"
        operator: "greater_than_or_equal"
        value: 20
      - time_window: "1h"
      - consecutive_triggers: 4  # 4 consecutive hours
    actions:
      - type: "slack"
        channel: "#api-engineering"
        message: "Sustained 405 errors over 4+ hours - investigation recommended"
    frequency: "1h"
    severity: "medium"

  - name: "HTTP 405 - New Endpoint Pattern"
    description: "Alert when new endpoint returns 405s"
    environment: ["production"]
    conditions:
      - filter: "tag:http_status"
        operator: "equals"
        value: "405"
      - filter: "tag:endpoint"
        operator: "not_in_range"
        values: ["known_endpoints.json"]  # Reference known good endpoints
      - metric: "count()"
        operator: "greater_than_or_equal"
        value: 1
      - time_window: "15m"
    actions:
      - type: "slack"
        channel: "#api-engineering"
        message: "New endpoint returning 405: {{ endpoint }}"
    frequency: "5m"
    severity: "info"

  - name: "HTTP 405 - Single Endpoint Spike"
    description: "Alert when single endpoint gets spike"
    environment: ["production"]
    conditions:
      - filter: "tag:http_status"
        operator: "equals"
        value: "405"
      - filter: "tag:endpoint"
        operator: "equals"
        value: "*"  # Evaluate per endpoint
      - metric: "count()"
        operator: "greater_than"
        value: 10
      - time_window: "15m"
    actions:
      - type: "slack"
        channel: "#api-engineering"
        message: "Spike on endpoint {{ endpoint }}: {{ count }} errors"
    frequency: "5m"
    severity: "medium"
```

## Notification Channels

### Slack Integration

#### Setup

1. Go to **Settings** → **Integrations** → **Slack**
2. Click **Add Integration**
3. Authorize Sentry in Slack
4. Select workspace and approve

#### Create Channel Rule

```
Alert Rule → Add Action → Send to Slack
Channel: #api-engineering
Custom Message:
    Alert: {{ title }}
    Severity: {{ severity }}
    Status: {{ status }}
    Rate: {{ count }}/hour
    Endpoint: {{ tag:endpoint }}
    Top Client: {{ tag:client_ip }}
```

### Email Integration

#### Setup

No setup needed - email is built-in

#### Configuration

```
Alert Rule → Add Action → Send Email
Recipients: api-team@littleschitt.com
Include Digest: Yes
Frequency: 5m
```

### PagerDuty Integration

#### Setup

1. Go to **Settings** → **Integrations** → **PagerDuty**
2. Click **Add Integration**
3. Enter PagerDuty API Key
4. Select service for incidents

#### Configure for Critical Alerts

```
Alert Rule (Critical) → Add Action → PagerDuty
Service: "API Engineering On-Call"
Severity: critical
Title: "HTTP 405 Critical Rate: {{ count }}/hour"
```

## Example Alert Rules

### Rule 1: High Volume Alert

```
Name: "405 Error Surge"
Trigger: count() > 50 in 1 hour
Actions:
  - Slack to #api-engineering
  - Email api-team@littleschitt.com
```

Example Slack message:

```
ERROR ALERT: HTTP 405 Surge
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Rate: 75 errors/hour
Threshold: 50 errors/hour
Time Window: Last 60 minutes

Top Endpoints:
• POST /api/v1/books/search: 35 errors
• PUT /api/v1/users/{id}: 22 errors
• DELETE /api/v1/reading-lists/{id}: 18 errors

Top Clients:
• 192.168.1.100: 45 errors
• 10.0.0.5: 18 errors
• 203.0.113.42: 12 errors

Dashboard: [Link to monitoring dashboard]
Debug: [Link to 405 debug page]
```

### Rule 2: Critical Rate Alert

```
Name: "405 Critical Rate"
Trigger: count() > 100 in 1 hour
Actions:
  - Slack to #incidents with @here mention
  - Email ops-team@littleschitt.com
  - Create PagerDuty incident
  - Page on-call engineer
```

### Rule 3: Sustained Errors Alert

```
Name: "Sustained 405 Errors"
Trigger: count() > 20 in 1 hour, 4 consecutive hours
Actions:
  - Slack to #api-engineering
  - Email api-team@littleschitt.com
  - Assign issue to api-team
```

### Rule 4: New Endpoint Alert

```
Name: "New Endpoint 405s"
Trigger: New endpoint getting 405 errors
Actions:
  - Slack to #api-engineering
  - Create GitHub issue
```

## Using Sentry's Built-in Features

### Issue Grouping

```python
# Automatically configured in monitoring.py
event["fingerprint"] = ["http_405", endpoint]
```

This ensures:
- Same endpoint = same issue
- Easy to track endpoint problems
- Avoid alert fatigue from same problem

### Performance Monitoring

Track 405 response times:

```python
# Automatically included
response.status_code = 405
response.timing = 2.5  # ms

# Appears in Sentry as a slow response
```

### Release Tracking

405 errors are tracked per release:

```python
release = settings.app_version  # e.g., "0.1.0"
environment = settings.environment  # e.g., "production"
```

### Breadcrumbs

Each 405 includes request context:

```json
{
  "request_id": "abc123def456",
  "method": "POST",
  "path": "/api/v1/books",
  "client_ip": "192.168.1.100",
  "user_agent": "Mozilla/5.0...",
  "user_id": 123,
  "query_params": {"q": "search"}
}
```

## Viewing and Managing Alerts

### In Sentry Web UI

1. Go to **Alerts** page
2. View all active alert rules
3. Click rule to see:
   - Chart of trigger history
   - Recent incidents
   - Actions taken
   - Alert frequency

### Manage Alert Rules

1. Go to **Alerts**
2. Find rule by name
3. Edit, disable, or delete
4. Test rule before enabling

### View Alert History

1. Go to **Issues**
2. Filter by:
   - `tag:http_status = 405`
   - `tag:alert_routing = http_405_errors`
3. Click issue to see:
   - All occurrences
   - Timeline
   - Related events

## Testing Alerts

### Trigger a Test 405

```bash
# This endpoint will return 405 (if not defined)
curl -X POST https://api.littleschitt.com/api/v1/admin/monitoring/http-405-test

# Check if tracked
curl -H "Authorization: Bearer $TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
```

### Trigger Multiple 405s (for threshold testing)

```bash
# Script to test alert threshold
for i in {1..60}; do
  curl -X POST https://api.littleschitt.com/api/v1/admin/monitoring/http-405-test &
  sleep 1
done

# Wait for all requests to complete
wait

# Check if alert threshold triggered
curl -H "Authorization: Bearer $TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
# Should show "alert_status": {"status": "firing"}
```

## Environment-Specific Configuration

### Production

```
High threshold: 100 errors/hour
Alert to: #incidents, PagerDuty, Ops team
Frequency: Every minute
Auto-escalate: Yes
```

### Staging

```
High threshold: 50 errors/hour
Alert to: #staging-alerts, Email
Frequency: Every 5 minutes
Auto-escalate: No
```

### Development

```
High threshold: 200 errors/hour (lenient)
Alert to: #dev-alerts
Frequency: Hourly
Auto-escalate: No
```

## Troubleshooting

### Alerts Not Firing

1. Check if 405 errors are being sent:
   - Go to **Issues** page
   - Search for `status:405`
   - See if recent 405s appear

2. Check alert rule conditions:
   - Go to **Alerts**
   - Click on rule
   - Verify threshold and time window

3. Test the rule:
   - Run test script above
   - Manually trigger 405s
   - See if rule fires

### Too Many Alerts

1. Increase threshold
2. Add filter conditions
3. Increase time window
4. Check fingerprinting

### Missing Notifications

1. Check notification channel configuration
2. Test channel integration (e.g., Slack token)
3. Verify rule has actions configured
4. Check notification channel auth

## Best Practices

1. **Use appropriate thresholds**
   - Too low = alert fatigue
   - Too high = missed issues
   - Recommend: start at 50, adjust after 1 week

2. **Assign owners**
   - Set alert rule owner
   - Assign issues to team
   - Track accountability

3. **Review regularly**
   - Weekly: Check active alerts
   - Monthly: Adjust thresholds
   - Quarterly: Review rules

4. **Use context**
   - Include endpoint in message
   - Show client IP
   - Link to debug endpoint

5. **Avoid false positives**
   - Use fingerprinting
   - Filter by environment
   - Check time windows

## References

- Sentry Alerts: https://docs.sentry.io/product/alerts/
- Sentry Integrations: https://docs.sentry.io/product/integrations/
- Sentry Issue Grouping: https://docs.sentry.io/product/data-management/event-grouping/
