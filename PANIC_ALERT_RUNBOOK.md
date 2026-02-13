# Panic Alert System Runbook

## Overview

The Panic Alert System provides discreet emergency notifications for staff safety. When a staff member triggers a panic alert, it silently notifies managers and security personnel via email, SMS, and in-app notifications without any visible indication on the staff member's screen.

**Critical Features:**
- High-priority notifications bypass Do Not Disturb settings
- Encrypted situation notes
- Multi-channel delivery (email, SMS, in-app)
- Real-time WebSocket notifications
- Branch-based filtering
- Acknowledgment and resolution tracking

---

## Manual Testing

### Test 1: Trigger Panic Alert

#### Prerequisites
- Valid staff user account with authentication token
- Database running and accessible
- Notification service configured (SendGrid API key set)

#### Test Steps

```bash
# 1. Get authentication token
AUTH_TOKEN=$(curl -X POST http://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "staff_user",
    "password": "staff_password"
  }' | jq -r '.access_token')

# 2. Trigger panic alert
curl -X POST http://localhost/api/v1/panic-alerts \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "activation_source": "keyboard",
    "situation_notes": "Test alert - please ignore",
    "metadata": {
      "device": "workstation-1",
      "location": "front_desk",
      "browser": "Chrome"
    }
  }' | jq

# Expected Response:
# {
#   "id": 1,
#   "triggered_by_user_id": 123,
#   "status": "active",
#   "activation_source": "keyboard",
#   "situation_notes": "Test alert - please ignore",
#   "created_at": "2026-02-13T10:30:00Z",
#   ...
# }

# 3. Verify alert was created in database
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT id, status, activation_source, created_at
FROM panic_alerts
ORDER BY created_at DESC
LIMIT 1;
"
```

### Test 2: List Active Alerts

```bash
# Get all active panic alerts
curl -X GET http://localhost/api/v1/panic-alerts \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq

# Filter by branch
curl -X GET "http://localhost/api/v1/panic-alerts?branch_id=1" \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq

# Expected: Array of active panic alerts
```

### Test 3: Acknowledge Alert

```bash
# Acknowledge a panic alert (as responding staff member)
ALERT_ID=1

curl -X PATCH http://localhost/api/v1/panic-alerts/$ALERT_ID/acknowledge \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq

# Expected Response:
# {
#   "id": 1,
#   "status": "acknowledged",
#   "acknowledged_by_user_id": 456,
#   "acknowledged_at": "2026-02-13T10:35:00Z",
#   ...
# }
```

### Test 4: Resolve Alert

```bash
# Resolve a panic alert (situation handled)
curl -X PATCH http://localhost/api/v1/panic-alerts/$ALERT_ID/resolve \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "resolution_notes": "False alarm - patron was asking about library card"
  }' | jq

# Expected Response:
# {
#   "id": 1,
#   "status": "resolved",
#   "resolution_notes": "False alarm...",
#   "resolved_at": "2026-02-13T10:40:00Z",
#   ...
# }
```

### Test 5: Configure Notification Preferences

```bash
# Get current preferences
curl -X GET http://localhost/api/v1/panic-alerts/preferences/me \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq

# Set notification preferences
curl -X POST http://localhost/api/v1/panic-alerts/preferences/me \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "receive_panic_alerts": true,
    "notify_via_email": true,
    "notify_via_sms": false,
    "notify_via_in_app": true,
    "notify_for_all_branches": true,
    "branch_ids": [],
    "sound_enabled": true,
    "vibration_enabled": false
  }' | jq

# Expected: Preferences object with updated settings
```

### Test 6: Email Notification Test

