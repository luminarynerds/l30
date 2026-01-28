# Hold Expiration Job - Quick Start Guide

## What Was Implemented

The hold expiration background job automatically processes holds that have exceeded their expiration time. This prevents items from getting stuck in "on_hold" status indefinitely.

**What it does every hour:**
1. Finds all expired holds (ready or pending with `expires_at < now`)
2. Marks them as expired
3. Sends notification emails to patrons
4. Advances the hold queue (promotes next pending hold to ready)
5. Releases items back to available if no more holds remain

## Quick Verification

### 1. Check if Scheduler is Running

In your application logs, look for:
```
"Background job scheduler started"
```

And specifically:
```
"hourly_hold_expiration (every hour)"
```

### 2. Check Configuration

Verify these settings are configured:

```python
# In .env or app/core/config.py
SCHEDULER_ENABLED=true
HOLD_EXPIRY_DAYS=7  # Default grace period after hold becomes ready
SCHEDULER_TIMEZONE=UTC
```

### 3. Test the Job Manually

```python
# In Python shell or test script
import asyncio
from app.services.scheduler_service import expire_old_holds

asyncio.run(expire_old_holds())
```

You should see logs like:
```
"Starting hold expiration check"
"Hold expiration check completed"
{
    "holds_expired": 2,
    "queue_advances": 1,
    "items_released": 0,
    "notifications_sent": 3
}
```

## Common Operations

### Create an Expired Hold for Testing

```python
from datetime import datetime, timedelta, timezone
from app.models.circulation import Hold, HoldStatus

now = datetime.now(timezone.utc)
expired_hold = Hold(
    user_id=patron_id,
    item_id=item_id,
    status=HoldStatus.ready,
    position=1,
    created_at=now - timedelta(days=8),
    notified_at=now - timedelta(days=1),
    expires_at=now - timedelta(days=1),  # Expired yesterday
)
db.add(expired_hold)
await db.commit()
```

### Check for Stuck Holds

```sql
-- Find holds that are ready but never expire
SELECT * FROM holds
WHERE status = 'ready'
AND expires_at IS NULL;

-- Find holds that are very old and may have expired
SELECT * FROM holds
WHERE status = 'ready'
AND notified_at < NOW() - INTERVAL '14 days';

-- Find items stuck on_hold with no active holds
SELECT ci.id, ci.title, COUNT(h.id) as hold_count
FROM catalog_items ci
LEFT JOIN holds h ON ci.id = h.item_id
  AND h.status IN ('ready', 'pending')
WHERE ci.status = 'on_hold'
AND COUNT(h.id) = 0
GROUP BY ci.id;
```

### Manually Expire an Old Hold

```sql
UPDATE holds
SET status = 'expired'
WHERE id = hold_id
AND status IN ('ready', 'pending')
AND expires_at < NOW();
```

## Monitoring

### What to Watch

**Application Logs**:
- Look for "Hold expiration check completed" every hour
- Check metrics for `holds_expired` > 0 when testing

**Database**:
```sql
-- Check recent expirations
SELECT id, user_id, item_id, expires_at, status
FROM holds
WHERE status = 'expired'
ORDER BY expires_at DESC
LIMIT 10;

-- Verify queue advancement
SELECT h1.id as expired_hold_id, h2.id as promoted_hold_id
FROM holds h1
JOIN holds h2 ON h1.item_id = h2.item_id
WHERE h1.status = 'expired'
AND h2.status = 'ready'
AND h1.position < h2.position
ORDER BY h1.expires_at DESC;
```

**Email Logs**:
- Check if expiration notification emails are being sent
- Verify subject line contains "expired"

### Expected Hourly Metrics

For a typical library with thousands of items:
- `holds_expired`: 0-10 (depends on hold policies)
- `queue_advances`: 0-5
- `items_released`: 0-3
- `notifications_sent`: 0-15

If these numbers are 0, either:
1. No holds have expired (normal for small libraries)
2. Job isn't running (check logs)
3. Holds don't have `expires_at` set (check hold creation code)

## Troubleshooting

### Holds Not Expiring

**Issue**: Holds past their expiry date but still showing as "ready"

**Diagnosis**:
```sql
SELECT * FROM holds
WHERE expires_at < NOW()
AND status IN ('ready', 'pending')
LIMIT 5;
```

**Solution**:
1. Check if scheduler is running: `SCHEDULER_ENABLED=true`
2. Verify application has started scheduler: Check logs for "started"
3. Run job manually to see errors
4. Check if holds have `expires_at` set (should not be NULL)

### Items Stuck in "on_hold"

**Issue**: Items show as "on_hold" but no active holds exist

