# Hold Expiration Job - Integration Guide

## Overview

This guide shows developers and system administrators how the hold expiration job integrates into the LSC library system.

## Architecture Overview

```
┌────────────────────────────────────────────────────────────────┐
│                    Application Startup                          │
├────────────────────────────────────────────────────────────────┤
│  app/main.py:                                                   │
│  - FastAPI application initialization                           │
│  - Scheduler initialization via lifespan events                 │
└────────────────────────┬───────────────────────────────────────┘
                         │
                         v
        ┌────────────────────────────────────┐
        │   init_scheduler()                  │
        │   (scheduler_service.py:530-593)   │
        ├────────────────────────────────────┤
        │ Creates AsyncIOScheduler            │
        │ Registers all jobs:                 │
        │  - daily_fine_calculation          │
        │  - hourly_hold_expiration    <--   │
        │  - daily_overdue_notifications     │
        │  - daily_data_retention            │
        └────────────┬───────────────────────┘
                     │
                     v
        ┌────────────────────────────────────┐
        │ APScheduler CronTrigger             │
        │ minute=0 (every hour at :00)        │
        └────────────┬───────────────────────┘
                     │
                     v
        ┌────────────────────────────────────┐
        │  expire_old_holds()                 │
        │  (scheduler_service.py:144-286)    │
        ├────────────────────────────────────┤
        │ For each expired hold:              │
        │ 1. Mark as expired                 │
        │ 2. Send notification               │
        │ 3. Advance queue                   │
        │ 4. Release items                   │
        │ 5. Log metrics                     │
        └────────────┬───────────────────────┘
                     │
                     v
        ┌────────────────────────────────────┐
        │ Database Transactions               │
        │ - Update hold status               │
        │ - Update item availability         │
        │ - Log changes                      │
        └────────────────────────────────────┘
```

## Code Integration Points

### 1. Application Startup (app/main.py)

The scheduler is initialized in the application's startup sequence:

```python
# Expected in app/main.py or a startup event handler:

from contextlib import asynccontextmanager
from app.services.scheduler_service import init_scheduler, shutdown_scheduler

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifespan (startup/shutdown)."""
    # Startup
    init_scheduler()
    logger.info("Application startup complete")

    yield

    # Shutdown
    shutdown_scheduler()
    logger.info("Application shutdown complete")

app = FastAPI(lifespan=lifespan)
```

**Verification**:
- Check `app/main.py` for `init_scheduler()` call
- Should appear in startup event or lifespan handler
- Look for "Background job scheduler started" in logs on startup

### 2. Scheduler Configuration (app/services/scheduler_service.py)

#### Job Registration (lines 550-558)

```python
def init_scheduler() -> None:
    """Initialize and start the background job scheduler."""
    global scheduler

    if not settings.scheduler_enabled:
        logger.info("Scheduler is disabled via configuration")
        return

    scheduler = AsyncIOScheduler(timezone=settings.scheduler_timezone)

    # ... other jobs ...

    # Hourly hold expiration check (at the top of each hour)
    scheduler.add_job(
        expire_old_holds,
        CronTrigger(minute=0),
        id="hourly_hold_expiration",
        name="Hourly Hold Expiration Check",
        replace_existing=True,
        misfire_grace_time=1800,  # 30 minute grace period
    )

    # ... more jobs ...

    scheduler.start()
    logger.info("Background job scheduler started", ...)
```

#### Job Function (lines 144-286)

```python
async def expire_old_holds() -> None:
    """Expire holds that have passed their expiry date."""
    logger.info("Starting hold expiration check")

    try:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)

            # Find expired holds
            stmt = (select(Hold)
                .where(
                    and_(
                        Hold.status.in_([HoldStatus.ready, HoldStatus.pending]),
                        Hold.expires_at.isnot(None),
                        Hold.expires_at < now,
                    )
                )
            )

            # Process each hold...
            # Send notifications...
            # Advance queue...
            # Release items...

        logger.info("Hold expiration check completed", ...)
    except Exception as e:
        logger.error(f"Error expiring holds: {e}", exc_info=True)
        raise
```

### 3. Notification Integration (new function at lines 373-422)

```python
async def _send_hold_expired_notification(user: User, item: CatalogItem) -> bool:
    """Send notification that a hold has expired."""
    subject = f"Your hold has expired: {item.title}"

    # ... HTML email template ...

    try:
        return await send_email(user.email, subject, html_content)
    except Exception as e:
        logger.error("Failed to send hold expired notification email", ...)
        return False
```

**Integration**:
- Uses existing `send_email()` from `app/core/email.py`
- Uses `COLORS` from `app/core/email.py` for email styling
- Uses `settings.frontend_url` and `settings.app_name` from config
- Matches the pattern of `_send_hold_ready_notification()`