```bash
# Manually test email notification delivery
docker exec -it lsc-backend python3 << 'EOF'
import asyncio
from app.core.database import AsyncSessionLocal
from app.models.panic_alert import PanicAlert, PanicAlertStatus
from app.services.panic_alert_service import PanicAlertService
from app.core.datetime_utils import utc_now

async def test_email():
    async with AsyncSessionLocal() as session:
        # Create test alert
        alert = PanicAlert(
            triggered_by_user_id=1,
            branch_id=1,
            activation_source="manual_test",
            situation_notes="Email notification test",
            status=PanicAlertStatus.ACTIVE,
        )
        session.add(alert)
        await session.flush()
        await session.commit()

        # Trigger notifications
        await PanicAlertService._notify_alert_recipients(session, alert)
        print(f"Test alert {alert.id} created and notifications sent")

asyncio.run(test_email())
EOF

# Check email was queued/sent
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT id, notification_type, status, recipient_email, created_at
FROM notification_queue
WHERE notification_type = 'panic_alert'
ORDER BY created_at DESC
LIMIT 5;
"
```

---

## Common Issues and Fixes

### Issue 1: Panic Alert Not Creating

**Symptoms:**
- POST to `/api/v1/panic-alerts` returns 400 or 500 error
- No alert appears in database

**Diagnosis:**
```bash
# 1. Check backend logs
docker logs lsc-backend --tail=50 | grep -i "panic"

# 2. Verify user is authenticated
curl -X GET http://localhost/api/v1/auth/me \
  -H "Authorization: Bearer $AUTH_TOKEN"

# 3. Check database connectivity
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT tablename FROM pg_tables WHERE tablename = 'panic_alerts';
"

# 4. Verify panic_alerts table exists and has correct schema
docker exec lsc-database psql -U lsc -d lsc_library -c "\d panic_alerts"
```

**Solutions:**

```bash
# Solution 1: Run missing migration
docker exec lsc-backend alembic upgrade head

# Solution 2: Verify enum values are correct
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT enumlabel FROM pg_enum
WHERE enumtypid = 'panic_alert_status'::regtype;
"

# Solution 3: Check for database locks
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT pid, usename, state, query
FROM pg_stat_activity
WHERE datname = 'lsc_library' AND state != 'idle';
"

# Solution 4: Restart backend service
docker-compose -f docker-compose.prod.yml restart backend
```

### Issue 2: Email Notifications Not Sending

**Symptoms:**
- Alert created successfully
- No email received by notified users
- No errors in logs

**Diagnosis:**
```bash
# 1. Check SendGrid API key is set
docker exec lsc-backend python -c "
from app.core.config import get_settings
settings = get_settings()
print(f'SendGrid API key configured: {bool(settings.sendgrid_api_key)}')
print(f'From email: {settings.from_email}')
"

# 2. Check notification queue
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  notification_type,
  status,
  COUNT(*) as count,
  MAX(created_at) as last_created
FROM notification_queue
WHERE notification_type = 'panic_alert'
GROUP BY notification_type, status;
"

# 3. Check notification history for failures
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT id, status, error_message, sent_at
FROM notification_history
WHERE notification_type = 'panic_alert'
ORDER BY created_at DESC
LIMIT 10;
"

# 4. Test SendGrid connectivity
docker exec lsc-backend python3 << 'EOF'
import asyncio
from app.core.email import send_email

async def test():
    try:
        result = await send_email(
            to_email='test@example.com',
            subject='LSC Panic Alert Test',
            html_content='<h1>Test Email</h1><p>This is a test.</p>'
        )
        print(f'Email sent successfully: {result}')
    except Exception as e:
        print(f'Email send failed: {e}')

asyncio.run(test())
EOF
```

**Solutions:**

