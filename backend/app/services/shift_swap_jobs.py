"""
Shift Swap Background Jobs

Periodic tasks for:
- Finding compatible shift swaps
- Sending notifications for matches
- Cleaning up expired listings
- Calculating reliability scores
"""

from datetime import datetime, timedelta
from typing import List
import logging

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_factory
from app.models import (
    ShiftSwapListing, ShiftSwapListingStatus, ShiftSwapMatch, ShiftSwapNotification,
    NotificationType, User
)
from app.services.shift_swap_service import ShiftSwapService
from app.services.notification_service import send_notification

logger = logging.getLogger(__name__)


class ShiftSwapJobs:
    """Background jobs for shift swap system"""

    @staticmethod
    async def find_and_notify_matches():
        """
        Find compatible shifts and notify users
        Runs every hour
        """
        async with async_session_factory() as session:
            try:
                service = ShiftSwapService(session)

                logger.info("Finding compatible shift swaps...")

                # Find all compatible matches
                matches = await service.find_matches()
                logger.info(f"Found {len(matches)} compatible matches")

                # Notify both parties
                notified = await service.notify_matches(matches)
                logger.info(f"Notified {len(notified)} matches")

                await session.commit()

            except Exception as e:
                logger.error(f"Error finding matches: {e}", exc_info=True)
                await session.rollback()

    @staticmethod
    async def expire_old_listings():
        """
        Expire listings that are past their expiration date
        Runs every 6 hours
        """
        async with async_session_factory() as session:
            try:
                logger.info("Cleaning up expired listings...")

                # Find expired listings
                query = select(ShiftSwapListing).where(
                    and_(
                        ShiftSwapListing.status == ShiftSwapListingStatus.open,
                        ShiftSwapListing.expires_at < datetime.now()
                    )
                )
                result = await session.execute(query)
                listings = result.scalars().all()

                # Mark as expired
                for listing in listings:
                    listing.status = ShiftSwapListingStatus.expired
                    logger.info(f"Expired listing {listing.id}")

                await session.commit()
                logger.info(f"Expired {len(listings)} listings")

            except Exception as e:
                logger.error(f"Error expiring listings: {e}", exc_info=True)
                await session.rollback()

    @staticmethod
    async def expire_soon_notifications():
        """
        Send notifications to users whose listings expire in 24 hours
        Runs every 6 hours
        """
        async with async_session_factory() as session:
            try:
                logger.info("Checking for listings expiring soon...")

                now = datetime.now()
                tomorrow = now + timedelta(hours=24)

                # Find listings expiring in 24 hours
                query = select(ShiftSwapListing).where(
                    and_(
                        ShiftSwapListing.status == ShiftSwapListingStatus.open,
                        ShiftSwapListing.expires_at >= now,
                        ShiftSwapListing.expires_at < tomorrow
                    )
                )
                result = await session.execute(query)
                listings = result.scalars().all()

                # Notify owners
                for listing in listings:
                    try:
                        notification = ShiftSwapNotification(
                            user_id=listing.user_id,
                            notification_type=NotificationType.swap_expiring,
                            title="Your shift swap listing is expiring soon",
                            message=f"Your listing for {listing.shift_date} expires in 24 hours. Extend it or repost if needed.",
                            listing_id=listing.id
                        )
                        session.add(notification)
                        logger.info(f"Notified user {listing.user_id} about expiring listing {listing.id}")
                    except Exception as e:
                        logger.error(f"Error notifying about expiring listing: {e}")

                await session.commit()
                logger.info(f"Notified owners of {len(listings)} listings expiring soon")

            except Exception as e:
                logger.error(f"Error checking expiring listings: {e}", exc_info=True)
                await session.rollback()

    @staticmethod
    async def clean_old_notifications():
        """
        Delete old notifications (older than 30 days)
        Runs daily
        """
        async with async_session_factory() as session:
            try:
                logger.info("Cleaning up old notifications...")

                cutoff_date = datetime.now() - timedelta(days=30)

                # Delete old notifications
                query = select(ShiftSwapNotification).where(
                    ShiftSwapNotification.created_at < cutoff_date
                )
                result = await session.execute(query)
                notifications = result.scalars().all()

                deleted_count = 0
                for notification in notifications:
                    await session.delete(notification)
                    deleted_count += 1

                await session.commit()
                logger.info(f"Deleted {deleted_count} old notifications")

            except Exception as e:
                logger.error(f"Error cleaning notifications: {e}", exc_info=True)
                await session.rollback()

    @staticmethod
    async def calculate_reliability_scores():
        """
        Recalculate reliability scores for all users
        Runs daily (off-peak, e.g., 2 AM)
        """
        async with async_session_factory() as session:
            try:
                logger.info("Recalculating reliability scores...")

                from app.models import SwapperReliabilityScore

                # Get all users with scores
                query = select(SwapperReliabilityScore)
                result = await session.execute(query)
                scores = result.scalars().all()

                updated_count = 0
                for score in scores:
                    service = ShiftSwapService(session)
                    service._recalculate_reliability_score(score)
                    updated_count += 1

                await session.commit()
                logger.info(f"Updated {updated_count} reliability scores")

            except Exception as e:
                logger.error(f"Error calculating reliability scores: {e}", exc_info=True)
                await session.rollback()

    @staticmethod
    async def process_pending_matches():
        """
        Process matches that are pending notification
        Ensure all pending matches get notified
        Runs every 30 minutes
        """
        async with async_session_factory() as session:
            try:
                logger.info("Processing pending matches...")

                from sqlalchemy import select

                # Get all unnotified matches
                query = select(ShiftSwapMatch).where(
                    ShiftSwapMatch.status == "pending_notification"
                )
                result = await session.execute(query)
                matches = result.scalars().all()

                if matches:
                    service = ShiftSwapService(session)
                    notified = await service.notify_matches(matches)
                    await session.commit()
                    logger.info(f"Processed {len(notified)} pending matches")
                else:
                    logger.info("No pending matches to process")

            except Exception as e:
                logger.error(f"Error processing pending matches: {e}", exc_info=True)
                await session.rollback()


