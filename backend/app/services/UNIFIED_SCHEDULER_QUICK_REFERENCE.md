<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Unified Scheduler - Quick Reference

## Quick Start

### 1. Get the Scheduling Service
```python
from .unified_scheduler import get_scheduling_service

service = get_scheduling_service()
```

### 2. Add a New Job
```python
from apscheduler.triggers.cron import CronTrigger
from .unified_scheduler import ScheduleType

async def my_job() -> None:
    async with AsyncSessionLocal() as db:
        # Do work
        pass

# Register job
trigger = CronTrigger(hour=10, minute=0)
service.add_job(
    func=my_job,
    trigger=trigger,
    job_id="my_job",
    job_type=ScheduleType.SYSTEM_MAINTENANCE,
    name="My Custom Job"
)
```

### 3. Check Job Status
```python
status = service.get_job_status("my_job")
print(f"Next run: {status['next_run_time']}")
```

### 4. List All Jobs
```python
all_jobs = service.list_jobs()
tech_jobs = service.list_jobs(ScheduleType.TECH_BOOKING)
```

### 5. Manage Jobs
```python
service.pause_job("my_job")      # Pause execution
service.resume_job("my_job")     # Resume execution
service.remove_job("my_job")     # Delete job
```

## ScheduleType Enum

### Circulation
- `FINE_CALCULATION` - Daily overdue fines
- `HOLD_EXPIRATION` - Hold expiration checks
- `OVERDUE_NOTIFICATIONS` - Overdue patron notifications

### Technology
- `TECH_BOOKING` - Tech booking management
- `TECH_BOOKING_REMINDERS` - Appointment reminders
- `TECH_BOOKING_NO_SHOWS` - No-show detection
- `TECH_BOOKING_FOLLOW_UPS` - Follow-up suggestions

### Staff
- `STAFF_SCHEDULING` - Fair scheduling
- `STAFF_FAIRNESS_CHECK` - Fairness validation

### Compliance
- `COMPLIANCE_DEADLINE` - Deadline checking
- `COMPLIANCE_ESCALATION` - Escalation handling

### Reports
- `BOARD_REPORTING` - Board reports
- `BOARD_REPORT_GENERATION` - Automated generation

### Consortium
- `CONSORTIUM_BILLING` - Billing management
- `CONSORTIUM_BILLING_MONTHLY` - Monthly cycles
- `CONSORTIUM_BILLING_QUARTERLY` - Quarterly cycles

### System
- `ROOM_MANAGEMENT` - Room reservations
- `EVENT_MANAGEMENT` - Event management
- `SYSTEM_MAINTENANCE` - General maintenance
- `DATA_RETENTION` - Data cleanup
- `CACHE_REFRESH` - Cache refresh
- `OPERATIONAL_ALERTS` - Operational alerts

## Common Cron Triggers

```python
from apscheduler.triggers.cron import CronTrigger

# Daily at 2 AM
CronTrigger(hour=2, minute=0)

# Every hour at :00
CronTrigger(minute=0)

# Every 30 minutes
CronTrigger(minute="*/30")

# Every 5 minutes
CronTrigger(minute="*/5")

# Every Monday at 9 AM
CronTrigger(day_of_week=0, hour=9, minute=0)

# Monthly on 1st at midnight
CronTrigger(day=1, hour=0, minute=0)

# Quarterly (months 1, 4, 7, 10) on 1st at midnight
CronTrigger(month="1,4,7,10", day=1, hour=0, minute=0)

# Yearly on Jan 1 at 1 AM
CronTrigger(month=1, day=1, hour=1, minute=0)
```

## Create a Strategy

```python
from .job_registry import ScheduledJob
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

class MyCustomStrategy(ScheduledJob):
    """Custom strategy implementation."""

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        """Execute the strategy.

        Returns: (success: bool, error_message: Optional[str])
        """
        try:
            # Your business logic here
            logger.info("Strategy executed")
            return (True, None)
        except Exception as e:
            error_msg = f"Strategy failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)

    async def pre_execute(self, db: AsyncSession) -> bool:
        """Called before execute(). Return False to skip."""
        # Optional validation
        return True

    async def post_execute(self, db: AsyncSession, success: bool, error: Optional[str]) -> None:
        """Called after execute(). Optional cleanup."""
        if success:
            logger.info("Strategy post-processing")
        else:
            logger.error(f"Strategy failed: {error}")
```

## Access Execution Metrics

```python
service = get_scheduling_service()

# Get last 10 executions
history = service.get_execution_history("job_id", limit=10)

for result in history:
    print(f"Success: {result.success}")
    print(f"Duration: {result.duration_seconds}s")
    print(f"Started: {result.started_at}")
    print(f"Error: {result.error_message}")
```

## Existing Jobs by Service

### scheduler_service.py
- `daily_fine_calculation`
- `hourly_hold_expiration`
- `daily_overdue_notifications`
- `daily_operational_alerts`
- `room_reservation_reminders`
- And 20+ more...