```bash
# Solution 1: Set SendGrid API key
# Edit .env.production:
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@yourdomain.com

# Restart backend
docker-compose -f docker-compose.prod.yml restart backend

# Solution 2: Verify sender email in SendGrid
# Visit: https://app.sendgrid.com/settings/sender_auth
# Ensure FROM_EMAIL is verified

# Solution 3: Check notification preferences
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  user_id,
  receive_panic_alerts,
  notify_via_email,
  notify_for_all_branches
FROM panic_alert_notification_preferences
WHERE receive_panic_alerts = true;
"

# If no users have preferences set, create default for managers
docker exec lsc-backend python3 << 'EOF'
import asyncio
from app.core.database import AsyncSessionLocal
from app.models.panic_alert import PanicAlertNotificationPreferences
from app.models.user import User, UserRole
from sqlalchemy.future import select

async def create_default_prefs():
    async with AsyncSessionLocal() as session:
        # Get all staff/manager users
        result = await session.execute(
            select(User).where(User.role.in_([UserRole.STAFF, UserRole.MANAGER]))
        )
        users = result.scalars().all()

        for user in users:
            # Check if preferences exist
            existing = await session.execute(
                select(PanicAlertNotificationPreferences)
                .where(PanicAlertNotificationPreferences.user_id == user.id)
            )
            if not existing.scalar_one_or_none():
                prefs = PanicAlertNotificationPreferences(
                    user_id=user.id,
                    receive_panic_alerts=True,
                    notify_via_email=True,
                    notify_via_in_app=True,
                    notify_for_all_branches=True,
                )
                session.add(prefs)
                print(f'Created preferences for user {user.id} ({user.email})')

        await session.commit()
        print('Default notification preferences created')

asyncio.run(create_default_prefs())
EOF

# Solution 4: Manually retry failed notifications
docker exec lsc-backend python3 << 'EOF'
import asyncio
from app.core.database import AsyncSessionLocal
from app.models.notification import NotificationQueue, NotificationStatus
from app.services.unified_notification_service import UnifiedNotificationService
from sqlalchemy.future import select

async def retry_failed():
    async with AsyncSessionLocal() as session:
        # Get failed panic alert notifications
        result = await session.execute(
            select(NotificationQueue)
            .where(
                NotificationQueue.notification_type == 'panic_alert',
                NotificationQueue.status == NotificationStatus.FAILED
            )
            .limit(10)
        )
        failed_notifications = result.scalars().all()

        service = UnifiedNotificationService()
        for notif in failed_notifications:
            try:
                # Retry sending
                await service.send_templated(
                    notification_type=notif.notification_type,
                    recipient_email=notif.recipient_email,
                    context_data=notif.context_data,
                    user_id=notif.user_id,
                    db=session,
                )
                print(f'Retried notification {notif.id}')
            except Exception as e:
                print(f'Retry failed for notification {notif.id}: {e}')

asyncio.run(retry_failed())
EOF
```

### Issue 3: Alerts Not Appearing in Real-Time

**Symptoms:**
- Alert created but not showing immediately in UI
- WebSocket connection issues

**Diagnosis:**
```bash
# 1. Check WebSocket connections
docker logs lsc-backend | grep -i "websocket"

# 2. Test WebSocket endpoint
# Use browser console or wscat
wscat -c "ws://localhost/ws/patron-notifications?token=$AUTH_TOKEN"

# 3. Check event store
docker exec lsc-backend python3 << 'EOF'
from app.infrastructure.event_store.store import EventStore
store = EventStore()
print(f'Event store subscribers: {len(store._subscribers)}')
EOF
```

**Solutions:**

```bash
# Solution 1: Verify WebSocket manager started
docker logs lsc-backend | grep "Patron WebSocket manager started"

# Solution 2: Restart backend to reinitialize WebSocket
docker-compose -f docker-compose.prod.yml restart backend

# Solution 3: Check frontend WebSocket connection
# In browser console (on staff dashboard):
# WebSocket connection should show "OPEN" state
```

### Issue 4: High Memory Usage from Panic Alert System

**Symptoms:**
- Backend container using excessive memory
- Slow response times
- Notification queue building up

**Diagnosis:**
```bash
# 1. Check notification queue size
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT status, COUNT(*) as count
FROM notification_queue
GROUP BY status;
"

# 2. Check memory usage
docker stats lsc-backend --no-stream

# 3. Check for notification backlog
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT COUNT(*) as pending_count
FROM notification_queue
WHERE status = 'pending' AND created_at < NOW() - INTERVAL '1 hour';
"
```

