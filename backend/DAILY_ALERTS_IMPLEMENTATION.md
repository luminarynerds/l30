# LSC Daily Operational Alerts - Implementation Guide

## Overview

This document describes the daily operational alerts system for LSC staff, which provides a comprehensive morning dashboard with actionable items for library operations.

## Architecture

### Components

1. **DailyAlertsService** (`services/daily_alerts_service.py`)
   - Generates morning dashboard with all operational alerts
   - Compiles alerts into various formats (JSON, text summary)
   - Configurable alert types and severity levels

2. **API Endpoint** (`api/v1/staff/dashboard.py`)
   - `GET /api/v1/staff/morning-dashboard` - Returns comprehensive alert dashboard
   - Staff-only access (requires staff role)
   - Real-time queries (no caching)

3. **Scheduled Job** (`services/scheduler_service.py`)
   - `send_daily_operational_alerts()` - Runs daily at 7:05 AM
   - Generates dashboard and sends email notifications to staff
   - Respects individual staff notification preferences
   - Queues notifications in notification system for reliable delivery

4. **Data Model Extensions** (`models/notification.py`)
   - `NotificationType.STAFF_DAILY_ALERT` - New notification type
   - `NotificationPreferences.email_staff_daily_alert` - Enable/disable flag
   - `NotificationPreferences.staff_daily_alert_time` - Preferred delivery time
   - `NotificationPreferences.staff_daily_alert_days` - Days of week to send alerts

## Daily Alerts - Complete List

### 1. Items Due Today (for phone call reminders)
- **Alert Type**: `items_due_today`
- **Severity**: Warning
- **Query**: Checkouts with status=ACTIVE and due_date=today
- **Fields per item**:
  - Patron name, email, phone number
  - Item title and barcode
  - Due date

**Use Case**: Staff can call patrons to remind them about items due today

### 2. Holds Ready for Pickup (expiring soon)
- **Alert Type**: `holds_ready_expiring_soon`
- **Severity**: Warning/Critical (critical if >10 holds)
- **Query**: Holds with status=READY and expires_at within 7 days
- **Fields per item**:
  - Patron name, email, phone number
  - Item title and barcode
  - Expiration date and days remaining

**Use Case**: Track which holds are about to expire; contact patrons to encourage pickup

### 3. New Patron Registrations Today
- **Alert Type**: `new_patron_registrations`
- **Severity**: Info
- **Query**: Users with role=PATRON and created_at=today
- **Fields per item**:
  - Patron name, email, phone number
  - Registration time (HH:MM format)

**Use Case**: Welcome new patrons, provide onboarding assistance

### 4. Events Happening Today
- **Alert Type**: `events_today`
- **Severity**: Warning/Info
- **Query**: Events with start_time=today, ordered by start time
- **Fields per item**:
  - Event title
  - Start time, location
  - Registration required flag
  - Capacity and registered count

**Use Case**: Staff awareness of scheduled events, prepare venues/materials

### 5. Staff Birthdays & Work Anniversaries
- **Alert Type**: `staff_birthdays_anniversaries`
- **Severity**: Info
- **Query**: Staff members with birth_date or hire_date matching today
- **Fields per item**:
  - Staff name
  - Type (birthday/work_anniversary)
  - Years (for anniversaries)

**Use Case**: Recognize and celebrate staff milestones

### 6. Items in Transit 7+ Days
- **Alert Type**: `items_in_transit_7plus_days`
- **Severity**: Warning/Critical (critical if >5 items)
- **Query**: Checkouts with status=IN_TRANSIT and checked_out_at >7 days ago
- **Fields per item**:
  - Patron name
  - Item title and barcode
  - Days in transit
  - Checkout ID for follow-up

**Use Case**: Track items that may be lost in transit; investigate delivery issues

### 7. Overdue Items by Days Overdue

#### 7a. 1 Day Overdue
- **Alert Type**: `overdue_items_1d`
- **Severity**: Warning
- **Query**: Checkouts with status=OVERDUE and due_date 1 day ago
- **Fields per item**: Patron, item, due date, days overdue