### tech_booking_scheduler.py
- `tech-booking-reminders`
- `tech-booking-no-shows`
- `tech-booking-follow-ups`
- `tech-booking-auto-handouts`

### compliance_deadline_scheduler.py
- `compliance_deadline_check`
- `compliance_escalation_check`

### board_report_scheduler.py
- `board_report_*` (dynamic, loaded from database)

## Testing

```python
import pytest
from .unified_scheduler import SchedulingService
from .scheduling_strategies import FineCalculationStrategy

@pytest.mark.asyncio
async def test_strategy():
    strategy = FineCalculationStrategy("test", "Test Strategy")

    async with AsyncSessionLocal() as db:
        success, error = await strategy.execute(db)

    assert success is True
    assert error is None

def test_scheduling_service():
    service = SchedulingService()

    assert len(service.list_jobs()) == 0

    # Add a job (would need real scheduler for this)
    # service.add_job(...)
```

## Troubleshooting

### Job Not Registered
```python
# Check if scheduler is initialized
service = get_scheduling_service()
if service.scheduler is None:
    print("Scheduler not initialized")
```

### Job Not Running
```python
# Check job status
status = service.get_job_status("job_id")
if status is None:
    print("Job not found")
else:
    print(f"Next run: {status['next_run_time']}")
```

### Check Execution History
```python
# See if job ever ran
history = service.get_execution_history("job_id")
if not history:
    print("Job never executed")
else:
    last = history[-1]
    print(f"Last run: {last.completed_at}")
    print(f"Success: {last.success}")
```

## Key Files

- `unified_scheduler.py` - Main SchedulingService
- `job_registry.py` - Base classes (ScheduledJob, JobExecutor)
- `scheduling_strategies.py` - Strategy implementations
- `UNIFIED_SCHEDULER_GUIDE.md` - Full documentation
- `SCHEDULER_REFACTORING_SUMMARY.md` - Architecture overview

## Common Patterns

### Job with Database Access
```python
async def my_job() -> None:
    logger.info("Starting my job")
    try:
        async with AsyncSessionLocal() as db:
            # Query database
            result = await db.execute(select(...))
            items = result.scalars().all()

            # Process items
            for item in items:
                # Do work
                pass

        logger.info("Job completed successfully")
    except Exception as e:
        logger.error(f"Job failed: {e}", exc_info=True)
```

### Job with Email Notification
```python
async def my_notification_job() -> None:
    try:
        async with AsyncSessionLocal() as db:
            # Get users to notify
            users = await get_users_for_notification(db)

            # Send emails
            for user in users:
                await send_email(
                    to_email=user.email,
                    subject="Notification",
                    content="Your message here",
                    color=COLORS.BLUE
                )

        logger.info(f"Sent {len(users)} notifications")
    except Exception as e:
        logger.error(f"Notification job failed: {e}")
```

### Job with Metrics
```python
async def my_metrics_job() -> None:
    start = datetime.now(timezone.utc)
    count = 0

    try:
        async with AsyncSessionLocal() as db:
            # Do work
            count = await process_items(db)

        duration = (datetime.now(timezone.utc) - start).total_seconds()
        logger.info(
            f"Job completed",
            extra={
                "items_processed": count,
                "duration_seconds": duration
            }
        )
    except Exception as e:
        logger.error(f"Job failed: {e}", exc_info=True)
```

## Environment Variables

```bash
# Enable/disable scheduler
SCHEDULER_ENABLED=true

# Job store type (memory or sqlalchemy)
SCHEDULER_JOB_STORE=sqlalchemy

# Enable retry queue
SCHEDULER_RETRY_ENABLED=true

# Scheduler timezone
SCHEDULER_TIMEZONE=UTC

# Cache refresh interval (minutes)
CACHE_REFRESH_INTERVAL_MINUTES=30
CACHE_WARMING_ENABLED=true
```

## Performance Tips

1. **Keep jobs focused**: Each job should do one thing well
2. **Minimize database queries**: Pre-fetch data when possible
3. **Set appropriate grace periods**: `misfire_grace_time` should match job duration
4. **Monitor execution metrics**: Use history to identify slow jobs
5. **Use strategies**: Extract reusable logic into strategy classes

## Migration from Old System

### Before
```python
from .scheduler_service import init_scheduler, calculate_daily_overdue_fines
from .tech_booking_scheduler import initialize_tech_booking_jobs

# Old way still works!
init_scheduler()
```

### After (Preferred)
```python
from .unified_scheduler import get_scheduling_service

service = get_scheduling_service()
all_jobs = service.list_jobs()
service.pause_job("daily_fine_calculation")
```

## Support & Examples

For more information, see:
- `UNIFIED_SCHEDULER_GUIDE.md` - Comprehensive guide
- `scheduling_strategies.py` - Example strategy implementations
- `scheduler_service.py` - Integration example
- `tech_booking_scheduler.py` - Real-world usage