**Solutions:**

```bash
# Solution 1: Clear old notifications
docker exec lsc-database psql -U lsc -d lsc_library -c "
DELETE FROM notification_queue
WHERE status IN ('sent', 'failed')
  AND created_at < NOW() - INTERVAL '30 days';
"

# Solution 2: Archive to notification_history
docker exec lsc-database psql -U lsc -d lsc_library -c "
INSERT INTO notification_history
  (notification_type, recipient_email, status, sent_at, created_at)
SELECT notification_type, recipient_email, status, sent_at, created_at
FROM notification_queue
WHERE status = 'sent' AND created_at < NOW() - INTERVAL '7 days';

DELETE FROM notification_queue
WHERE status = 'sent' AND created_at < NOW() - INTERVAL '7 days';
"

# Solution 3: Restart notification processing
docker-compose -f docker-compose.prod.yml restart backend
```

### Issue 5: Panic Alerts Not Bypassing DND Hours

**Symptoms:**
- Email notifications delayed until DND hours end
- Not receiving alerts during configured quiet hours

**Diagnosis:**
```bash
# 1. Check if notification is marked as high priority
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT notification_type, priority, status
FROM notification_queue
WHERE notification_type = 'panic_alert'
ORDER BY created_at DESC
LIMIT 5;
"

# 2. Verify panic alert notification type configuration
docker exec lsc-backend python3 << 'EOF'
from app.services.unified_notification_service import NotificationType
print(f'Panic alert type: {NotificationType.PANIC_ALERT}')
EOF
```

**Solutions:**

```bash
# Solution 1: Verify UnifiedNotificationService treats panic alerts as high priority
# Check app/services/unified_notification_service.py:
# PANIC_ALERT should be in HIGH_PRIORITY_TYPES

# Solution 2: Force immediate send for pending panic alerts
docker exec lsc-backend python3 << 'EOF'
import asyncio
from app.core.database import AsyncSessionLocal
from app.models.notification import NotificationQueue, NotificationStatus
from app.services.unified_notification_service import UnifiedNotificationService
from sqlalchemy.future import select

async def force_send():
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(NotificationQueue)
            .where(
                NotificationQueue.notification_type == 'panic_alert',
                NotificationQueue.status == NotificationStatus.PENDING
            )
        )
        pending = result.scalars().all()

        service = UnifiedNotificationService()
        for notif in pending:
            await service.send_templated(
                notification_type=notif.notification_type,
                recipient_email=notif.recipient_email,
                context_data=notif.context_data,
                user_id=notif.user_id,
                db=session,
            )
            print(f'Sent pending panic alert notification {notif.id}')

asyncio.run(force_send())
EOF
```

---

## Email Notification Troubleshooting

### Verify SendGrid Configuration

```bash
# 1. Check SendGrid API key is valid
curl -X GET "https://api.sendgrid.com/v3/scopes" \
  -H "Authorization: Bearer $SENDGRID_API_KEY" \
  -H "Content-Type: application/json"

# Expected: JSON response with scopes

# 2. Verify sender authentication
curl -X GET "https://api.sendgrid.com/v3/verified_senders" \
  -H "Authorization: Bearer $SENDGRID_API_KEY"

# Expected: List of verified sender emails
```

### Check Email Templates

```bash
# Verify panic alert email template exists
docker exec lsc-backend ls -la backend/app/templates/email/

# Expected files:
# - panic_alert.html
# - panic_alert_subject.txt

# View panic alert template
docker exec lsc-backend cat backend/app/templates/email/panic_alert.html
```

### Test Email Delivery

