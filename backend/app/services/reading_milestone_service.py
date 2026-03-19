"""Service layer for reading milestone operations."""

import logging
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading_milestone import ReadingMilestone
from ..models.reading_status import ReadingStatus, ShelfStatus

logger = logging.getLogger(__name__)

# Milestone thresholds for books finished
BOOKS_FINISHED_THRESHOLDS = [1, 5, 10, 25, 50, 100]

# Reading goal percentage thresholds
GOAL_THRESHOLDS = [25, 50, 75, 100]


class ReadingMilestoneService:
    """Business logic for reading milestones."""

    @staticmethod
    async def check_and_award(
        db: AsyncSession,
        user_id: int,
        trigger: str = "general",
    ) -> Optional[ReadingMilestone]:
        """Check all milestone conditions and award the first new one found.

        Returns the newly earned milestone, or None.
        """
        # Check books finished milestones
        finished_count_result = await db.execute(
            select(func.count(ReadingStatus.id))
            .where(
                ReadingStatus.user_id == user_id,
                ReadingStatus.status == ShelfStatus.finished,
            )
        )
        finished_count = finished_count_result.scalar() or 0

        for threshold in BOOKS_FINISHED_THRESHOLDS:
            if finished_count >= threshold:
                milestone = await ReadingMilestoneService._try_award(
                    db,
                    user_id,
                    milestone_type="books_finished",
                    milestone_key=f"books_finished_{threshold}",
                    title=f"{threshold} {'Book' if threshold == 1 else 'Books'} Finished!",
                    description=f"You've finished {threshold} {'book' if threshold == 1 else 'books'}. Keep going!",
                )
                if milestone:
                    return milestone

        # Check first progress log milestone
        if trigger == "progress":
            from ..models.reading_progress import ReadingProgress
            progress_count_result = await db.execute(
                select(func.count(ReadingProgress.id))
                .where(ReadingProgress.user_id == user_id)
            )
            progress_count = progress_count_result.scalar() or 0
            if progress_count == 1:
                milestone = await ReadingMilestoneService._try_award(
                    db,
                    user_id,
                    milestone_type="first_progress",
                    milestone_key="first_progress",
                    title="First Reading Log!",
                    description="You logged your first reading progress. Your reading journey begins!",
                )
                if milestone:
                    return milestone

        return None

    @staticmethod
    async def _try_award(
        db: AsyncSession,
        user_id: int,
        milestone_type: str,
        milestone_key: str,
        title: str,
        description: str,
    ) -> Optional[ReadingMilestone]:
        """Award a milestone if not already earned. Returns milestone or None."""
        existing = await db.execute(
            select(ReadingMilestone).where(
                ReadingMilestone.user_id == user_id,
                ReadingMilestone.milestone_key == milestone_key,
            )
        )
        if existing.scalar_one_or_none():
            return None

        milestone = ReadingMilestone(
            user_id=user_id,
            milestone_type=milestone_type,
            milestone_key=milestone_key,
            title=title,
            description=description,
        )
        db.add(milestone)
        await db.flush()
        logger.info("Milestone awarded: user_id=%s key=%s", user_id, milestone_key)
        return milestone

    @staticmethod
    async def get_milestones(
        db: AsyncSession,
        user_id: int,
        include_dismissed: bool = False,
    ) -> list[ReadingMilestone]:
        query = select(ReadingMilestone).where(ReadingMilestone.user_id == user_id)
        if not include_dismissed:
            query = query.where(ReadingMilestone.dismissed == False)  # noqa: E712
        query = query.order_by(ReadingMilestone.earned_at.desc())
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def dismiss_milestone(
        db: AsyncSession,
        user_id: int,
        milestone_id: int,
    ) -> bool:
        result = await db.execute(
            select(ReadingMilestone).where(
                ReadingMilestone.id == milestone_id,
                ReadingMilestone.user_id == user_id,
            )
        )
        milestone = result.scalar_one_or_none()
        if not milestone:
            return False
        milestone.dismissed = True
        await db.commit()
        return True
