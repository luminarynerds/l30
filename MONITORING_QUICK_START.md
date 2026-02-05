<!--
Title: Monitoring & Alerting System - Quick Start Guide
Purpose: Quick start guide for monitoring dashboard and alert management
Owner: Operations Team
Last-Reviewed: 2026-02-05
Status: current
Category: operations
-->

# Monitoring & Alerting System - Quick Start Guide

## System Overview

The monitoring system tracks three critical areas:

1. **Privacy Alerts** - Detects suspicious privacy change patterns
2. **Moderation Queue** - Monitors content review backlog health
3. **System Health** - Tracks infrastructure and performance metrics

## Key Features

### Color-Coded Severity Indicators
- Green: Healthy / No alerts
- Yellow: Low priority (needs monitoring)
- Orange: Medium priority (needs attention)
- Red: High/Critical priority (urgent action)

### Alert Thresholds
| Alert Type | Warning Level | Critical Level |
|------------|---------------|-----------------|
| Privacy changes (per hour) | 5+ changes | 10+ changes |
| Public reading lists (per hour) | 20+ lists | 50+ lists |
| Pending moderation reviews | 10+ reviews | 20+ reviews |
| Queue age | 24+ hours | 48+ hours |

## Accessing the Dashboard

### Admin Access Only
The monitoring dashboard is available to users with ADMIN or SUPER_ADMIN role.

### Frontend URL
Navigate to: `/admin/monitoring` (when routing is fully integrated)

### API Access
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/v1/admin/monitoring/privacy-alerts
```

## Dashboard Tabs

### 1. Privacy Alerts Tab
Shows recent suspicious privacy change patterns:
- Bulk sharing of content
- Rapid privacy toggles
- Unexpected public account changes
- **Action**: Review and acknowledge alerts

### 2. Moderation Queue Tab
Displays content review queue status:
- Current pending reviews
- Approved/rejected counts
- Oldest pending item age
- Average turnaround time
- **Action**: Monitor and prioritize reviews

### 3. System Health Tab
System-wide metrics and performance:
- Database connection pool status
- Error rates and trends
- API response time percentiles
- Share event activity
- Cache hit rates
- **Action**: Investigate if status degraded

## Common Tasks

### Acknowledge a Privacy Alert
1. Go to Privacy Alerts tab
2. Find the alert in the table
3. Click "Acknowledge" button
4. Add optional notes about investigation
5. Submit

### Check Moderation Queue
1. Go to Moderation Queue tab
2. Review pending count and oldest item age
3. If oldest > 24h, action required
4. Click "Active Moderation Alerts" section for details

### View System Trends
1. Go to System Health tab
2. Review current status indicator
3. View 24-hour trend chart
4. Check specific metrics (DB, API, errors)

## API Endpoints

### Get Privacy Alerts
```bash
GET /api/v1/admin/monitoring/privacy-alerts
```
Query params:
- `unacknowledged_only=true` - Only show pending alerts
- `hours=24` - Data from last N hours (default 24)
- `limit=50` - Number of results
- `offset=0` - Pagination offset

### Get Moderation Queue Status
```bash
GET /api/v1/admin/monitoring/moderation-queue-status
```
Returns:
- Pending count
- Approved count
- Rejected count
- Average turnaround time in hours
- Age of oldest pending item

### Get System Health
```bash
GET /api/v1/admin/monitoring/system-health
```
Returns:
- Current health status
- Recent health history (24h)
- Detailed metrics for all systems

### Acknowledge Alert
```bash
POST /api/v1/admin/monitoring/privacy-alerts/{alert_id}/acknowledge
Content-Type: application/json

{
  "notes": "Investigated - user is training new account"
}
```

### Manually Check for New Alerts
```bash
POST /api/v1/admin/monitoring/check-privacy-alerts
POST /api/v1/admin/monitoring/check-moderation-alerts
```

### Send Daily Digest
```bash
POST /api/v1/admin/monitoring/send-daily-digest
```

## Monitoring Configuration

### Update Alert Thresholds
```bash
PUT /api/v1/admin/monitoring/thresholds/{threshold_id}
Content-Type: application/json

{
  "warning_level": 7,
  "critical_level": 15,
  "enabled": true
}
```

### View Current Thresholds
```bash
GET /api/v1/admin/monitoring/thresholds
GET /api/v1/admin/monitoring/thresholds?category=privacy
```

## Integration Points

### Files Involved
- Backend API: `/opt/lsc/backend/app/api/v1/monitoring.py`
- Models: `/opt/lsc/backend/app/models/monitoring.py`
- Services: 
  - `/opt/lsc/backend/app/services/monitoring_service.py`
  - `/opt/lsc/backend/app/services/alert_notification_service.py`
- Frontend: `/opt/lsc/frontend/src/components/admin/MonitoringDashboard.tsx`

### Database Tables
- `privacy_alerts` - Privacy pattern alerts
- `moderation_alerts` - Queue status alerts
- `alert_thresholds` - Configurable trigger points
- `system_health` - Historical metrics snapshots

## Troubleshooting

### No alerts appearing?
1. Check admin user has ADMIN or SUPER_ADMIN role
2. Verify token in Authorization header
3. Manually trigger checks:
   - POST `/api/v1/admin/monitoring/check-privacy-alerts`
   - POST `/api/v1/admin/monitoring/check-moderation-alerts`

### Data not updating?
1. Dashboard auto-refreshes every 30 seconds
2. Click "Refresh" button for manual update
3. Check browser console for API errors
4. Verify network requests in DevTools

### Alert thresholds seem off?
1. View current thresholds: GET `/api/v1/admin/monitoring/thresholds`
2. Update specific threshold values
3. Verify `enabled: true` for active thresholds
4. Re-check alerts after threshold changes

## Best Practices

1. **Regular Review**: Check dashboard at least daily
2. **Acknowledge Alerts**: Keep dashboard clean by acknowledging reviewed alerts
3. **Tune Thresholds**: Adjust warning/critical levels based on your traffic patterns
4. **Monitor Trends**: Use 24h charts to spot emerging issues
5. **Document Actions**: Add notes when acknowledging alerts for audit trail

## Support

For implementation details, see: `/opt/lsc/MONITORING_SYSTEM_DOCUMENTATION.md`