```bash
# Send test panic alert email
docker exec lsc-backend python3 << 'EOF'
import asyncio
from app.services.unified_notification_service import (
    UnifiedNotificationService,
    NotificationType,
)

async def test():
    service = UnifiedNotificationService()

    context = {
        "alert_number": "PA-000001",
        "location": "Main Branch - Front Desk",
        "triggered_at": "2026-02-13 10:30:00 UTC",
        "staff_name": "Test User",
        "alert_url": "https://yourdomain.com/staff/panic-alerts/1",
        "situation_notes": "<p><strong>Test Alert</strong></p>",
    }

    try:
        result = await service.send_templated(
            notification_type=NotificationType.PANIC_ALERT,
            recipient_email="admin@example.com",
            context_data=context,
        )
        print(f"Test email sent: {result}")
    except Exception as e:
        print(f"Failed to send test email: {e}")
        import traceback
        traceback.print_exc()

asyncio.run(test())
EOF
```

### Monitor Email Delivery

```bash
# Check SendGrid activity
# Visit: https://app.sendgrid.com/email_activity
# Filter by: subject contains "PANIC ALERT"

# Check recent email sends from database
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  id,
  notification_type,
  recipient_email,
  status,
  sent_at,
  error_message
FROM notification_history
WHERE notification_type = 'panic_alert'
ORDER BY created_at DESC
LIMIT 20;
"
```

---

## Performance Tuning Tips

### Optimize Database Queries

```sql
-- Add index for faster panic alert lookups
CREATE INDEX CONCURRENTLY idx_panic_alerts_status_created
ON panic_alerts(status, created_at DESC)
WHERE status IN ('active', 'acknowledged');

-- Add index for notification preferences
CREATE INDEX CONCURRENTLY idx_panic_alert_prefs_receive
ON panic_alert_notification_preferences(receive_panic_alerts)
WHERE receive_panic_alerts = true;

-- Analyze tables
ANALYZE panic_alerts;
ANALYZE panic_alert_notification_preferences;
```

### Tune Notification Processing

```python
# In app/services/panic_alert_service.py, optimize _notify_alert_recipients:

# 1. Use eager loading to reduce queries
query = select(PanicAlertNotificationPreferences).options(
    joinedload(PanicAlertNotificationPreferences.user)
).where(PanicAlertNotificationPreferences.receive_panic_alerts == True)

# 2. Batch email sends if multiple recipients
# 3. Use async tasks for non-critical operations
```

### Monitor Performance

```bash
# Check panic alert query performance
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  query,
  calls,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
WHERE query LIKE '%panic_alert%'
ORDER BY mean_exec_time DESC
LIMIT 10;
"

# Monitor notification queue processing time
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  notification_type,
  AVG(EXTRACT(EPOCH FROM (sent_at - created_at))) as avg_processing_seconds
FROM notification_history
WHERE notification_type = 'panic_alert'
  AND sent_at IS NOT NULL
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY notification_type;
"
```

### Reduce Email Notification Latency

```bash
# 1. Increase SendGrid API timeout (if slow)
# Edit app/core/email.py:
# timeout = ClientTimeout(total=10)  # Increase from default 5s

# 2. Enable connection pooling for SendGrid requests
# Use aiohttp connector with connection pooling

# 3. Monitor SendGrid API latency
docker logs lsc-backend | grep "Email sent" | tail -20

# 4. Use async batch sending for multiple recipients
# Instead of sequential sends, use asyncio.gather()
```

---

## Security Considerations

### Encrypt Situation Notes

```bash
# Verify PII encryption is enabled
docker exec lsc-backend python -c "
from app.core.config import get_settings
settings = get_settings()
print(f'PII encryption enabled: {settings.pii_encryption_enabled}')
print(f'Encryption key configured: {bool(settings.pii_encryption_key)}')
"

# If not enabled, enable it:
# Edit .env.production:
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=<generated_key>

# Restart backend
docker-compose -f docker-compose.prod.yml restart backend
```

### Audit Panic Alert Access

```sql
-- Track who viewed panic alerts
CREATE TABLE IF NOT EXISTS panic_alert_audit_log (
  id SERIAL PRIMARY KEY,
  panic_alert_id INTEGER REFERENCES panic_alerts(id),
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Log all panic alert views
-- (Add middleware in app/api/v1/panic_alert.py)
```

### Limit Panic Alert Retention

