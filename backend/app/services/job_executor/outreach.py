"""Job execution functions for scheduled background tasks.

This module contains all the async job functions that are registered with
the scheduler. Each function handles a specific background task like:
- Fine calculations
- Hold expiration
- Notifications
- Room reservations
- Outreach services
- Database subscriptions
- Cache warming
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import and_, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..core.config import get_settings
from ..core.frontend_routes import routes
from ..core.database import AsyncSessionLocal
from ..core.email import send_email, COLORS
from ..core.logging import get_logger
from ..models.audit_log import AuditAction, AuditLog
from ..models.catalog import CatalogItem
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.job_failure import JobSeverity
from ..models.multi_branch import BranchClosure, SystemSettings
from ..models.notification import NotificationPreferences, NotificationType
from ..models.permission import RoleSettings
from ..models.sms import SMSNotificationType
from ..models.room import Room, RoomReservation, ReservationStatus
from ..models.user import User, UserRole
from .job_failure_service import JobExecutionContext, process_retry_queue, cleanup_old_job_logs
from .schedule_utils import get_overdue_fine_per_day

settings = get_settings()
logger = get_logger(__name__)



async def process_outreach_overdue_checkouts() -> None:
    """Process overdue bulk checkouts and send notifications.

    This job runs daily at 8 AM and:
    1. Finds bulk checkouts past their due date
    2. Updates their status to 'overdue'
    3. Sends notification emails to requestors
    """
    logger.info("Starting outreach overdue checkout processing")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_bulk_checkout_overdue_notifications

            notifications_sent = await send_bulk_checkout_overdue_notifications(db)

        logger.info(
            "Outreach overdue checkout processing completed",
            extra={"notifications_sent": notifications_sent},
        )
    except Exception as e:
        logger.error(f"Error processing outreach overdue checkouts: {e}", exc_info=True)
        raise


async def send_outreach_visit_reminders() -> None:
    """Send reminder emails for upcoming outreach visits.

    This job runs daily at 9 AM and sends reminders for
    visits scheduled for the next day.
    """
    logger.info("Starting outreach visit reminder job")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_visit_reminders

            reminders_sent = await send_visit_reminders(db)

        logger.info(
            "Outreach visit reminder job completed",
            extra={"reminders_sent": reminders_sent},
        )
    except Exception as e:
        logger.error(f"Error sending outreach visit reminders: {e}", exc_info=True)
        raise


async def send_outreach_deposit_warnings() -> None:
    """Send warning emails for deposits nearing expiry.

    This job runs daily at 10 AM and warns about deposits
    expiring in 7 days.
    """
    logger.info("Starting outreach deposit warning job")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import send_deposit_expiry_warnings

            warnings_sent = await send_deposit_expiry_warnings(db)

        logger.info(
            "Outreach deposit warning job completed",
            extra={"warnings_sent": warnings_sent},
        )
    except Exception as e:
        logger.error(f"Error sending outreach deposit warnings: {e}", exc_info=True)
        raise


async def aggregate_outreach_statistics() -> None:
    """Aggregate monthly outreach statistics.

    This job runs on the 1st of each month at 5 AM and:
    1. Generates statistics for the previous month
    2. Syncs outreach data to ProgramStatistics for IMLS reporting
    """
    logger.info("Starting outreach monthly statistics aggregation")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import (
                generate_monthly_outreach_statistics,
                sync_outreach_to_program_statistics
            )

            # Calculate previous month's date range
            today = date.today()
            first_of_month = today.replace(day=1)
            last_of_prev_month = first_of_month - timedelta(days=1)
            first_of_prev_month = last_of_prev_month.replace(day=1)

            # Generate outreach statistics
            stats = await generate_monthly_outreach_statistics(
                db,
                period_start=first_of_prev_month,
                period_end=last_of_prev_month
            )

            # Sync to ProgramStatistics for IMLS reporting
            await sync_outreach_to_program_statistics(
                db,
                period_start=first_of_prev_month,
                period_end=last_of_prev_month
            )

        logger.info(
            "Outreach monthly statistics aggregation completed",
            extra={
                "period_start": str(first_of_prev_month),
                "period_end": str(last_of_prev_month),
                "total_visits": stats.total_visits if stats else 0,
            },
        )
    except Exception as e:
        logger.error(f"Error aggregating outreach statistics: {e}", exc_info=True)
        raise


async def process_expired_institutional_cards_job() -> None:
    """Process institutional cards that have expired.

    This job runs daily at 5:30 AM and updates the status
    of cards past their expiry date.
    """
    logger.info("Starting expired institutional cards processing")

    try:
        async with AsyncSessionLocal() as db:
            from .outreach_service import process_expired_institutional_cards

            cards_expired = await process_expired_institutional_cards(db)

        logger.info(
            "Expired institutional cards processing completed",
            extra={"cards_expired": cards_expired},
        )
    except Exception as e:
        logger.error(f"Error processing expired institutional cards: {e}", exc_info=True)
        raise


async def process_failed_job_retries() -> None:
    """Process items in the dead letter queue that are due for retry.

    This job runs every 10 minutes and:
    1. Finds failed job records that are ready for retry
    2. Attempts to retry them with exponential backoff
    3. Marks them as resolved or abandoned based on outcome
    """
    async with JobExecutionContext(
        job_id="failed_job_retries",
        job_name="Failed Job Retry Processing",
        severity=JobSeverity.MEDIUM,
    ) as ctx:
        try:
            stats = await process_retry_queue()
            ctx.add_metric("processed", stats["processed"])
            ctx.add_metric("retried", stats["retried"])
            ctx.add_metric("abandoned", stats["abandoned"])
            ctx.items_processed = stats["processed"]
            ctx.items_succeeded = stats["retried"]
            ctx.items_failed = stats["errors"]
        except Exception as e:
            logger.error(f"Error processing retry queue: {e}", exc_info=True)
            raise


async def cleanup_job_logs() -> None:
    """Clean up old job execution logs and resolved failure records.

    This job runs daily at 4 AM and removes logs older than the
    configured retention period.
    """
    async with JobExecutionContext(
        job_id="job_log_cleanup",
        job_name="Job Log Cleanup",
        severity=JobSeverity.LOW,
    ) as ctx:
        try:
            stats = await cleanup_old_job_logs(days=settings.job_log_retention_days)
            ctx.add_metric("execution_logs_deleted", stats["execution_logs_deleted"])
            ctx.add_metric("failed_records_deleted", stats["failed_records_deleted"])
            ctx.items_processed = stats["execution_logs_deleted"] + stats["failed_records_deleted"]
            ctx.items_succeeded = ctx.items_processed
        except Exception as e:
            logger.error(f"Error cleaning up job logs: {e}", exc_info=True)
            raise


async def refresh_caches() -> None:
    """Refresh all critical caches periodically.

    This job runs at a configurable interval (default: every 30 minutes) to ensure
    caches stay warm and contain fresh data. This prevents cache staleness and
    maintains optimal performance for frequently accessed data.

    Caches refreshed:
    - Popular catalog items
    - System settings
    - Recommendation service data
    - Database connection pool health

    The job is non-blocking and failures are logged but don't affect other operations.
    """
    logger.info("Starting scheduled cache refresh")
    try:
        from .cache_warming_service import refresh_caches as do_refresh

        status = await do_refresh()
        success_count = len([r for r in status.results if r.success])
        logger.info(
            f"Cache refresh completed: {success_count}/{len(status.results)} caches refreshed "
            f"in {status.total_duration_ms:.2f}ms"
        )
    except Exception as e:
        # Cache refresh failures should not crash the scheduler
        logger.warning(f"Cache refresh failed (non-fatal): {e}")