### 4. Database Models (app/models/circulation.py)

The Hold model provides the data structure:

```python
class Hold(Base):
    __tablename__ = "holds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), ...)
    item_id = Column(Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), ...)

    status = Column(SQLEnum(HoldStatus, ...), default=HoldStatus.pending, ...)
    position = Column(Integer, default=1)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    notified_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="holds")
    item = relationship("CatalogItem", backref="holds")

    # Performance indexes
    __table_args__ = (
        Index("ix_holds_item_status_position", "item_id", "status", "position"),
        Index("ix_holds_user_status", "user_id", "status"),
    )
```

**Key Fields**:
- `status`: Enum (pending, ready, fulfilled, cancelled, expired)
- `expires_at`: When the ready hold is no longer valid
- `notified_at`: When patron was notified of ready status

### 5. Hold Status Enum (app/models/circulation.py)

```python
class HoldStatus(str, Enum):
    pending = "pending"      # Waiting for item to be available
    ready = "ready"          # Item is ready for pickup
    fulfilled = "fulfilled"  # Item was checked out to patron
    cancelled = "cancelled"  # Patron or staff cancelled
    expired = "expired"      # Hold was not picked up in time
```

**State Transitions**:
```
pending -> ready -> fulfilled (normal flow)
pending -> ready -> expired (hold not picked up)
pending/ready -> cancelled (user cancelled)
```

## Testing Integration

### Test Fixtures (tests/conftest.py)

The test suite uses these fixtures:

```python
@pytest.fixture
async def test_hold(test_db, test_patron, test_catalog_item):
    """Create a test hold"""
    hold = Hold(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        status=HoldStatus.pending,
        position=1,
        created_at=datetime.now(),
    )
    test_db.add(hold)
    await test_db.commit()
    await test_db.refresh(hold)
    return hold
```

### Test Suite (tests/test_hold_expiration_scheduler.py)

Location: `/opt/lsc/backend/tests/test_hold_expiration_scheduler.py`

**Test Classes**:
- `TestHoldExpiration`: 18 test methods covering:
  - Basic expiration logic
  - Queue advancement
  - Item release
  - Notifications
  - Edge cases
  - Error handling

**Running Tests**:
```bash
cd /opt/lsc/backend
pytest tests/test_hold_expiration_scheduler.py -v

# Specific test
pytest tests/test_hold_expiration_scheduler.py::TestHoldExpiration::test_expire_ready_hold_past_expiry_date -v

# With coverage
pytest tests/test_hold_expiration_scheduler.py --cov=app.services.scheduler_service
```

## Configuration Integration

The job respects these configuration settings:

### In app/core/config.py

```python
class Settings(BaseSettings):
    # Scheduler Configuration
    scheduler_enabled: bool = Field(default=True, alias="SCHEDULER_ENABLED")
    scheduler_timezone: str = Field(default="UTC", alias="SCHEDULER_TIMEZONE")

    # Hold Configuration
    hold_expiry_days: int = Field(default=7, alias="HOLD_EXPIRY_DAYS")

    # Other relevant settings
    frontend_url: str = Field(...)
    app_name: str = Field(...)
```

### Environment Variables

```bash
# Enable/disable scheduler
SCHEDULER_ENABLED=true

# Hold pickup grace period
HOLD_EXPIRY_DAYS=7

# Timezone for cron jobs
SCHEDULER_TIMEZONE=UTC

# Email configuration
EMAIL_FROM_ADDRESS=library@example.com
SMTP_HOST=smtp.example.com
SMTP_PORT=587

# Frontend URL for email links
FRONTEND_URL=https://library.example.com
```

## Database Integration

### Queries Used

The job uses these primary queries:

**1. Find Expired Holds**:
```sql
SELECT h.* FROM holds h
WHERE h.status IN ('ready', 'pending')
AND h.expires_at IS NOT NULL
AND h.expires_at < NOW()
ORDER BY h.item_id, h.position;
```

**Indexes Used**: `ix_holds_item_status_position`

**2. Find Next Pending Hold**:
```sql
SELECT h.* FROM holds h
WHERE h.item_id = $1
AND h.status = 'pending'
ORDER BY h.position
LIMIT 1;
```

**Indexes Used**: `ix_holds_item_status_position`

**3. Update Item Status**:
```sql
UPDATE catalog_items
SET status = 'available'
WHERE id = $1;
```

### Performance Considerations

- **Query optimization**: Uses composite indexes
- **Batch processing**: All holds processed in single transaction
- **Lock handling**: Database handles concurrent access
- **Connection pooling**: Uses AsyncSessionLocal for efficient connections

