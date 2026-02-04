"""
Payout Scheduler Service

Handles scheduled, automatic royalty payouts based on author preferences.
Supports: manual, weekly, biweekly, monthly, quarterly frequencies.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    IndieAuthor, AuthorPayoutSettings, PayoutFrequency,
    AuthorBalance, RoyaltyTransaction, RoyaltyTransactionStatus
)
from .stripe_connect_service import StripeConnectService

logger = logging.getLogger(__name__)


class PayoutSchedulerService:
    """Service for managing scheduled author payouts."""

    @staticmethod
    async def get_authors_due_for_payout(
        db: AsyncSession,
        frequency: PayoutFrequency
    ) -> List[Dict]:
        """
        Get all authors whose payout is due based on their frequency setting.

        Args:
            db: Database session
            frequency: PayoutFrequency enum

        Returns:
            List of authors ready for payout
        """
        # Get all authors with this payout frequency
        result = await db.execute(
            select(AuthorPayoutSettings).where(
                AuthorPayoutSettings.payout_frequency == frequency
            )
        )
        settings_list = result.scalars().all()

        eligible_authors = []

        for settings in settings_list:
            # Get author details
            author = await db.get(IndieAuthor, settings.author_id)
            if not author or not author.stripe_account_id or not author.stripe_charges_enabled:
                continue

            # Get balance
            balance_result = await db.execute(
                select(AuthorBalance).where(AuthorBalance.author_id == author.id)
            )
            balance = balance_result.scalar_one_or_none()
            if not balance or balance.available_balance < settings.minimum_payout_amount:
                continue

            eligible_authors.append({
                "author": author,
                "settings": settings,
                "balance": balance,
                "payout_amount": balance.available_balance
            })

        return eligible_authors

    @staticmethod
    async def process_weekly_payouts(db: AsyncSession) -> Dict:
        """
        Process payouts for all authors set to weekly frequency.
        Should be called every Sunday.
        """
        logger.info("Starting weekly payout processing")

        eligible = await PayoutSchedulerService.get_authors_due_for_payout(
            db, PayoutFrequency.WEEKLY
        )

        return await PayoutSchedulerService._process_payout_batch(
            db, eligible, "weekly"
        )

    @staticmethod
    async def process_biweekly_payouts(db: AsyncSession) -> Dict:
        """
        Process payouts for all authors set to biweekly frequency.
        Should be called every other Sunday.
        """
        logger.info("Starting biweekly payout processing")

        eligible = await PayoutSchedulerService.get_authors_due_for_payout(
            db, PayoutFrequency.BIWEEKLY
        )

        return await PayoutSchedulerService._process_payout_batch(
            db, eligible, "biweekly"
        )

    @staticmethod
    async def process_monthly_payouts(db: AsyncSession) -> Dict:
        """
        Process payouts for all authors set to monthly frequency.
        Should be called on the last day of each month.
        """
        logger.info("Starting monthly payout processing")

        eligible = await PayoutSchedulerService.get_authors_due_for_payout(
            db, PayoutFrequency.MONTHLY
        )

        return await PayoutSchedulerService._process_payout_batch(
            db, eligible, "monthly"
        )

    @staticmethod
    async def process_quarterly_payouts(db: AsyncSession) -> Dict:
        """
        Process payouts for all authors set to quarterly frequency.
        Should be called on last day of Mar, Jun, Sep, Dec.
        """
        logger.info("Starting quarterly payout processing")

        eligible = await PayoutSchedulerService.get_authors_due_for_payout(
            db, PayoutFrequency.QUARTERLY
        )

        return await PayoutSchedulerService._process_payout_batch(
            db, eligible, "quarterly"
        )

    @staticmethod
    async def _process_payout_batch(
        db: AsyncSession,
        eligible_authors: List[Dict],
        frequency_name: str
    ) -> Dict:
        """
        Internal method to process a batch of payouts.

        Args:
            db: Database session
            eligible_authors: List of authors to pay
            frequency_name: Human-readable frequency name

        Returns:
            Summary of payout results
        """
        results = {
            "frequency": frequency_name,
            "total_authors": len(eligible_authors),
            "total_amount": 0.0,
            "successful": 0,
            "failed": 0,
            "skipped": 0,
            "payouts": []
        }

        for author_data in eligible_authors:
            author = author_data["author"]
            settings = author_data["settings"]
            balance = author_data["balance"]
            amount = author_data["payout_amount"]

            # Skip if already has pending payout
            if balance.pending_payout_amount > 0:
                logger.info(
                    f"Skipping author {author.id} - payout already pending: "
                    f"${balance.pending_payout_amount:.2f}"
                )
                results["skipped"] += 1
                continue

            # Perform transfer
            amount_cents = int(amount * 100)
            success, message, transfer_id = await StripeConnectService.transfer_royalties(
                author_id=author.id,
                amount_cents=amount_cents,
                db=db,
                description=f"{frequency_name.capitalize()} royalty payout"
            )

            if success:
                # Mark all earned transactions as paid
                txn_result = await db.execute(
                    select(RoyaltyTransaction).where(
                        and_(
                            RoyaltyTransaction.author_id == author.id,
                            RoyaltyTransaction.status == RoyaltyTransactionStatus.EARNED
                        )
                    )
                )
                transactions = txn_result.scalars().all()

                for txn in transactions:
                    await StripeConnectService.RoyaltyCalculationService.mark_as_paid(txn.id, db)

                # Update balance
                balance.pending_payout_amount = 0.0
                await db.commit()

                results["successful"] += 1
                results["total_amount"] += amount

                results["payouts"].append({
                    "author_id": author.id,
                    "author_name": author.pen_name,
                    "amount": float(amount),
                    "transfer_id": transfer_id,
                    "status": "success"
                })

                logger.info(
                    f"Successfully paid ${amount:.2f} to author {author.id} "
                    f"({author.pen_name}) - Transfer: {transfer_id}"
                )

            else:
                results["failed"] += 1
                results["payouts"].append({
                    "author_id": author.id,
                    "author_name": author.pen_name,
                    "amount": float(amount),
                    "error": message,
                    "status": "failed"
                })

                logger.error(
                    f"Failed to pay author {author.id} ({author.pen_name}): {message}"
                )

        logger.info(
            f"{frequency_name.capitalize()} payout processing complete: "
            f"{results['successful']} successful, {results['failed']} failed, "
            f"${results['total_amount']:.2f} transferred"
        )

        return results

    @staticmethod
    async def get_next_payout_dates() -> Dict:
        """
        Get the next scheduled payout dates for each frequency.

        Returns:
            Dict with next payout date for each frequency
        """
        now = datetime.now(timezone.utc)
        today = now.date()

        # Calculate next dates
        next_sunday = today + timedelta(days=(6 - today.weekday()))
        next_biweekly = next_sunday + timedelta(days=7)
        next_month_start = today.replace(day=1) + timedelta(days=32)
        next_month_end = next_month_start.replace(day=1) - timedelta(days=1)
        next_quarter_end = PayoutSchedulerService._get_next_quarter_end(today)

        return {
            "weekly": next_sunday.isoformat(),
            "biweekly": next_biweekly.isoformat(),
            "monthly": next_month_end.isoformat(),
            "quarterly": next_quarter_end.isoformat()
        }

    @staticmethod
    def _get_next_quarter_end(today) -> str:
        """Get the end date of the next quarter."""
        quarter_ends = [
            (3, 31),   # Q1
            (6, 30),   # Q2
            (9, 30),   # Q3
            (12, 31),  # Q4
        ]

        for month, day in quarter_ends:
            if today.month < month or (today.month == month and today.day < day):
                return f"{today.year}-{month:02d}-{day:02d}"

        # Next year Q1
        return f"{today.year + 1}-03-31"


# Import here to avoid circular imports
from .indie_royalty_service import RoyaltyCalculationService
StripeConnectService.RoyaltyCalculationService = RoyaltyCalculationService
