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



async def process_room_no_shows() -> None:
    """Process room reservations that have passed the no-show grace period.

    This job runs every 5 minutes and:
    1. Finds confirmed reservations that started 15+ minutes ago without check-in
    2. Marks them as no-show
    3. Releases the room for other patrons
    """
    logger.info("Starting room no-show processing")
    no_shows_processed = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service
            no_shows_processed = await room_service.process_no_shows(db)
            await db.commit()

        logger.info(
            "Room no-show processing completed",
            extra={"no_shows_processed": no_shows_processed},
        )
    except Exception as e:
        logger.error(f"Error processing room no-shows: {e}", exc_info=True)
        raise


async def complete_room_reservations() -> None:
    """Mark checked-in room reservations as completed when they end.

    This job runs every 15 minutes and:
    1. Finds checked-in reservations that have passed their end time
    2. Marks them as completed
    """
    logger.info("Starting room reservation completion check")
    reservations_completed = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service
            reservations_completed = await room_service.complete_finished_reservations(db)
            await db.commit()

        logger.info(
            "Room reservation completion check completed",
            extra={"reservations_completed": reservations_completed},
        )
    except Exception as e:
        logger.error(f"Error completing room reservations: {e}", exc_info=True)
        raise


async def send_room_reservation_reminders() -> None:
    """Send reminder emails for upcoming room reservations.

    This job runs daily at 7 AM and:
    1. Finds confirmed reservations starting within the next 24 hours
    2. Sends reminder emails to patrons
    3. Marks reminders as sent to avoid duplicates
    """
    logger.info("Starting room reservation reminder job")
    reminders_sent = 0

    try:
        async with AsyncSessionLocal() as db:
            from . import room_service
            from sqlalchemy.orm import joinedload

            reminders = await room_service.get_upcoming_reminders(db, hours_ahead=24)

            for reservation in reminders:
                try:
                    # Get room info
                    room_result = await db.execute(
                        select(Room).where(Room.id == reservation.room_id)
                    )
                    room = room_result.scalar_one_or_none()
                    if not room:
                        continue

                    # Get patron info
                    patron = None
                    if reservation.patron_id:
                        patron_result = await db.execute(
                            select(User).where(User.id == reservation.patron_id)
                        )
                        patron = patron_result.scalar_one_or_none()

                    # Send reminder
                    success = await room_service.send_reservation_reminder(
                        reservation, room, patron
                    )

                    if success:
                        reservation.reminder_sent_at = datetime.now(timezone.utc)
                        reminders_sent += 1

                except Exception as e:
                    logger.error(
                        f"Error sending room reminder: {e}",
                        extra={"reservation_id": reservation.id},
                        exc_info=True,
                    )
                    continue

            await db.commit()

        logger.info(
            "Room reservation reminder job completed",
            extra={"reminders_sent": reminders_sent},
        )
    except Exception as e:
        logger.error(f"Error sending room reminders: {e}", exc_info=True)
        raise


async def renew_annual_closures() -> None:
    """Renew annual closures by creating next year's instances.

    This job runs yearly on January 1st at 1 AM and:
    1. Finds all closures where is_annual=True
    2. For closures that occurred in the previous year (or earlier)
    3. Creates a new closure with dates incremented by one year
    4. Skips if a closure with the same reason already exists for the target dates

    Annual closures like holidays (Christmas, Thanksgiving, etc.) are automatically
    renewed to avoid manual re-entry each year.
    """
    logger.info("Starting annual closure renewal job")
    closures_renewed = 0
    closures_skipped = 0
    errors = 0

    try:
        async with AsyncSessionLocal() as db:
            today = date.today()
            current_year = today.year

            # Find all annual closures where the end_date is before the current year
            # This means closures from last year or earlier that haven't been renewed yet
            stmt = (
                select(BranchClosure)
                .where(
                    and_(
                        BranchClosure.is_annual == True,
                        BranchClosure.end_date < date(current_year, 1, 1),
                    )
                )
            )
            result = await db.execute(stmt)
            annual_closures = result.scalars().all()

            logger.info(
                f"Found {len(annual_closures)} annual closures to potentially renew"
            )

            for closure in annual_closures:
                try:
                    # Calculate next year's dates
                    # Handle leap year edge case: Feb 29 -> Feb 28
                    try:
                        new_start_date = closure.start_date.replace(
                            year=closure.start_date.year + 1
                        )
                    except ValueError:
                        # Feb 29 on a leap year -> Feb 28
                        new_start_date = closure.start_date.replace(
                            year=closure.start_date.year + 1, day=28
                        )

                    try:
                        new_end_date = closure.end_date.replace(
                            year=closure.end_date.year + 1
                        )
                    except ValueError:
                        new_end_date = closure.end_date.replace(
                            year=closure.end_date.year + 1, day=28
                        )

                    # Check if a closure with same branch, reason, and dates already exists
                    existing_stmt = (
                        select(BranchClosure)
                        .where(
                            and_(
                                BranchClosure.branch_id == closure.branch_id,
                                BranchClosure.start_date == new_start_date,
                                BranchClosure.end_date == new_end_date,
                                BranchClosure.reason == closure.reason,
                            )
                        )
                    )
                    existing_result = await db.execute(existing_stmt)
                    existing_closure = existing_result.scalar_one_or_none()

                    if existing_closure:
                        logger.debug(
                            f"Skipping duplicate closure for branch {closure.branch_id}: "
                            f"{closure.reason} on {new_start_date}"
                        )
                        closures_skipped += 1
                        continue

                    # Create the new closure for next year
                    new_closure = BranchClosure(
                        branch_id=closure.branch_id,
                        start_date=new_start_date,
                        end_date=new_end_date,
                        start_time=closure.start_time,
                        end_time=closure.end_time,
                        reason=closure.reason,
                        description=closure.description,
                        is_system_wide=closure.is_system_wide,
                        is_annual=True,  # Carry forward the annual flag
                        created_by_id=closure.created_by_id,
                    )
                    db.add(new_closure)
                    closures_renewed += 1

                    logger.debug(
                        f"Created renewal closure for branch {closure.branch_id}: "
                        f"{closure.reason} from {new_start_date} to {new_end_date}"
                    )

                except Exception as e:
                    logger.error(
                        f"Error renewing closure {closure.id}: {e}",
                        exc_info=True,
                    )
                    errors += 1
                    continue

            await db.commit()

        logger.info(
            "Annual closure renewal job completed",
            extra={
                "closures_renewed": closures_renewed,
                "closures_skipped": closures_skipped,
                "errors": errors,
            },
        )
    except Exception as e:
        logger.error(f"Fatal error in annual closure renewal: {e}", exc_info=True)
        raise