#### 7b. 7+ Days Overdue
- **Alert Type**: `overdue_items_7d`
- **Severity**: Warning
- **Query**: Checkouts with status=OVERDUE and due_date 7+ days ago
- **Fields per item**: Patron, item, due date, days overdue

#### 7c. 14+ Days Overdue
- **Alert Type**: `overdue_items_14d`
- **Severity**: Critical
- **Query**: Checkouts with status=OVERDUE and due_date 14+ days ago
- **Fields per item**: Patron, item, due date, days overdue

#### 7d. 30+ Days Overdue
- **Alert Type**: `overdue_items_30d`
- **Severity**: Critical
- **Query**: Checkouts with status=OVERDUE and due_date 30+ days ago
- **Fields per item**: Patron, item, due date, days overdue

**Use Case**: Prioritized escalation of overdue item recovery; send notices, charge fines

## API Usage

### Get Morning Dashboard (Real-time)

```bash
curl -X GET "http://localhost:8000/api/v1/staff/morning-dashboard" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response Format**:
```json
{
  "generated_at": "2026-02-04T08:30:00.000000+00:00",
  "total_alerts": 45,
  "alerts_by_severity": {
    "critical": 5,
    "warning": 18,
    "info": 22
  },
  "alerts": [
    {
      "type": "items_due_today",
      "count": 12,
      "description": "12 item(s) due today - good for phone call reminders",
      "severity": "warning",
      "items": [
        {
          "patron_name": "John Doe",
          "patron_email": "john@example.com",
          "patron_phone": "+1-555-0123",
          "item_title": "The Great Gatsby",
          "item_barcode": "978-0743273565",
          "due_date": "2026-02-04",
          "checkout_id": 12345
        }
      ],
      "more_available": false,
      "total_items": 12
    },
    {
      "type": "holds_ready_expiring_soon",
      "count": 8,
      "description": "8 hold(s) ready for pickup expiring within 7 days",
      "severity": "warning",
      "items": [...]
    }
  ]
}
```

## Staff Notification Preferences

Staff can customize their daily alert settings:

### Update Notification Preferences

```bash
curl -X PUT "http://localhost:8000/api/v1/notifications/preferences" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d {
    "email_staff_daily_alert": true,
    "staff_daily_alert_time": "07:00",
    "staff_daily_alert_days": ["monday", "tuesday", "wednesday", "thursday", "friday"]
  }
```

**Available Preferences**:
- `email_staff_daily_alert` (boolean): Enable/disable daily alerts (default: true)
- `staff_daily_alert_time` (HH:MM string): Preferred delivery time (default: "07:00")
- `staff_daily_alert_days` (JSON array): Days to receive alerts (default: Mon-Fri)
  - Supported values: "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"

## Scheduled Job Details

### Daily Operational Alerts Job

- **Job ID**: `daily_operational_alerts`
- **Schedule**: Daily at 7:05 AM (configurable via `SCHEDULER_TIMEZONE` in settings)
- **Grace Period**: 1 hour (allows up to 1 hour for job to start)
- **Actions**:
  1. Generate morning dashboard with all alert types
  2. Query all staff members (STAFF and ADMIN roles)
  3. Check individual notification preferences
  4. Render HTML email for each staff member
  5. Queue notifications in notification queue
  6. Notification service handles actual email sending

### Job Execution Tracking

The job execution is tracked in logs and `job_failure` table:
- Success count: Number of staff members who received alerts
- Total alerts count: Total alerts generated
- Execution time: When the job ran
- Errors: Any errors during processing

## Database Schema Changes

### New Columns in `notification_preferences`

```sql
ALTER TABLE notification_preferences ADD COLUMN email_staff_daily_alert BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE notification_preferences ADD COLUMN staff_daily_alert_time VARCHAR(5) NOT NULL DEFAULT '07:00';
ALTER TABLE notification_preferences ADD COLUMN staff_daily_alert_days JSON NOT NULL DEFAULT '["monday", "tuesday", "wednesday", "thursday", "friday"]';
```

### Migration

Run the Alembic migration:
```bash
cd backend
alembic upgrade head
```

Migration file: `alembic/versions/da001_add_staff_daily_alert_preferences.py`

## Frontend Integration Example

### React Component Example

```typescript
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { staffDashboardApi } from '@/services/api/staff-dashboard-api';