**Diagnosis**:
```sql
SELECT ci.id, ci.title
FROM catalog_items ci
WHERE ci.status = 'on_hold'
AND NOT EXISTS (
    SELECT 1 FROM holds h
    WHERE h.item_id = ci.id
    AND h.status IN ('ready', 'pending')
);
```

**Solution**:
1. Check if there are pending holds that haven't been promoted
2. Manually run hold expiration job
3. If still stuck, manually update item:
   ```sql
   UPDATE catalog_items SET status = 'available' WHERE id = item_id;
   ```

### Email Not Sending

**Issue**: Holds expire but patrons don't receive notifications

**Diagnosis**:
- Check logs for "Failed to send hold expired notification"
- Verify email service is configured
- Check patron email address is valid

**Solution**:
1. Email failure doesn't prevent hold expiration (intentional resilience)
2. Check email service logs separately
3. Consider manually sending follow-up emails to affected patrons

### Duplicate Processing by Multiple Instances

**Issue**: Hold expiration notifications sent twice

**Diagnosis**:
- Check logs for multiple "Hold expiration check completed" messages within 1 minute
- Check if you're running multiple scheduler instances

**Solution** (built-in handling):
- Database locking prevents duplicate processing
- If you see duplicates, check database connection pooling
- Verify only one scheduler instance is active per application instance

## Code Examples

### Verify Scheduler Status Programmatically

```python
from app.services.scheduler_service import get_scheduler

scheduler = get_scheduler()
if scheduler and scheduler.running:
    print("Scheduler is running")
    jobs = scheduler.get_jobs()
    for job in jobs:
        print(f"Job: {job.name} (ID: {job.id})")
else:
    print("Scheduler is not running")
```

### Manually Promote a Pending Hold

```python
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.models.circulation import Hold, HoldStatus

async def promote_first_pending_hold(item_id: int, db):
    """Manually promote first pending hold to ready"""
    now = datetime.now(timezone.utc)

    stmt = (
        select(Hold)
        .where(
            Hold.item_id == item_id,
            Hold.status == HoldStatus.pending
        )
        .order_by(Hold.position)
        .limit(1)
    )
    result = await db.execute(stmt)
    hold = result.scalar_one_or_none()

    if hold:
        hold.status = HoldStatus.ready
        hold.notified_at = now
        hold.expires_at = now + timedelta(days=7)
        await db.commit()
        return True
    return False
```

### Check Hold Expiration in Endpoint

```python
from datetime import datetime, timezone
from app.models.circulation import HoldStatus

@router.get("/holds/{hold_id}")
async def get_hold(hold_id: int, db: AsyncSession):
    result = await db.execute(
        select(Hold).where(Hold.id == hold_id)
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(status_code=404)

    # Check if hold is expired
    if hold.expires_at and hold.expires_at < datetime.now(timezone.utc):
        # Still show to user but indicate expiration is pending
        return {
            **hold.dict(),
            "status_info": "This hold will expire shortly"
        }

    return hold.dict()
```

## Performance Tuning

### Monitor Job Duration

```python
import time
from datetime import datetime

async def expire_old_holds_with_timing():
    start = time.time()
    await expire_old_holds()
    duration = time.time() - start
    logger.info(f"Hold expiration job took {duration:.2f}s")
```

Expected duration: < 5 seconds for typical libraries

### Optimize for Large Hold Queues

If you have libraries with very large hold queues:

1. **Increase grace period**: Reduce notification frequency
   ```python
   HOLD_EXPIRY_DAYS = 14  # Instead of 7
   ```

2. **Consider running more frequently** (if processing < 1 second):
   ```python
   CronTrigger(minute='*/30')  # Every 30 minutes instead of hourly
   ```

3. **Monitor database performance**:
   ```sql
   -- Check if hold queries are using indexes
   EXPLAIN ANALYZE
   SELECT * FROM holds
   WHERE status IN ('ready', 'pending')
   AND expires_at < NOW()
   AND expires_at IS NOT NULL;
   ```

## Next Steps

1. **Enable the job**: Ensure `SCHEDULER_ENABLED=true` in configuration
2. **Test it**: Create an expired hold and run the job
3. **Monitor logs**: Watch for metrics over next 24 hours
4. **Adjust if needed**: Fine-tune `HOLD_EXPIRY_DAYS` based on library policies

## Support

For issues or questions:
1. Check logs for specific error messages
2. Review SQL queries above to diagnose data issues
3. Consult main documentation: `HOLD_EXPIRATION_IMPLEMENTATION.md`
4. Test manually using code examples above

---

**Summary**: The hold expiration job is a critical background process that keeps your library's hold queue healthy and items accessible to patrons. It's designed to be reliable, resilient, and fully automated.
