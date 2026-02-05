"""Background job scheduler for technology assistance bookings.

This module provides scheduled tasks for:
- Sending appointment reminders (24 hours before)
- Marking no-shows (grace period after start time)
- Automatic follow-up suggestions
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal
from ..core.logging import get_logger
from ..models.tech_booking import TechAssistanceBooking
from . import tech_booking_service

settings = get_settings()
logger = get_logger(__name__)

scheduler: Optional[AsyncIOScheduler] = None


async def send_tech_booking_reminders() -> None:
    """
    Send appointment reminders for tech bookings 24 hours before start.

    This job runs every hour and:
    1. Finds bookings that need reminders (within 24 hour window)
    2. Sends email reminders to patrons
    3. Updates reminder_sent_at timestamp
    4. Logs results for monitoring

    Failures are logged but don't prevent the scheduler from continuing.
    """
    logger.info("Starting tech booking reminders job")

    try:
        async with AsyncSessionLocal() as db:
            # Get upcoming appointments that need reminders
            bookings = await tech_booking_service.get_upcoming_appointments_for_reminders(db)

            if not bookings:
                logger.debug("No bookings needing reminders at this time")
                return

            logger.info(f"Found {len(bookings)} bookings needing reminders")

            for booking in bookings:
                try:
                    success = await tech_booking_service.send_appointment_reminder(db, booking)
                    if success:
                        logger.info(f"Sent reminder for booking {booking.id}")
                    else:
                        logger.warning(f"Failed to send reminder for booking {booking.id}")
                except Exception as e:
                    logger.error(f"Error sending reminder for booking {booking.id}: {e}")
                    continue

            logger.info("Completed tech booking reminders job")

    except Exception as e:
        logger.error(f"Fatal error in send_tech_booking_reminders: {e}")


async def check_tech_booking_no_shows() -> None:
    """
    Check for no-shows and update their status.

    This job runs every 30 minutes and:
    1. Finds confirmed bookings that have passed their start time + grace period
    2. Marks them as no-show
    3. Logs for analytics and follow-up

    A booking is marked no-show if:
    - Status is confirmed
    - Current time > start_time + grace period (15 minutes)
    - Patron never checked in
    """
    logger.info("Starting tech booking no-show check")

    try:
        async with AsyncSessionLocal() as db:
            no_show_count = await tech_booking_service.mark_no_shows(db)

            if no_show_count > 0:
                logger.info(f"Marked {no_show_count} bookings as no-show")
            else:
                logger.debug("No no-shows detected at this time")

    except Exception as e:
        logger.error(f"Fatal error in check_tech_booking_no_shows: {e}")


async def suggest_follow_ups() -> None:
    """
    Suggest and schedule follow-up sessions for completed bookings.

    This job runs daily and:
    1. Finds recently completed bookings
    2. Reviews session notes for follow-up recommendations
    3. Creates follow-up scheduling records
    4. Notifies patrons of suggestions

    Follow-ups are suggested when:
    - Session was completed
    - Staff noted comprehension level < 4 (moderate understanding)
    - No existing follow-up scheduled
    """
    logger.info("Starting tech booking follow-up suggestion job")

    try:
        async with AsyncSessionLocal() as db:
            # Find completed bookings from last 3 days without follow-ups
            three_days_ago = datetime.now(timezone.utc) - timedelta(days=3)

            stmt = select(TechAssistanceBooking).where(
                TechAssistanceBooking.status == "completed",
                TechAssistanceBooking.session_end_actual >= three_days_ago,
            )

            result = await db.execute(stmt)
            completed_bookings = result.scalars().all()

            follow_up_count = 0

            for booking in completed_bookings:
                try:
                    # Check if follow-up already exists
                    from ..models.tech_booking import TechFollowUpBooking

                    stmt = select(TechFollowUpBooking).where(
                        TechFollowUpBooking.original_booking_id == booking.id
                    )
                    result = await db.execute(stmt)
                    existing_follow_up = result.scalar_one_or_none()

                    if existing_follow_up:
                        continue

                    # Get session notes to assess comprehension
                    if booking.session_notes:
                        avg_comprehension = 0
                        if booking.session_notes:
                            comprehension_levels = [
                                n.patron_comprehension_level
                                for n in booking.session_notes
                                if n.patron_comprehension_level
                            ]
                            if comprehension_levels:
                                avg_comprehension = sum(comprehension_levels) / len(
                                    comprehension_levels
                                )

                        # Suggest follow-up if comprehension is below 4
                        if avg_comprehension < 4:
                            # Create follow-up record
                            follow_up = await tech_booking_service.schedule_follow_up(
                                db,
                                original_booking_id=booking.id,
                                suggested_topics=[booking.topic],
                                reason="Patron would benefit from additional practice",
                                suggested_timing="1-2 weeks",
                            )
                            follow_up_count += 1
                            logger.info(
                                f"Suggested follow-up for booking {booking.id} "
                                f"(comprehension: {avg_comprehension})"
                            )

                except Exception as e:
                    logger.error(f"Error processing follow-up for booking {booking.id}: {e}")
                    continue

            logger.info(f"Completed follow-up suggestions: {follow_up_count} suggested")

    except Exception as e:
        logger.error(f"Fatal error in suggest_follow_ups: {e}")


async def send_auto_handouts() -> None:
    """
    Automatically send resource handouts to patrons after session.

    This job runs every 2 hours and:
    1. Finds completed sessions with unsent resources
    2. Sends resource handout emails
    3. Updates sent_to_patron status
    4. Tracks delivery

    Resources are sent automatically if:
    - Session is completed
    - Resources are assigned to the booking
    - Resources haven't been sent yet
    """
    logger.info("Starting tech booking auto-handout job")

    try:
        async with AsyncSessionLocal() as db:
            from ..models.tech_booking import TechResourceHandout

            # Find completed bookings with unsent resources
            stmt = (
                select(TechAssistanceBooking)
                .where(TechAssistanceBooking.status == "completed")
                .where(TechAssistanceBooking.session_end_actual.isnot(None))
            )

            result = await db.execute(stmt)
            completed_bookings = result.scalars().all()

            handout_count = 0

            for booking in completed_bookings:
                try:
                    # Get unsent resources
                    stmt = select(TechResourceHandout).where(
                        TechResourceHandout.booking_id == booking.id,
                        TechResourceHandout.sent_to_patron == False,
                    )

                    result = await db.execute(stmt)
                    unsent_resources = list(result.scalars().all())

                    if not unsent_resources:
                        continue

                    # Send handouts
                    success = await tech_booking_service.send_handout_materials(
                        db, booking, unsent_resources
                    )

                    if success:
                        handout_count += 1
                        logger.info(f"Sent handout materials for booking {booking.id}")
                    else:
                        logger.warning(f"Failed to send handouts for booking {booking.id}")

                except Exception as e:
                    logger.error(f"Error sending handouts for booking {booking.id}: {e}")
                    continue

            logger.info(f"Completed auto-handout job: {handout_count} sent")

    except Exception as e:
        logger.error(f"Fatal error in send_auto_handouts: {e}")


def initialize_tech_booking_jobs(scheduler_instance: AsyncIOScheduler) -> None:
    """Initialize all tech booking scheduled jobs."""
    global scheduler
    scheduler = scheduler_instance

    # Send reminders every hour
    scheduler.add_job(
        send_tech_booking_reminders,
        CronTrigger(minute=0),  # Every hour at minute 0
        id="tech-booking-reminders",
        name="Send Tech Booking Reminders",
        replace_existing=True,
        max_instances=1,
    )

    # Check for no-shows every 30 minutes
    scheduler.add_job(
        check_tech_booking_no_shows,
        CronTrigger(minute="*/30"),  # Every 30 minutes
        id="tech-booking-no-shows",
        name="Check Tech Booking No-Shows",
        replace_existing=True,
        max_instances=1,
    )

    # Suggest follow-ups daily at 9am
    scheduler.add_job(
        suggest_follow_ups,
        CronTrigger(hour=9, minute=0),  # Daily at 9am
        id="tech-booking-follow-ups",
        name="Suggest Tech Booking Follow-ups",
        replace_existing=True,
        max_instances=1,
    )

    # Send auto handouts every 2 hours
    scheduler.add_job(
        send_auto_handouts,
        CronTrigger(hour="*/2", minute=0),  # Every 2 hours
        id="tech-booking-auto-handouts",
        name="Send Tech Booking Auto Handouts",
        replace_existing=True,
        max_instances=1,
    )

    logger.info("Initialized tech booking scheduled jobs")
