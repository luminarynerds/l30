# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.computer import (
    ComputerSession, ComputerReservation, ComputerWaitlist,
    ComputerReservationStatus, ComputerWaitlistStatus
)
from ..models.notification import Notification, NotificationStatus, NotificationType
from . import computer_service

logger = logging.getLogger(__name__)
settings = get_settings()


async def send_session_warnings(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)
    warning_window_start = now + timedelta(minutes=4, seconds=30)
    warning_window_end = now + timedelta(minutes=5, seconds=30)

    # Find sessions that need warnings
    query = (
        select(ComputerSession)
        .where(ComputerSession.is_active == True)
        .where(ComputerSession.warning_sent_at == None)
        .where(
            and_(
                ComputerSession.auto_logout_at >= warning_window_start,
                ComputerSession.auto_logout_at <= warning_window_end,
            )
        )
    )

    result = await db.execute(query)
    sessions = list(result.scalars())

    for session in sessions:
        try:
            # Mark warning as sent
            session.warning_sent_at = now

            # Get reservation to send notification
            reservation = await db.get(ComputerReservation, session.reservation_id)
            if reservation:
                reservation.five_min_warning_sent_at = now

                if reservation.patron_id:
                    db.add(
                        Notification(
                            user_id=reservation.patron_id,
                            notification_type=NotificationType.EVENT_REMINDER,
                            status=NotificationStatus.PENDING,
                            subject="Computer session ending soon",
                            message=(
                                f"Your session on computer {session.computer_id} ends in about 5 minutes. "
                                "Please save your work."
                            ),
                            context_data={"session_id": session.id, "reservation_id": reservation.id},
                        )
                    )

                logger.info(
                    f"5-minute warning sent for session {session.id} "
                    f"on computer {session.computer_id}"
                )

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error sending session warning for session {session.id}: {e}")

    await db.commit()


async def auto_logout_expired_sessions(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)

    # Find expired sessions that haven't been logged off yet
    query = (
        select(ComputerSession)
        .where(ComputerSession.is_active == True)
        .where(ComputerSession.auto_logout_executed == False)
        .where(ComputerSession.session_end_time <= now)
    )

    result = await db.execute(query)
    sessions = list(result.scalars())

    for session in sessions:
        try:
            await computer_service.end_session(
                db,
                session.id,
                logoff_reason="time_expired"
            )

            logger.info(
                f"Auto-logout executed for session {session.id} "
                f"on computer {session.computer_id}"
            )

            # Mark auto-logout as executed
            session.auto_logout_executed = True

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error auto-logging out session {session.id}: {e}")

    await db.commit()


async def process_completed_reservations(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)

    # Find reservations that have passed their end time
    query = (
        select(ComputerReservation)
        .where(ComputerReservation.status == ComputerReservationStatus.in_session)
        .where(ComputerReservation.reserved_end_time <= now)
    )

    result = await db.execute(query)
    reservations = list(result.scalars())

    for reservation in reservations:
        try:
            # Mark as completed
            reservation.status = ComputerReservationStatus.completed

            # Update usage stats
            await computer_service.record_usage_stats(
                db,
                reservation.computer_id,
                reservation.reserved_start_time
            )

            logger.info(f"Processed completed reservation {reservation.id}")

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error processing reservation {reservation.id}: {e}")

    await db.commit()


async def detect_no_shows(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)
    grace_minutes = 15
    grace_window = now - timedelta(minutes=grace_minutes)

    # Find confirmed reservations past their start time that weren't checked in
    query = (
        select(ComputerReservation)
        .where(ComputerReservation.status == ComputerReservationStatus.confirmed)
        .where(ComputerReservation.reserved_start_time <= grace_window)
        .where(ComputerReservation.checked_in_at == None)
    )

    result = await db.execute(query)
    no_shows = list(result.scalars())

    for reservation in no_shows:
        try:
            reservation.status = ComputerReservationStatus.no_show

            logger.info(f"Marked reservation {reservation.id} as no-show")

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error marking no-show for reservation {reservation.id}: {e}")

    await db.commit()


async def cleanup_expired_waitlist_entries(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)

    # Find expired pending waitlist entries
    query = (
        select(ComputerWaitlist)
        .where(ComputerWaitlist.status == ComputerWaitlistStatus.pending)
        .where(ComputerWaitlist.expires_at <= now)
    )

    result = await db.execute(query)
    expired_entries = list(result.scalars())

    for entry in expired_entries:
        try:
            entry.status = ComputerWaitlistStatus.expired

            logger.info(
                f"Expired waitlist entry {entry.id} "
                f"for computer {entry.computer_id}"
            )

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error expiring waitlist entry {entry.id}: {e}")

    # Also clean up notified entries that expired
    query = (
        select(ComputerWaitlist)
        .where(ComputerWaitlist.status == ComputerWaitlistStatus.notified)
        .where(ComputerWaitlist.expires_at <= now)
    )

    result = await db.execute(query)
    expired_notified = list(result.scalars())

    for entry in expired_notified:
        try:
            entry.status = ComputerWaitlistStatus.expired

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error expiring notified entry {entry.id}: {e}")

    await db.commit()


async def cleanup_expired_guest_passes(db: AsyncSession) -> None:
    from ..models.computer import GuestPass

    now = datetime.now(timezone.utc)

    query = (
        select(GuestPass)
        .where(GuestPass.is_active == True)
        .where(GuestPass.valid_until <= now)
    )

    result = await db.execute(query)
    expired_passes = list(result.scalars())

    for guest_pass in expired_passes:
        try:
            guest_pass.is_active = False

            logger.info(f"Deactivated expired guest pass {guest_pass.id}")

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error deactivating guest pass {guest_pass.id}: {e}")

    await db.commit()


async def notify_next_waitlist(db: AsyncSession) -> None:
    from ..models.computer import Computer, ComputerStatus

    # Find computers that just became available
    query = select(Computer).where(Computer.status == ComputerStatus.available)

    result = await db.execute(query)
    available_computers = list(result.scalars())

    for computer in available_computers:
        try:
            # Check if there's a waitlist for this computer
            next_entry = await computer_service.notify_next_in_waitlist(db, computer.id)
            if next_entry:
                logger.info(
                    f"Notified next waitlist entry {next_entry.id} "
                    f"for computer {computer.id}"
                )

        except Exception as e:  # noqa: BLE001 — per-iteration boundary — must not crash loop
            logger.error(f"Error notifying waitlist for computer {computer.id}: {e}")

    await db.commit()


async def run_all_jobs(db: AsyncSession) -> None:
    logger.info("Starting computer management background jobs")

    try:
        await send_session_warnings(db)
        logger.info("Session warnings job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in session warnings job: {e}")

    try:
        await auto_logout_expired_sessions(db)
        logger.info("Auto-logout job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in auto-logout job: {e}")

    try:
        await process_completed_reservations(db)
        logger.info("Completed reservations job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in completed reservations job: {e}")

    try:
        await detect_no_shows(db)
        logger.info("No-show detection job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in no-show detection job: {e}")

    try:
        await cleanup_expired_waitlist_entries(db)
        logger.info("Waitlist cleanup job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in waitlist cleanup job: {e}")

    try:
        await cleanup_expired_guest_passes(db)
        logger.info("Guest pass cleanup job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in guest pass cleanup job: {e}")

    try:
        await notify_next_waitlist(db)
        logger.info("Waitlist notification job completed")
    except Exception as e:  # noqa: BLE001 — per-job boundary — one job failure must not block remaining jobs
        logger.error(f"Error in waitlist notification job: {e}")

    logger.info("Computer management background jobs completed")
