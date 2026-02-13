# Panic Alert Notifications - Deployment Guide

## Overview

This guide covers the deployment of panic alert email/SMS notifications for the Little Schitt Creek Library system. This is a **safety-critical feature** - follow all steps carefully.

---

## Pre-Deployment Checklist

- [ ] Backup database: `pg_dump lsc_db > backup_panic_alerts_$(date +%Y%m%d).sql`
- [ ] Verify SendGrid API key is configured: `SENDGRID_API_KEY` in environment
- [ ] Test database connection
- [ ] Verify application is not under heavy load

---

## Deployment Steps

### Step 1: Run Database Migration

```bash
cd /opt/lsc/backend

# Check current migration state
alembic current

# Run the migration
alembic upgrade head

# Verify migration succeeded
alembic current
# Should show: 003_add_panic_alert_timestamps
```

**Verify the migration:**
```bash
# Check that columns were added
psql -d lsc_db -c "\d panic_alerts"

# Should show:
#  created_at | timestamp with time zone
#  updated_at | timestamp with time zone
```

### Step 2: Restart Application

```bash
# If using systemd
sudo systemctl restart lsc-backend

# Or if using Docker
docker-compose restart backend

# Verify application started successfully
tail -f /var/log/lsc/backend.log
# Or
docker logs -f lsc-backend
```

### Step 3: Verify Import Success

```bash
# Test that the updated models load without errors
cd /opt/lsc/backend
python3 << EOF
from app.models.panic_alert import PanicAlert
from app.services.panic_alert_service import PanicAlertService
from app.services.unified_notification_service import UnifiedNotificationService, NotificationType

# Check that PANIC_ALERT type exists
print("PANIC_ALERT type:", NotificationType.PANIC_ALERT)
print("✓ Imports successful")
EOF
```

### Step 4: Configure Staff Notification Preferences

Staff members must configure their panic alert notification preferences via the API:

```bash
# Example: Set preferences for a staff member (user_id=5)
curl -X POST http://localhost:8000/api/v1/panic-alerts/preferences/me \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "receive_panic_alerts": true,
    "notify_via_email": true,
    "notify_via_sms": false,
    "notify_via_in_app": true,
    "notify_for_all_branches": true,
    "sound_enabled": false,
    "vibration_enabled": true
  }'
```

**Recommended:** Have at least 2-3 managers/security staff configure preferences before going live.

### Step 5: Test with Sample Alert

**IMPORTANT:** Create a test alert to verify notifications work:

```bash
# Trigger a test panic alert (use a test staff account)
curl -X POST http://localhost:8000/api/v1/panic-alerts \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activation_source": "keyboard_shortcut",
    "situation_notes": "TEST ALERT - Please ignore",
    "metadata": {"test": true}
  }'
```

**Verify:**
1. Check email inbox for recipients - should receive urgent red-styled email
2. Check application logs for notification sending:
   ```bash
   grep "Panic alert PA-" /var/log/lsc/backend.log
   ```
3. Check `notification_queue` and `notification_history` tables:
   ```sql
   SELECT * FROM notification_queue WHERE notification_type = 'panic_alert';
   SELECT * FROM notification_history WHERE notification_type = 'panic_alert';
   ```

4. Acknowledge the test alert:
   ```bash
   curl -X PATCH http://localhost:8000/api/v1/panic-alerts/{alert_id}/acknowledge \
     -H "Authorization: Bearer <STAFF_TOKEN>"
   ```

---

## Rollback Plan

If issues occur, rollback the migration:

```bash
cd /opt/lsc/backend

# Rollback to previous version
alembic downgrade 002_add_catalog_item_columns

# Restart application
sudo systemctl restart lsc-backend
# Or
docker-compose restart backend

# Restore from backup if needed
psql lsc_db < backup_panic_alerts_YYYYMMDD.sql
```

---

## Post-Deployment Monitoring

### Monitor for 24 Hours

1. **Check logs for errors:**
   ```bash
   tail -f /var/log/lsc/backend.log | grep -i "panic\|error"
   ```

2. **Monitor notification delivery:**
   ```sql
   -- Check panic alert notifications in last 24 hours
   SELECT
       COUNT(*) as total_notifications,
       status,
       notification_type
   FROM notification_history
   WHERE notification_type = 'panic_alert'
     AND sent_at >= NOW() - INTERVAL '24 hours'
   GROUP BY status, notification_type;
   ```

3. **Check for failed notifications:**
   ```sql
   SELECT * FROM notification_queue
   WHERE notification_type = 'panic_alert'
     AND status = 'failed';
   ```

### Set Up Alerts

Create monitoring alerts for:
- Panic alert notification failures
- Panic alerts with no recipients
- Panic alerts not acknowledged within 5 minutes

---

## Files Modified

1. **Database:**
   - `alembic/versions/003_add_panic_alert_timestamps.py` (NEW)
   - `panic_alerts` table - added `created_at`, `updated_at` columns

2. **Models:**
   - `app/models/panic_alert.py` - Added TimestampMixin
   - `app/models/notification.py` - Added PANIC_ALERT enum value

3. **Services:**
   - `app/services/panic_alert_service.py` - Implemented notification sending
   - `app/services/unified_notification_service.py` - Added PANIC_ALERT type and template

---

## Troubleshooting

### Issue: Migration fails with "column already exists"

**Solution:** The migration was already partially applied. Check column existence:
```sql
\d panic_alerts
```

If columns exist, mark migration as complete:
```bash
alembic stamp 003_add_panic_alert_timestamps
```

### Issue: Notifications not being sent

**Checks:**
1. Verify SendGrid API key: `echo $SENDGRID_API_KEY`
2. Check staff have configured preferences:
   ```sql
   SELECT user_id, receive_panic_alerts, notify_via_email
   FROM panic_alert_notification_preferences;
   ```
3. Check application logs for errors
4. Verify `notification_queue` has pending records

### Issue: Email template looks broken

**Solution:** The template uses double curly braces `{{variable}}` for formatting. Check that the context_data dictionary contains all required keys:
- `alert_number`
- `location`
- `triggered_at`
- `staff_name`
- `alert_url`
- `situation_notes`

---

## Security Considerations

- **PII Protection:** Situation notes may contain sensitive information - ensure database encryption
- **Access Control:** Only staff can trigger panic alerts and configure preferences
- **Audit Trail:** All notifications logged in `notification_history` table
- **Rate Limiting:** Consider adding rate limits to prevent panic button spam

---

## Next Steps

After successful deployment:

1. **Staff Training:**
   - Train staff on how to trigger panic alerts (keyboard shortcut: Ctrl+Shift+H)
   - Train managers on acknowledging and resolving alerts
   - Conduct panic alert drill

2. **Monitor Performance:**
   - Track notification delivery latency
   - Monitor false positive rate
   - Gather staff feedback on notification effectiveness

3. **Future Enhancements:**
   - Implement SMS sending (currently just logs intent)
   - Add WebSocket real-time notifications
   - Implement escalation if alert not acknowledged within 5 minutes
   - Add panic alert dashboard for security staff

---

## Contact

For issues during deployment:
- Check logs first: `/var/log/lsc/backend.log`
- Review this guide's troubleshooting section
- Contact development team with specific error messages

---

**Deployment completed:** __________ (date/time)
**Deployed by:** __________
**Test alert sent:** [ ] Yes [ ] No
**Staff trained:** [ ] Yes [ ] No