export const StaffMorningDashboard: React.FC = () => {
  const {
    data: dashboard,
    isLoading,
    error,
    refetch
  } = useQuery(
    ['staff-morning-dashboard'],
    () => staffDashboardApi.getMorningDashboard(),
    {
      refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
      staleTime: 2 * 60 * 1000, // Consider data stale after 2 minutes
    }
  );

  if (isLoading) return <div>Loading morning dashboard...</div>;
  if (error) return <div>Error loading dashboard</div>;
  if (!dashboard) return null;

  const getSeverityColor = (severity: string) => {
    const colors = {
      critical: 'bg-red-50 border-red-200',
      warning: 'bg-yellow-50 border-yellow-200',
      info: 'bg-blue-50 border-blue-200',
    };
    return colors[severity] || colors.info;
  };

  const getSeverityIcon = (severity: string) => {
    const icons = {
      critical: '🚨',
      warning: '⚠️',
      info: 'ℹ️',
    };
    return icons[severity] || icons.info;
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Morning Operations Dashboard</h1>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 p-4 rounded border-l-4 border-red-500">
          <div className="text-sm text-gray-600">Critical Alerts</div>
          <div className="text-2xl font-bold text-red-600">
            {dashboard.alerts_by_severity.critical}
          </div>
        </div>
        <div className="bg-yellow-50 p-4 rounded border-l-4 border-yellow-500">
          <div className="text-sm text-gray-600">Warnings</div>
          <div className="text-2xl font-bold text-yellow-600">
            {dashboard.alerts_by_severity.warning}
          </div>
        </div>
        <div className="bg-blue-50 p-4 rounded border-l-4 border-blue-500">
          <div className="text-sm text-gray-600">Info</div>
          <div className="text-2xl font-bold text-blue-600">
            {dashboard.alerts_by_severity.info}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {dashboard.alerts.map((alert, index) => (
          <div
            key={index}
            className={`p-4 rounded border-l-4 ${getSeverityColor(alert.severity)}`}
          >
            <div className="flex items-start">
              <span className="text-2xl mr-3">{getSeverityIcon(alert.severity)}</span>
              <div className="flex-1">
                <h3 className="font-bold text-lg">{alert.description}</h3>
                <p className="text-sm text-gray-600 mt-1">Count: {alert.count}</p>

                {alert.total_items > 0 && (
                  <div className="mt-3 bg-white bg-opacity-50 p-2 rounded text-sm">
                    <details>
                      <summary className="cursor-pointer font-semibold">
                        View items ({alert.total_items} total)
                        {alert.more_available && ' - showing 20 of ' + alert.total_items}
                      </summary>
                      <ul className="mt-2 space-y-2 text-xs">
                        {alert.items.map((item, idx) => (
                          <li key={idx} className="bg-white p-2 rounded">
                            {item.patron_name} - {item.item_title}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 text-xs text-gray-500">
        Generated: {new Date(dashboard.generated_at).toLocaleString()}
      </div>
    </div>
  );
};
```

### TypeScript API Service

```typescript
// services/api/staff-dashboard-api.ts
import { apiClient } from './client';

export interface AlertItem {
  [key: string]: any;
}

export interface Alert {
  type: string;
  count: number;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  items: AlertItem[];
  more_available: boolean;
  total_items: number;
}

export interface MorningDashboardResponse {
  generated_at: string;
  total_alerts: number;
  alerts_by_severity: {
    critical: number;
    warning: number;
    info: number;
  };
  alerts: Alert[];
}

export const staffDashboardApi = {
  async getMorningDashboard(): Promise<MorningDashboardResponse> {
    const response = await apiClient.get('/api/v1/staff/morning-dashboard');
    return response.data;
  },

  async updateAlertPreferences(preferences: {
    email_staff_daily_alert: boolean;
    staff_daily_alert_time: string;
    staff_daily_alert_days: string[];
  }) {
    const response = await apiClient.put('/api/v1/notifications/preferences', preferences);
    return response.data;
  },
};
```

## Testing the Implementation

### Manual Testing

1. **Test API Endpoint**:
   ```bash
   # Get morning dashboard
   curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/api/v1/staff/morning-dashboard | jq .
   ```

2. **Test Scheduled Job** (manually trigger):
   ```bash
   # In backend container or Python REPL
   from app.services.scheduler_service import send_daily_operational_alerts
   import asyncio
   asyncio.run(send_daily_operational_alerts())
   ```

3. **Check Notification Queue**:
   ```sql
   -- View queued notifications
   SELECT * FROM notification_queue
   WHERE notification_type = 'staff_daily_alert'
   ORDER BY created_at DESC
   LIMIT 10;
   ```

4. **Check Notification History**:
   ```sql
   -- View sent notifications
   SELECT user_id, notification_type, sent_at, success
   FROM notification_history
   WHERE notification_type = 'staff_daily_alert'
   ORDER BY sent_at DESC
   LIMIT 10;
   ```

### Unit Tests

Example test cases:

```python
# tests/test_daily_alerts_service.py

import pytest
from datetime import date, datetime, timezone
from app.services.daily_alerts_service import DailyAlertsService

@pytest.mark.asyncio
async def test_generate_morning_dashboard(db_session):
    """Test complete dashboard generation"""
    dashboard = await DailyAlertsService.generate_morning_dashboard(db_session)

    assert dashboard is not None
    assert dashboard.total_alerts >= 0
    assert len(dashboard.alerts) >= 0

@pytest.mark.asyncio
async def test_items_due_today_alert(db_session):
    """Test items due today alert generation"""
    # Create test checkout due today
    dashboard = await DailyAlertsService.generate_morning_dashboard(db_session)

    due_today_alert = next(
        (a for a in dashboard.alerts if a.alert_type == 'items_due_today'),
        None
    )
    assert due_today_alert is not None

@pytest.mark.asyncio
async def test_alert_severity_levels(db_session):
    """Test that alerts have correct severity levels"""
    dashboard = await DailyAlertsService.generate_morning_dashboard(db_session)

    for alert in dashboard.alerts:
        assert alert.severity in ['critical', 'warning', 'info']
```

## Configuration

### Environment Variables

```bash
# Scheduler settings
SCHEDULER_ENABLED=true
SCHEDULER_TIMEZONE=America/Chicago
SCHEDULER_JOB_STORE=sqlalchemy  # Use persistent storage

# Email settings (for alert notifications)
SENDGRID_API_KEY=sg_...
SENDGRID_FROM_EMAIL=alerts@library.local
```

### Settings in database

Staff can customize alert timing and frequency via notification preferences UI.

## Troubleshooting

### Alerts not being generated

1. Check scheduler is enabled: `SCHEDULER_ENABLED=true`
2. Check job exists: Query `apscheduler_jobs` table
3. Check job logs: View `job_failure` table for errors
4. Check time zone: Ensure `SCHEDULER_TIMEZONE` is correct
5. Manually trigger: Run `send_daily_operational_alerts()` directly

### Notifications not being sent

1. Check notification queue: `SELECT * FROM notification_queue WHERE notification_type = 'staff_daily_alert'`
2. Check preferences: Verify `email_staff_daily_alert = true` in `notification_preferences`
3. Check email service: Verify SendGrid configuration and API key
4. Check logs: Look for notification sending errors

### Missing alert data

1. Verify data exists: Query respective tables (checkouts, holds, users, events)
2. Check status values: Ensure they match expected enums (e.g., `CheckoutStatus.active`)
3. Check dates: Ensure time zone handling is correct

## Performance Considerations

- **Database Queries**: Each alert type uses separate, optimized queries
- **Real-time vs Cached**: Dashboard endpoint queries real-time data (no caching)
- **Notification Queue**: Scheduled job queues notifications; email sending is async
- **Limits**: Alert items limited to 20 per alert type in API response (full list available on request)

## Future Enhancements

1. **Custom Alert Thresholds**: Staff can configure sensitivity levels
2. **SMS Alerts**: Send critical alerts via SMS
3. **Dashboard Widget**: Add to staff dashboard UI
4. **Export Reports**: Generate PDF/Excel reports from alert data
5. **Historical Trends**: Track alert metrics over time
6. **Integration with Slack/Teams**: Send alerts to communication platforms