# Job scheduling configuration for APScheduler
SHIFT_SWAP_JOBS = [
    {
        'func': ShiftSwapJobs.find_and_notify_matches,
        'trigger': 'interval',
        'hours': 1,
        'id': 'shift_swap_find_matches',
        'name': 'Find and notify compatible shift swaps',
        'replace_existing': True
    },
    {
        'func': ShiftSwapJobs.expire_old_listings,
        'trigger': 'interval',
        'hours': 6,
        'id': 'shift_swap_expire_listings',
        'name': 'Expire old shift swap listings',
        'replace_existing': True
    },
    {
        'func': ShiftSwapJobs.expire_soon_notifications,
        'trigger': 'interval',
        'hours': 6,
        'id': 'shift_swap_expire_soon_notifications',
        'name': 'Notify about listings expiring soon',
        'replace_existing': True
    },
    {
        'func': ShiftSwapJobs.clean_old_notifications,
        'trigger': 'cron',
        'hour': 3,
        'minute': 0,
        'id': 'shift_swap_clean_notifications',
        'name': 'Clean up old notifications',
        'replace_existing': True
    },
    {
        'func': ShiftSwapJobs.calculate_reliability_scores,
        'trigger': 'cron',
        'hour': 2,
        'minute': 0,
        'id': 'shift_swap_calculate_scores',
        'name': 'Calculate reliability scores',
        'replace_existing': True
    },
    {
        'func': ShiftSwapJobs.process_pending_matches,
        'trigger': 'interval',
        'minutes': 30,
        'id': 'shift_swap_process_pending',
        'name': 'Process pending matches',
        'replace_existing': True
    },
]


def register_shift_swap_jobs(scheduler):
    """
    Register all shift swap jobs with the scheduler

    Usage in main.py:
        from app.services.shift_swap_jobs import register_shift_swap_jobs
        register_shift_swap_jobs(scheduler)
    """
    for job_config in SHIFT_SWAP_JOBS:
        try:
            scheduler.add_job(**job_config)
            logger.info(f"Registered job: {job_config['name']}")
        except Exception as e:
            logger.error(f"Error registering job {job_config['id']}: {e}")
