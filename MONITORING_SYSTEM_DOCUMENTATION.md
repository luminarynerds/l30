<!--
Title: Monitoring System Documentation
Purpose: Complete monitoring system technical reference
Owner: Operations Team
Last-Reviewed: 2026-02-05
Status: current
Category: operations
-->

# Monitoring and Alerting System - Implementation Complete

## Overview
A comprehensive monitoring and alerting system has been implemented for tracking privacy changes, moderation queue status, and system health. The system includes backend APIs, database models, services, and a React frontend dashboard.

## Backend Components

### 1. Database Models (`/opt/lsc/backend/app/models/monitoring.py`)

#### AlertSeverity Enum
- `LOW` - Yellow: Monitor but not urgent
- `MEDIUM` - Orange: Needs attention soon
- `HIGH` - Red: Urgent action required
- `CRITICAL` - Dark Red: Immediate action required

#### PrivacyAlert Model
Tracks suspicious privacy change patterns:
- **Fields**: user_id, alert_type, severity, change_count, time_window_minutes, resource_type, resource_ids
- **Patterns Detected**:
  - Content visibility changes
  - Profile visibility toggles
  - List sharing status changes
  - Preference modifications
  - Bulk content changes (50+ items)

#### ModerationAlert Model
Monitors moderation queue health:
- **Fields**: alert_type, severity, pending_count, overdue_count, oldest_item_age_hours, average_turnaround_hours
- **Alert Types**: queue_backlog, overdue_item
- **Thresholds**:
  - 10+ pending reviews = MEDIUM alert
  - 20+ pending reviews = CRITICAL alert
  - 24+ hours old without review = HIGH alert

#### AlertThreshold Model
Configurable alert trigger points:
- **Fields**: name, description, category, warning_level, critical_level, time_window_minutes
- **Default Thresholds**:
  - Privacy changes: 5 warning, 10 critical (per hour)
  - Bulk public changes: 20 warning, 50 critical
  - Moderation queue: 10 warning, 20 critical

#### SystemHealth Model
Captures system metrics snapshots:
- Share events (last hour, 24h)
- Database connection stats
- Error rates and counts
- API response time percentiles (p50, p95, p99)
- Cache hit rates

### 2. API Endpoints (`/opt/lsc/backend/app/api/v1/monitoring.py`)

#### Privacy Alerts
- **GET** `/api/v1/admin/monitoring/privacy-alerts`
  - Query params: `unacknowledged_only`, `hours` (1-168), `limit`, `offset`
  - Returns: Privacy alerts with severity breakdown
  - Detects: 5+ changes/hour, 50+ lists public, rapid toggles

- **POST** `/api/v1/admin/monitoring/privacy-alerts/{alert_id}/acknowledge`
  - Body: `{ "notes": "optional notes" }`
  - Marks alert as reviewed with documentation

#### Moderation Queue
- **GET** `/api/v1/admin/monitoring/moderation-queue-status`
  - Returns: Queue statistics and active alerts
  - Tracks: pending, approved, rejected, oldest age, turnaround time
  - Alerts on: 10+ pending, 24+ hours old

- **POST** `/api/v1/admin/monitoring/moderation-alerts/{alert_id}/resolve`
  - Marks moderation alert as resolved

#### System Health
- **GET** `/api/v1/admin/monitoring/system-health`
  - Returns: Current health snapshot and 24-hour trend
  - Metrics: database, API performance, error rates, share events

#### Alert Detection (Manual Triggers)
- **POST** `/api/v1/admin/monitoring/check-privacy-alerts`
  - Manually trigger privacy pattern analysis
  - Sends notifications for HIGH/CRITICAL alerts

- **POST** `/api/v1/admin/monitoring/check-moderation-alerts`
  - Manually trigger queue analysis
  - Sends notifications for HIGH/CRITICAL alerts

- **POST** `/api/v1/admin/monitoring/send-daily-digest`
  - Generate and send daily summary email

#### Threshold Configuration
- **GET** `/api/v1/admin/monitoring/thresholds`
  - Query param: `category` (privacy, moderation, system)
  - Returns: All configured thresholds

- **PUT** `/api/v1/admin/monitoring/thresholds/{threshold_id}`
  - Body: `{ "warning_level": int, "critical_level": int, "enabled": bool }`
  - Update alert trigger points

### 3. Services

#### PrivacyMonitoringService (`/opt/lsc/backend/app/services/monitoring_service.py`)
```python
async def check_privacy_alerts() -> List[PrivacyAlert]
```
Detects:
1. **Rapid Changes**: 5+ social shares in 1 hour
2. **Bulk Public Changes**: 50+ reading lists made public in 1 hour
3. **All-Public Pattern**: 80%+ of user's content suddenly public

#### ModerationMonitoringService
```python
async def check_moderation_alerts() -> List[ModerationAlert]
async def get_moderation_queue_status() -> Dict
```
Monitors:
1. **Queue Size**: Warns at 10+, critical at 20+ pending
2. **Overdue Items**: Tracks items pending 24+ hours
3. **Turnaround Time**: Measures average review time

#### SystemHealthService
```python
async def get_system_health() -> SystemHealth
async def get_recent_health_history(hours: int) -> List[SystemHealth]
```
Collects:
- Share event metrics
- Database pool status
- Error tracking
- API response times
- Cache hit rates