```sql
-- Auto-archive resolved alerts after 90 days
DELETE FROM panic_alerts
WHERE status = 'resolved'
  AND resolved_at < NOW() - INTERVAL '90 days';

-- Or move to archive table
INSERT INTO panic_alerts_archive
SELECT * FROM panic_alerts
WHERE status = 'resolved'
  AND resolved_at < NOW() - INTERVAL '90 days';

DELETE FROM panic_alerts
WHERE status = 'resolved'
  AND resolved_at < NOW() - INTERVAL '90 days';
```

### Rate Limit Panic Alerts

```python
# In app/api/v1/panic_alert.py, add rate limiting:
from app.core.rate_limit import limiter

@router.post("", response_model=PanicAlertResponse)
@limiter.limit("5/minute")  # Max 5 alerts per minute per user
async def trigger_panic_alert(...):
    # Prevents alert spam/abuse
```

---

## Monitoring and Alerting

### Key Metrics

```bash
# 1. Active panic alerts
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT COUNT(*) as active_alerts
FROM panic_alerts
WHERE status = 'active';
"

# Alert if > 0 for extended period (>30 min)

# 2. Notification delivery rate
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  COUNT(*) FILTER (WHERE status = 'sent') as sent,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'sent') / COUNT(*), 2) as success_rate
FROM notification_queue
WHERE notification_type = 'panic_alert'
  AND created_at > NOW() - INTERVAL '24 hours';
"

# Alert if success_rate < 95%

# 3. Average alert response time
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  AVG(EXTRACT(EPOCH FROM (acknowledged_at - created_at))) as avg_response_seconds
FROM panic_alerts
WHERE acknowledged_at IS NOT NULL
  AND created_at > NOW() - INTERVAL '7 days';
"

# Alert if avg_response_seconds > 300 (5 minutes)
```

### Set Up Alerts

```bash
# Using Sentry for error tracking
# Configure in .env.production:
SENTRY_DSN=https://key@org.ingest.sentry.io/project

# Using cron for health checks
# Add to crontab:
*/5 * * * * /usr/local/bin/check-panic-alerts.sh

# Sample check-panic-alerts.sh:
#!/bin/bash
ACTIVE_COUNT=$(docker exec lsc-database psql -U lsc -d lsc_library -t -c \
  "SELECT COUNT(*) FROM panic_alerts WHERE status = 'active';")

if [ "$ACTIVE_COUNT" -gt 0 ]; then
  echo "WARNING: $ACTIVE_COUNT active panic alerts" | \
    mail -s "LSC Alert: Active Panic Alerts" admin@example.com
fi
```

---

## Testing Checklist

Before considering panic alert system production-ready:

- [ ] Panic alert creation works (POST /api/v1/panic-alerts)
- [ ] Email notifications send within 5 seconds
- [ ] SMS notifications send (if configured)
- [ ] In-app WebSocket notifications work
- [ ] Notifications bypass DND hours (high priority)
- [ ] Multiple recipients receive notifications
- [ ] Branch filtering works correctly
- [ ] Acknowledge/resolve workflow functions
- [ ] Situation notes are encrypted at rest
- [ ] Alert history is retained properly
- [ ] Performance acceptable (<500ms response time)
- [ ] Database indexes optimized
- [ ] Error handling graceful (no 500 errors)
- [ ] Rollback procedure tested
- [ ] Monitoring and alerts configured
- [ ] Documentation complete and accurate

---

## Additional Resources

- [Production Deployment Guide](/opt/lsc/PRODUCTION_DEPLOYMENT.md)
- [Panic Alert API Documentation](/opt/lsc/backend/app/api/v1/panic_alert.py)
- [Panic Alert Service Code](/opt/lsc/backend/app/services/panic_alert_service.py)
- [Unified Notification Service](/opt/lsc/backend/app/services/unified_notification_service.py)
- [Email Configuration](/opt/lsc/backend/app/core/email.py)

---

**Last Updated:** 2026-02-13
**Version:** 1.0
