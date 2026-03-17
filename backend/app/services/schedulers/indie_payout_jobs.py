"""Scheduled jobs for Indie Author payout processing."""

from ...core.database import AsyncSessionLocal
from ...core.logging import get_logger

logger = get_logger(__name__)


async def process_weekly_payouts() -> None:
    """Process payouts for authors on weekly frequency.

    Runs every Sunday at 2 AM. Finds all authors with weekly payout
    preference who have met minimum payout thresholds and initiates
    Stripe transfers.
    """
    logger.info("Starting scheduled weekly indie author payouts")
    try:
        async with AsyncSessionLocal() as db:
            from ..payout_scheduler_service import PayoutSchedulerService

            results = await PayoutSchedulerService.process_weekly_payouts(db)
            logger.info(
                "Weekly payouts complete: %s successful, %s failed, $%.2f transferred",
                results['successful'], results['failed'], results['total_amount']
            )
    except Exception as e:
        logger.error("Error in weekly payout processing: %s", e, exc_info=True)


async def process_biweekly_payouts() -> None:
    """Process payouts for authors on biweekly frequency.

    Runs every other Sunday at 2:30 AM. Uses the same logic as weekly
    but targets authors who selected biweekly payout frequency.
    """
    logger.info("Starting scheduled biweekly indie author payouts")
    try:
        async with AsyncSessionLocal() as db:
            from ..payout_scheduler_service import PayoutSchedulerService

            results = await PayoutSchedulerService.process_biweekly_payouts(db)
            logger.info(
                "Biweekly payouts complete: %s successful, %s failed, $%.2f transferred",
                results['successful'], results['failed'], results['total_amount']
            )
    except Exception as e:
        logger.error("Error in biweekly payout processing: %s", e, exc_info=True)


async def process_monthly_payouts() -> None:
    """Process payouts for authors on monthly frequency.

    Runs on the last day of each month at 3 AM. Pays out all authors
    who selected monthly frequency and met their minimum threshold.
    """
    logger.info("Starting scheduled monthly indie author payouts")
    try:
        async with AsyncSessionLocal() as db:
            from ..payout_scheduler_service import PayoutSchedulerService

            results = await PayoutSchedulerService.process_monthly_payouts(db)
            logger.info(
                "Monthly payouts complete: %s successful, %s failed, $%.2f transferred",
                results['successful'], results['failed'], results['total_amount']
            )
    except Exception as e:
        logger.error("Error in monthly payout processing: %s", e, exc_info=True)


async def process_quarterly_payouts() -> None:
    """Process payouts for authors on quarterly frequency.

    Runs on the last day of Mar, Jun, Sep, Dec at 3:30 AM.
    """
    logger.info("Starting scheduled quarterly indie author payouts")
    try:
        async with AsyncSessionLocal() as db:
            from ..payout_scheduler_service import PayoutSchedulerService

            results = await PayoutSchedulerService.process_quarterly_payouts(db)
            logger.info(
                "Quarterly payouts complete: %s successful, %s failed, $%.2f transferred",
                results['successful'], results['failed'], results['total_amount']
            )
    except Exception as e:
        logger.error("Error in quarterly payout processing: %s", e, exc_info=True)