#### AlertNotificationService (`/opt/lsc/backend/app/services/alert_notification_service.py`)
```python
async def notify_privacy_alert(alert: PrivacyAlert) -> bool
async def notify_moderation_alert(alert: ModerationAlert) -> bool
async def send_daily_digest() -> bool
```
Features:
- Sends emails to all admin users
- HTML formatted alert notifications
- Daily digest with severity summaries
- Configurable email templates

## Frontend Components

### MonitoringDashboard Component (`/opt/lsc/frontend/src/components/admin/MonitoringDashboard.tsx`)

#### Features
1. **Three-Tab Interface**
   - Privacy Alerts Tab
   - Moderation Queue Tab
   - System Health Tab

2. **Privacy Alerts Tab**
   - Summary cards: Total, Critical, High, Medium, Low
   - Alerts table with user ID, type, change count, resource type
   - Acknowledge functionality with notes
   - Color-coded severity badges (red/yellow/green)

3. **Moderation Queue Tab**
   - Status cards: Pending, Approved, Rejected, Avg Turnaround
   - Queue distribution bar chart
   - Oldest pending warning (red alert if > 24h)
   - Active alerts display

4. **System Health Tab**
   - Large status indicator (green/yellow/red)
   - Metrics grid: Share events, DB connections, error rate
   - API response time percentile chart (p50/p95/p99)
   - 24-hour health trend line chart

#### Colors
```typescript
SEVERITY_COLORS = {
  low: '#ffc107',        // Yellow
  medium: '#ff9800',     // Orange
  high: '#f44336',       // Red
  critical: '#b71c1c',   // Dark Red
}
```

#### Auto-Refresh
- Fetches new data every 30 seconds
- Manual refresh button
- Loading states and error handling
- Export functionality (stub)

## Alert Rules and Thresholds

### Privacy Alerts
| Condition | Threshold | Severity |
|-----------|-----------|----------|
| Privacy changes per hour | 5+ warning, 10+ critical | MEDIUM/HIGH |
| Lists made public (1h) | 20+ warning, 50+ critical | MEDIUM/HIGH |
| Content publicly ratio | 80%+ of user's content | HIGH |
| Rapid toggle patterns | Detected pattern | MEDIUM |

### Moderation Alerts
| Condition | Threshold | Severity |
|-----------|-----------|----------|
| Pending reviews | 10+ warning, 20+ critical | MEDIUM/CRITICAL |
| Overdue items (24h) | 1+ | HIGH |
| Queue age | 48+ hours | CRITICAL |

### System Health
Status determined by:
- Error rate < 1% = Healthy
- Error rate 1-5% = Degraded
- Error rate > 5% = Unhealthy
- Database connection issues = Degraded

## Integration Points

### Main App Integration (`/opt/lsc/backend/app/main.py`)
```python
from .api.v1 import monitoring
app.include_router(monitoring.router, prefix="/api/v1")
```

### Database Models Integration
- Models registered in SQLAlchemy ORM
- Migrations handled via Alembic
- Proper foreign key relationships with User model

### Authentication
All endpoints require:
- Valid JWT token
- Admin or Super Admin role
- Rate limiting applied

## Data Retention

- Privacy alerts: Kept indefinitely (with acknowledgment tracking)
- Moderation alerts: Kept until resolved
- System health: Last 24 hours (hourly snapshots)
- Alert thresholds: Configurable defaults stored in DB

## API Security

- All endpoints under `/admin/monitoring` require authentication
- Role-based access control (ADMIN/SUPER_ADMIN only)
- Request logging and audit trail
- No sensitive data exposed in responses

## Usage Examples

### Check Privacy Alerts
```bash
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:8000/api/v1/admin/monitoring/privacy-alerts"
```

### Get Moderation Queue Status
```bash
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:8000/api/v1/admin/monitoring/moderation-queue-status"
```

### Get System Health
```bash
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:8000/api/v1/admin/monitoring/system-health"
```

### Acknowledge a Privacy Alert
```bash
curl -X POST \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes": "Investigated - legitimate user activity"}' \
  "http://localhost:8000/api/v1/admin/monitoring/privacy-alerts/123/acknowledge"
```

## Future Enhancements

1. **Real-time WebSocket Updates**
   - Server-sent events for instant alerts
   - Real-time alert notifications

2. **Slack/Teams Integration**
   - Direct notifications to admin channels
   - Configurable webhooks

3. **Alert Escalation Rules**
   - Automatic escalation after time thresholds
   - On-call rotation support

4. **Custom Alert Templates**
   - Admin-defined alert conditions
   - Flexible threshold combinations

5. **Metrics Export**
   - Prometheus format export
   - Integration with monitoring stacks

6. **Historical Analysis**
   - Trend analysis over time
   - Predictive alerting

## Testing

Run tests with:
```bash
pytest tests/test_monitoring.py -v
```

Key test scenarios:
- Privacy pattern detection accuracy
- Alert threshold evaluation
- Notification delivery
- Frontend data fetching
- Permission validation

## Documentation

- API Documentation: `/docs` (Swagger UI)
- ReDoc: `/redoc` (alternative documentation)
- Implementation: This document