## Monitoring Integration

### Logging

The job logs at multiple points:

```python
# Start
logger.info("Starting hold expiration check")

# Progress
logger.warning("Failed to send hold expiration notification", extra={...})
logger.error("Error processing expired hold: {e}", extra={"hold_id": hold.id})

# Completion
logger.info("Hold expiration check completed", extra={
    "holds_expired": 2,
    "queue_advances": 1,
    "items_released": 1,
    "notifications_sent": 2,
})
```

### Metrics to Track

Set up monitoring for:

```
metric: holds_expired
description: Number of holds marked as expired in last run
expected: 0-10 per hour

metric: queue_advances
description: Number of holds promoted from pending to ready
expected: 0-5 per hour

metric: items_released
description: Number of items released from on_hold to available
expected: 0-3 per hour

metric: notifications_sent
description: Number of expiration notifications sent
expected: 0-20 per hour
```

## Error Handling Integration

The job handles errors gracefully:

### Per-Hold Error Handling

```python
for hold in expired_holds:
    try:
        # Process hold
        ...
    except Exception as e:
        logger.error(f"Error processing expired hold: {e}", ...)
        # Continue with next hold
        continue
```

### Email Failure Handling

```python
notification_sent = await _send_hold_expired_notification(...)
if not notification_sent:
    logger.warning("Failed to send notification", ...)
    # Don't stop processing - hold still marked as expired
```

### Database Transaction Safety

```python
try:
    async with AsyncSessionLocal() as db:
        # All operations in transaction
        ...
    # Commit happens here
except Exception as e:
    # Rollback on error (automatic)
    logger.error(f"Error expiring holds: {e}", ...)
    raise
```

## Integration Checklist

Before deploying to production:

- [ ] Scheduler enabled in configuration (`SCHEDULER_ENABLED=true`)
- [ ] `HOLD_EXPIRY_DAYS` set appropriately for your library (default: 7)
- [ ] Email service configured and tested
- [ ] Database indexes created for Hold queries
- [ ] Test database has schema matching production
- [ ] Logs being collected and monitored
- [ ] Application has permission to update holds and items
- [ ] Timezone configured correctly (`SCHEDULER_TIMEZONE`)
- [ ] Hold creation sets `expires_at` when patron is notified
- [ ] Backend email templates use correct colors and styling

## Related Services

### Hold Service (app/services/hold_service.py)

Utility functions for hold management:

```python
async def process_expired_holds(db: AsyncSession) -> int:
    """Process expired holds - alternative to scheduler job"""

async def promote_next_hold(item_id: int, db: AsyncSession) -> bool:
    """Promote next pending hold to ready"""

async def get_next_hold_position(item_id: int, db: AsyncSession) -> int:
    """Get next position number for new hold"""
```

**Note**: The scheduler job (`expire_old_holds`) implements its own queue processing logic, but these utility functions are available for manual operations or alternative workflows.

### Email Service (app/core/email.py)

```python
async def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    ...
) -> bool:
    """Send email notification"""
```

Used for all hold-related notifications.

### Notification Service (app/services/notification_service.py)

Optional notification queuing system for asynchronous delivery. Not used by scheduler job (sends synchronously), but can be integrated for eventual consistency.

## Debugging Integration

### Enable Debug Logging

```python
# In your application initialization:
import logging
logging.getLogger('app.services.scheduler_service').setLevel(logging.DEBUG)
```

### Monitor Scheduler State

```python
from app.services.scheduler_service import get_scheduler

scheduler = get_scheduler()
if scheduler:
    for job in scheduler.get_jobs():
        if job.id == 'hourly_hold_expiration':
            print(f"Job: {job.name}")
            print(f"Next run: {job.next_run_time}")
            print(f"Trigger: {job.trigger}")
```

### Test Job Directly

```python
import asyncio
from app.services.scheduler_service import expire_old_holds

# Run job synchronously for testing
asyncio.run(expire_old_holds())
```

## Future Integration Points

Potential future enhancements:

1. **Notification Queue**: Queue notifications for asynchronous delivery
2. **Hold Policies**: Make expiry configurable per-hold type
3. **Analytics**: Track hold expiry patterns and success rates
4. **User Preferences**: Allow patrons to opt-out of auto-expiry
5. **Escalation**: Attempt email resend or SMS notification on failure

---

**Related Documentation**:
- Implementation Details: `HOLD_EXPIRATION_IMPLEMENTATION.md`
- Quick Start Guide: `HOLD_EXPIRATION_QUICKSTART.md`
- Scheduler Service Code: `app/services/scheduler_service.py`
- Hold Model: `app/models/circulation.py`
