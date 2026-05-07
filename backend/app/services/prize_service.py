# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Prize/Reward Service for Reading Programs

Handles prize management, redemption tracking, and eligibility verification.
"""

import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import (
    ReadingPrize,
    PrizeRedemption,
    RedemptionStatus,
    ReadingProgram,
    ReadingRegistration,
    ReadingLogEntry,
    User,
)


class PrizeService:
    """Service for managing reading program prizes and redemptions."""

    def __init__(self, db: AsyncSession):
        """Initialize the prize service with a database session.

        Args:
            db: AsyncSession for database operations
        """
        self.db = db

    async def get_available_prizes(self, program_id: int) -> List[ReadingPrize]:
        """
        Get list of prizes currently available for a reading program.

        Filters by:
        - Program ID
        - Is active
        - Within available date range
        - Remaining quantity > 0 (if quantity limited)

        Args:
            program_id: Reading program ID

        Returns:
            List of available ReadingPrize objects
        """
        today = datetime.now(timezone.utc).date()

        query = select(ReadingPrize).where(
            and_(
                ReadingPrize.program_id == program_id,
                ReadingPrize.is_active == True,
                ReadingPrize.available_from <= today,
                ReadingPrize.available_until >= today,
            )
        ).order_by(ReadingPrize.sort_order)

        result = await self.db.execute(query)
        prizes = result.scalars().all()

        # Filter out prizes with no remaining quantity
        available_prizes = [
            p for p in prizes
            if p.remaining_quantity > 0
        ]

        return available_prizes

    async def get_user_eligibility(
        self,
        user_id: int,
        prize_id: int,
        registration_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Check if a user qualifies for a prize based on reading achievement.

        Evaluates:
        - Prize threshold type (books, minutes, pages, streak)
        - User's reading progress
        - Previously redeemed prizes

        Args:
            user_id: User ID
            prize_id: Reading prize ID
            registration_id: Optional reading registration ID

        Returns:
            Dict with eligibility status and details:
                - eligible: bool
                - reason: str (explanation if not eligible)
                - user_progress: dict (current reading stats)
                - threshold_required: int
        """
        # Get prize details
        prize_query = select(ReadingPrize).where(ReadingPrize.id == prize_id)
        prize_result = await self.db.execute(prize_query)
        prize = prize_result.scalar_one_or_none()

        if not prize:
            return {
                "eligible": False,
                "reason": "Prize not found"
            }

        # Check if user already redeemed this prize
        existing_redemption = select(PrizeRedemption).where(
            and_(
                PrizeRedemption.user_id == user_id,
                PrizeRedemption.prize_id == prize_id,
                PrizeRedemption.status != RedemptionStatus.CANCELLED,
                PrizeRedemption.status != RedemptionStatus.EXPIRED,
            )
        )
        existing = await self.db.execute(existing_redemption)
        if existing.scalar_one_or_none():
            return {
                "eligible": False,
                "reason": "User has already redeemed this prize"
            }

        # Get user's reading progress for this program
        progress = await self._get_user_reading_progress(
            user_id,
            prize.program_id,
            registration_id
        )

        # Check threshold
        user_value = progress.get(prize.threshold_type, 0)
        meets_threshold = user_value >= prize.threshold_value

        return {
            "eligible": meets_threshold,
            "reason": "User meets threshold" if meets_threshold
                     else f"User has {user_value} {prize.threshold_type}, need {prize.threshold_value}",
            "user_progress": progress,
            "threshold_required": prize.threshold_value,
            "user_current": user_value,
        }

    async def redeem_prize(
        self,
        user_id: int,
        prize_id: int,
        registration_id: Optional[int] = None,
        delivery_method: Optional[str] = None,
        delivery_address: Optional[str] = None,
    ) -> PrizeRedemption:
        """
        Create a prize redemption claim for a user.

        Validates eligibility and creates redemption record.

        Args:
            user_id: User claiming the prize
            prize_id: Prize being redeemed
            registration_id: Optional reading registration
            delivery_method: Method of delivery (in_person, email, mail, code)
            delivery_address: Address for physical delivery if applicable

        Returns:
            Created PrizeRedemption object

        Raises:
            ValueError: If user doesn't meet eligibility criteria
            RuntimeError: If prize has no remaining quantity
        """
        # Verify eligibility
        eligibility = await self.get_user_eligibility(user_id, prize_id, registration_id)
        if not eligibility.get("eligible"):
            raise ValueError(f"User not eligible: {eligibility.get('reason')}")

        # Get prize and verify quantity
        prize_query = select(ReadingPrize).where(ReadingPrize.id == prize_id)
        prize_result = await self.db.execute(prize_query)
        prize = prize_result.scalar_one_or_none()

        if prize.remaining_quantity <= 0:
            raise RuntimeError("No remaining prize quantity available")

        # Create verification code
        verification_code = str(uuid.uuid4())[:12].upper()

        # Create redemption record
        redemption = PrizeRedemption(
            prize_id=prize_id,
            user_id=user_id,
            registration_id=registration_id,
            verification_code=verification_code,
            status=RedemptionStatus.PENDING,
            delivery_method=delivery_method,
            delivery_address=delivery_address,
        )

        self.db.add(redemption)
        await self.db.commit()
        await self.db.refresh(redemption)

        return redemption

    async def approve_redemption(
        self,
        redemption_id: int,
        approved_by_id: int,
        approval_notes: Optional[str] = None
    ) -> PrizeRedemption:
        """
        Approve a pending prize redemption.

        Staff/admin action to verify and approve a redemption claim.

        Args:
            redemption_id: Redemption record ID
            approved_by_id: User ID of approver
            approval_notes: Optional notes on approval

        Returns:
            Updated PrizeRedemption object

        Raises:
            ValueError: If redemption not in PENDING status
        """
        query = select(PrizeRedemption).where(
            PrizeRedemption.id == redemption_id
        ).options(selectinload(PrizeRedemption.prize))

        result = await self.db.execute(query)
        redemption = result.scalar_one_or_none()

        if not redemption:
            raise ValueError(f"Redemption {redemption_id} not found")

        if redemption.status != RedemptionStatus.PENDING:
            raise ValueError(
                f"Cannot approve redemption in {redemption.status} status"
            )

        redemption.status = RedemptionStatus.APPROVED
        redemption.approved_at = datetime.now(timezone.utc)
        redemption.approved_by_id = approved_by_id
        redemption.approval_notes = approval_notes

        await self.db.commit()
        await self.db.refresh(redemption)

        return redemption

    async def deliver_redemption(
        self,
        redemption_id: int,
        delivery_info: Dict[str, Any]
    ) -> PrizeRedemption:
        """
        Mark a redemption as delivered.

        Updates delivery tracking information and marks prize as delivered.

        Args:
            redemption_id: Redemption record ID
            delivery_info: Dict with delivery details:
                - delivery_method: str (in_person, email, mail, code)
                - delivery_address: str (optional)
                - tracking_info: str (optional, for shipment tracking)

        Returns:
            Updated PrizeRedemption object

        Raises:
            ValueError: If redemption not in APPROVED status
        """
        query = select(PrizeRedemption).where(
            PrizeRedemption.id == redemption_id
        ).options(selectinload(PrizeRedemption.prize))

        result = await self.db.execute(query)
        redemption = result.scalar_one_or_none()

        if not redemption:
            raise ValueError(f"Redemption {redemption_id} not found")

        if redemption.status != RedemptionStatus.APPROVED:
            raise ValueError(
                f"Cannot deliver redemption in {redemption.status} status"
            )

        redemption.status = RedemptionStatus.DELIVERED
        redemption.delivered_at = datetime.now(timezone.utc)
        redemption.delivery_method = delivery_info.get("delivery_method", redemption.delivery_method)
        redemption.delivery_address = delivery_info.get("delivery_address", redemption.delivery_address)
        redemption.tracking_info = delivery_info.get("tracking_info")

        # Update prize redeemed count
        if redemption.prize:
            redemption.prize.quantity_redeemed += 1

        await self.db.commit()
        await self.db.refresh(redemption)

        return redemption

    async def cancel_redemption(
        self,
        redemption_id: int,
        cancelled_by_id: int,
        cancellation_reason: str
    ) -> PrizeRedemption:
        """
        Cancel a prize redemption.

        Can be called at any point to cancel a redemption (e.g., due to fraud,
        user request, or prize no longer available).

        Args:
            redemption_id: Redemption record ID
            cancelled_by_id: User ID of person cancelling
            cancellation_reason: Reason for cancellation

        Returns:
            Updated PrizeRedemption object
        """
        query = select(PrizeRedemption).where(
            PrizeRedemption.id == redemption_id
        ).options(selectinload(PrizeRedemption.prize))

        result = await self.db.execute(query)
        redemption = result.scalar_one_or_none()

        if not redemption:
            raise ValueError(f"Redemption {redemption_id} not found")

        # Only decrement count if it was already delivered
        if redemption.status == RedemptionStatus.DELIVERED and redemption.prize:
            redemption.prize.quantity_redeemed = max(0, redemption.prize.quantity_redeemed - 1)

        redemption.status = RedemptionStatus.CANCELLED
        redemption.cancelled_at = datetime.now(timezone.utc)
        redemption.cancelled_by_id = cancelled_by_id
        redemption.cancellation_reason = cancellation_reason

        await self.db.commit()
        await self.db.refresh(redemption)

        return redemption

    async def get_user_redemptions(
        self,
        user_id: int,
        status: Optional[RedemptionStatus] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> tuple[List[PrizeRedemption], int]:
        """
        Get all prize redemptions for a user.

        Optionally filter by status and support pagination.

        Args:
            user_id: User ID
            status: Optional filter by RedemptionStatus
            limit: Number of results to return
            offset: Number of results to skip

        Returns:
            Tuple of (redemptions list, total count)
        """
        query = select(PrizeRedemption).where(
            PrizeRedemption.user_id == user_id
        ).options(
            selectinload(PrizeRedemption.prize),
            selectinload(PrizeRedemption.registration)
        )

        if status:
            query = query.where(PrizeRedemption.status == status)

        # Get total count
        count_query = select(func.count(PrizeRedemption.id)).where(
            PrizeRedemption.user_id == user_id
        )
        if status:
            count_query = count_query.where(PrizeRedemption.status == status)

        count_result = await self.db.execute(count_query)
        total = count_result.scalar() or 0

        # Get paginated results
        query = query.order_by(PrizeRedemption.claimed_at.desc()).limit(limit).offset(offset)
        result = await self.db.execute(query)
        redemptions = result.scalars().all()

        return redemptions, total

    async def _get_user_reading_progress(
        self,
        user_id: int,
        program_id: int,
        registration_id: Optional[int] = None
    ) -> Dict[str, int]:
        """
        Get user's reading progress for a program.

        Calculates books read, minutes read, pages read, and current streak.

        Args:
            user_id: User ID
            program_id: Reading program ID
            registration_id: Optional reading registration ID

        Returns:
            Dict with progress metrics:
                - books: number of unique books
                - minutes: total reading minutes
                - pages: estimated pages (books * 300)
                - streak: current reading streak
        """
        # Get reading logs for this program
        query = select(ReadingLogEntry).where(
            and_(
                ReadingLogEntry.registration_id == registration_id
                if registration_id
                else ReadingLogEntry.user_id == user_id,
                ReadingLogEntry.is_approved == True,
            )
        ).order_by(ReadingLogEntry.reading_date.desc())

        result = await self.db.execute(query)
        logs = result.scalars().all()

        # Calculate metrics
        total_minutes = sum(log.minutes_read for log in logs) if logs else 0
        unique_books = len(set(log.book_title for log in logs if log.book_title)) if logs else 0
        estimated_pages = unique_books * 300  # Estimate

        # Calculate streak (consecutive days with reading logs)
        streak = await self._calculate_reading_streak(user_id, program_id)

        return {
            "books": unique_books,
            "minutes": total_minutes,
            "pages": estimated_pages,
            "streak": streak,
        }

    async def _calculate_reading_streak(self, user_id: int, program_id: int) -> int:
        """
        Calculate the current reading streak for a user in a program.

        A streak is consecutive days with at least one reading log.

        Args:
            user_id: User ID
            program_id: Reading program ID

        Returns:
            Current streak count (in days)
        """
        # Get recent reading logs ordered by date
        query = select(ReadingLogEntry.reading_date).where(
            and_(
                ReadingLogEntry.user_id == user_id,
                ReadingLogEntry.is_approved == True,
            )
        ).distinct().order_by(ReadingLogEntry.reading_date.desc()).limit(365)

        result = await self.db.execute(query)
        dates = sorted(result.scalars().all(), reverse=True)

        if not dates:
            return 0

        streak = 1
        today = datetime.now(timezone.utc).date()
        last_date = dates[0]

        # Only count if last activity was today or yesterday
        if (today - last_date).days > 1:
            return 0

        # Count consecutive days
        for i in range(1, len(dates)):
            if (dates[i-1] - dates[i]).days == 1:
                streak += 1
            else:
                break

        return streak

    async def expire_old_redemptions(
        self,
        days_old: int = 30
    ) -> int:
        """
        Mark old pending/approved redemptions as expired.

        Useful for cleanup of unredeemed prizes that have passed their expiration.

        Args:
            days_old: Mark redemptions older than this many days as expired

        Returns:
            Number of redemptions expired
        """
        cutoff_date = datetime.now(timezone.utc) - timedelta(days=days_old)

        query = select(PrizeRedemption).where(
            and_(
                PrizeRedemption.status.in_([
                    RedemptionStatus.PENDING,
                    RedemptionStatus.APPROVED
                ]),
                PrizeRedemption.claimed_at < cutoff_date,
            )
        )

        result = await self.db.execute(query)
        redemptions = result.scalars().all()

        count = 0
        for redemption in redemptions:
            redemption.status = RedemptionStatus.EXPIRED
            count += 1

        if count > 0:
            await self.db.commit()

        return count
