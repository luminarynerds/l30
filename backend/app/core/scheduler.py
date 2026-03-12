"""
Background job scheduler configuration.
Handles scheduled tasks like monthly resets and card expiration checks.
"""
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.job import Job

from ..services.ebook_card_tasks import (
    reset_monthly_borrows,
    expire_and_notify_cards,
    send_monthly_digest,
)
from ..core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)

scheduler: AsyncIOScheduler = None


async def _run_with_db(func):
    """Wrap a task function so it gets its own DB session."""
    async with AsyncSessionLocal() as db:
        await func(db)


async def _reset_monthly_borrows():
    await _run_with_db(reset_monthly_borrows)


async def _expire_and_notify_cards():
    await _run_with_db(expire_and_notify_cards)


async def _send_monthly_digest():
    await _run_with_db(send_monthly_digest)


def init_scheduler() -> AsyncIOScheduler:
    """Initialize the APScheduler scheduler."""
    global scheduler

    scheduler = AsyncIOScheduler()

    # Reset monthly borrow counters at 00:00 UTC on the 1st of each month
    scheduler.add_job(
        _reset_monthly_borrows,
        CronTrigger(day=1, hour=0, minute=0),
        id="reset_monthly_borrows",
        name="Reset Monthly Borrow Counters",
        replace_existing=True,
    )

    # Check for expired cards and send reminders daily at 08:00 UTC
    scheduler.add_job(
        _expire_and_notify_cards,
        CronTrigger(hour=8, minute=0),
        id="expire_and_notify_cards",
        name="Expire Cards and Send Reminders",
        replace_existing=True,
    )

    # Send monthly digest on the 1st at 10:00 UTC
    scheduler.add_job(
        _send_monthly_digest,
        CronTrigger(day=1, hour=10, minute=0),
        id="send_monthly_digest",
        name="Send Monthly Reading Digest",
        replace_existing=True,
    )

    logger.info("Scheduler initialized with 3 jobs")
    return scheduler


def get_scheduler() -> AsyncIOScheduler:
    """Get the global scheduler instance."""
    global scheduler
    if scheduler is None:
        scheduler = init_scheduler()
    return scheduler


@asynccontextmanager
async def scheduler_context():
    """Context manager for scheduler lifecycle."""
    global scheduler

    try:
        scheduler = init_scheduler()
        scheduler.start()
        logger.info("Scheduler started")
        yield scheduler
    except Exception as e:
        logger.error(f"Scheduler error: {str(e)}")
        raise
    finally:
        if scheduler and scheduler.running:
            scheduler.shutdown()
            logger.info("Scheduler shut down")


async def get_job(job_id: str) -> Job | None:
    """Get a scheduled job by ID."""
    scheduler = get_scheduler()
    return scheduler.get_job(job_id)


async def list_jobs() -> list[Job]:
    """List all scheduled jobs."""
    scheduler = get_scheduler()
    return scheduler.get_jobs()
