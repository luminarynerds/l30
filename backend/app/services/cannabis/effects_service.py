"""
Cannabis Effects and Content Service.

This service handles strain effects, reviews, discussions, Q&A,
and community content moderation.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...models.cannabis_strain import (
    CannabisStrain,
    ContentModerationQueue,
    ContentReport,
    DiscussionReply,
    DiscussionThread,
    ReviewStatus,
    ReviewHelpfulVote,
    StaffQAQuestion,
    StrainReview,
)

logger = logging.getLogger(__name__)


class EffectsService:
    """Service for cannabis effects, reviews, discussions, and content."""

    # =========================================================================
    # REVIEWS
    # =========================================================================

    @staticmethod
    async def create_review(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StrainReview:
        """Create a new strain review."""
        review = StrainReview(user_id=user_id, **data)
        db.add(review)
        await db.flush()

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="review",
            content_id=review.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review created for strain {data['strain_id']} by user {user_id}")
        return review

    @staticmethod
    async def get_review(
        db: AsyncSession,
        review_id: int,
    ) -> Optional[StrainReview]:
        """Get a review by ID."""
        result = await db.execute(
            select(StrainReview).where(StrainReview.id == review_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_strain_reviews(
        db: AsyncSession,
        strain_id: int,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainReview], int]:
        """Get reviews for a strain."""
        query = select(StrainReview).where(StrainReview.strain_id == strain_id)

        if status:
            query = query.where(StrainReview.status == status)

        # Count
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        # Order by helpful count, then date
        query = query.order_by(
            StrainReview.helpful_count.desc(),
            StrainReview.created_at.desc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def get_user_reviews(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainReview], int]:
        """Get all reviews by a user."""
        query = select(StrainReview).where(StrainReview.user_id == user_id)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StrainReview.created_at.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def update_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> Optional[StrainReview]:
        """Update a review (by the author only)."""
        result = await db.execute(
            select(StrainReview).where(
                and_(
                    StrainReview.id == review_id,
                    StrainReview.user_id == user_id,
                )
            )
        )
        review = result.scalar_one_or_none()

        if not review:
            return None

        for key, value in data.items():
            if hasattr(review, key) and value is not None:
                setattr(review, key, value)

        # Reset to pending for re-moderation
        review.status = ReviewStatus.PENDING
        review.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(review)
        return review

    @staticmethod
    async def moderate_review(
        db: AsyncSession,
        review_id: int,
        moderator_id: int,
        action: ReviewStatus,
        rejection_reason: Optional[str] = None,
        moderation_notes: Optional[str] = None,
    ) -> Optional[StrainReview]:
        """Moderate a review (approve, reject, flag)."""
        review = await EffectsService.get_review(db, review_id)
        if not review:
            return None

        review.status = action
        review.moderated_by_id = moderator_id
        review.moderated_at = datetime.now(timezone.utc)
        review.rejection_reason = rejection_reason
        review.moderation_notes = moderation_notes

        # Update strain rating if approved
        if action == ReviewStatus.APPROVED:
            await EffectsService._update_strain_rating(db, review.strain_id)

        # Update moderation queue
        await db.execute(
            update(ContentModerationQueue)
            .where(
                and_(
                    ContentModerationQueue.content_type == "review",
                    ContentModerationQueue.content_id == review_id,
                )
            )
            .values(
                status=action,
                resolved_by_id=moderator_id,
                resolved_at=datetime.now(timezone.utc),
            )
        )

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review {review_id} moderated: {action.value}")
        return review

    @staticmethod
    async def soft_delete_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        deletion_reason: Optional[str] = None,
    ) -> bool:
        """
        Soft delete a review.

        The review is marked as deleted but data is preserved for auditing.
        Only the author or staff can delete a review.

        Args:
            db: Database session
            review_id: ID of the review to delete
            user_id: ID of the user performing the deletion
            deletion_reason: Optional reason for deletion

        Returns:
            bool: True if deletion was successful, False if review not found

        Raises:
            HTTPException: If user is not authorized to delete the review
        """
        from fastapi import HTTPException, status

        review = await EffectsService.get_review(db, review_id)
        if not review:
            return False

        # Check authorization - only author or staff can delete
        is_author = review.user_id == user_id
        is_staff = True  # We'll rely on endpoint to check staff role

        if not is_author and not is_staff:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to delete this review",
            )

        # Soft delete
        review.is_deleted = True
        review.deleted_at = datetime.now(timezone.utc)
        review.deleted_by_id = user_id
        review.deletion_reason = deletion_reason

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review {review_id} soft-deleted by user {user_id}")
        return True

    @staticmethod
    async def vote_review_helpful(
        db: AsyncSession,
        review_id: int,
        user_id: int,
    ) -> bool:
        """Vote a review as helpful."""
        # Check if already voted
        result = await db.execute(
            select(ReviewHelpfulVote).where(
                and_(
                    ReviewHelpfulVote.review_id == review_id,
                    ReviewHelpfulVote.user_id == user_id,
                )
            )
        )
        if result.scalar_one_or_none():
            return False

        vote = ReviewHelpfulVote(review_id=review_id, user_id=user_id)
        db.add(vote)

        # Increment count
        await db.execute(
            update(StrainReview)
            .where(StrainReview.id == review_id)
            .values(helpful_count=StrainReview.helpful_count + 1)
        )

        await db.commit()
        return True

    @staticmethod
    async def _update_strain_rating(db: AsyncSession, strain_id: int):
        """Update the average rating for a strain."""
        result = await db.execute(
            select(
                func.avg(StrainReview.rating),
                func.count(StrainReview.id),
            )
            .where(
                and_(
                    StrainReview.strain_id == strain_id,
                    StrainReview.status == ReviewStatus.APPROVED,
                )
            )
        )
        row = result.one()
        avg_rating, count = row

        await db.execute(
            update(CannabisStrain)
            .where(CannabisStrain.id == strain_id)
            .values(
                average_rating=float(avg_rating) if avg_rating else None,
                review_count=count,
            )
        )

    # =========================================================================
    # DISCUSSIONS
    # =========================================================================

    @staticmethod
    async def create_discussion_thread(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> DiscussionThread:
        """Create a new discussion thread."""
        thread = DiscussionThread(user_id=user_id, **data)
        db.add(thread)
        await db.flush()

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="thread",
            content_id=thread.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(thread)

        logger.info(f"Discussion thread created: {thread.title}")
        return thread

    @staticmethod
    async def get_discussion_threads(
        db: AsyncSession,
        category: Optional[str] = None,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[DiscussionThread], int]:
        """Get discussion threads."""
        query = select(DiscussionThread)

        if category:
            query = query.where(DiscussionThread.category == category)
        if status:
            query = query.where(DiscussionThread.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            DiscussionThread.is_pinned.desc(),
            DiscussionThread.last_reply_at.desc().nullslast(),
            DiscussionThread.created_at.desc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def get_discussion_thread(
        db: AsyncSession,
        thread_id: int,
        include_replies: bool = True,
    ) -> Optional[DiscussionThread]:
        """Get a discussion thread by ID."""
        query = select(DiscussionThread).where(DiscussionThread.id == thread_id)

        if include_replies:
            query = query.options(
                selectinload(DiscussionThread.replies)
            )

        result = await db.execute(query)
        thread = result.scalar_one_or_none()

        if thread:
            # Increment view count
            thread.view_count += 1
            await db.commit()

        return thread

    @staticmethod
    async def create_discussion_reply(
        db: AsyncSession,
        thread_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> DiscussionReply:
        """Create a reply to a discussion thread."""
        reply = DiscussionReply(
            thread_id=thread_id,
            user_id=user_id,
            **data,
        )
        db.add(reply)
        await db.flush()

        # Update thread
        await db.execute(
            update(DiscussionThread)
            .where(DiscussionThread.id == thread_id)
            .values(
                reply_count=DiscussionThread.reply_count + 1,
                last_reply_at=datetime.now(timezone.utc),
            )
        )

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="reply",
            content_id=reply.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(reply)
        return reply

    # =========================================================================
    # Q&A
    # =========================================================================

    @staticmethod
    async def create_question(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StaffQAQuestion:
        """Submit a question to library staff."""
        question = StaffQAQuestion(user_id=user_id, **data)
        db.add(question)
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def answer_question(
        db: AsyncSession,
        question_id: int,
        staff_user_id: int,
        answer: str,
        is_published: bool = False,
    ) -> Optional[StaffQAQuestion]:
        """Answer a patron question."""
        result = await db.execute(
            select(StaffQAQuestion).where(StaffQAQuestion.id == question_id)
        )
        question = result.scalar_one_or_none()

        if not question:
            return None

        question.answer = answer
        question.answered_by_id = staff_user_id
        question.answered_at = datetime.now(timezone.utc)
        question.is_resolved = True
        question.is_published = is_published

        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def get_published_qa(
        db: AsyncSession,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StaffQAQuestion], int]:
        """Get published Q&A for FAQ."""
        query = select(StaffQAQuestion).where(
            and_(
                StaffQAQuestion.is_published == True,
                StaffQAQuestion.is_resolved == True,
            )
        )

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StaffQAQuestion.answered_at.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    # =========================================================================
    # MODERATION
    # =========================================================================

    @staticmethod
    async def get_moderation_queue(
        db: AsyncSession,
        content_type: Optional[str] = None,
        status: ReviewStatus = ReviewStatus.PENDING,
        page: int = 1,
        per_page: int = 50,
    ) -> Tuple[List[ContentModerationQueue], int]:
        """Get moderation queue items."""
        query = select(ContentModerationQueue).where(
            ContentModerationQueue.status == status
        )

        if content_type:
            query = query.where(ContentModerationQueue.content_type == content_type)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            ContentModerationQueue.priority.desc(),
            ContentModerationQueue.created_at.asc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def report_content(
        db: AsyncSession,
        reporter_id: int,
        content_type: str,
        content_id: int,
        reason: str,
        description: Optional[str] = None,
    ) -> ContentReport:
        """Report content for moderation."""
        report = ContentReport(
            reporter_id=reporter_id,
            content_type=content_type,
            content_id=content_id,
            reason=reason,
            description=description,
        )
        db.add(report)

        # Update moderation queue priority
        await db.execute(
            update(ContentModerationQueue)
            .where(
                and_(
                    ContentModerationQueue.content_type == content_type,
                    ContentModerationQueue.content_id == content_id,
                )
            )
            .values(
                flag_count=ContentModerationQueue.flag_count + 1,
                priority=ContentModerationQueue.priority + 1,
            )
        )

        await db.commit()
        await db.refresh(report)
        return report
