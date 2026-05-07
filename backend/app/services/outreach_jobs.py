# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Background job handlers for outreach services.

This module provides scheduled tasks for:
- Outreach overdue checkout notifications
- Outreach visit reminders
- Outreach deposit expiry warnings
- Outreach monthly statistics aggregation
- Outreach institutional card expiration processing
"""

from datetime import date, timedelta

from ..core.database import AsyncSessionLocal
from ..core.logging import get_logger

logger = get_logger(__name__)


async def process_outreach_overdue_checkouts() -> None:
    """Process bulk overdue notifications for outreach collections.

    This job runs daily at 8 AM and:
    1. Finds bulk checkout groups that have overdue items
    2. Notifies the outreach coordinator of overdue items
    3. Tracks notification history for auditing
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
