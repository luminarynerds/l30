"""Service for Author AMA (Ask Me Anything) sessions."""

import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, func, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.ama_session import (
    AmaSession, AmaQuestion, AmaQuestionUpvote,
    AmaSessionStatus, QuestionModerationStatus,
)
from ..models.event import Event
from ..models.user import User

logger = logging.getLogger(__name__)


class AmaService:
    """Service for managing Author AMA sessions."""

    # ------------------------------------------------------------------
    # Session CRUD
    # ------------------------------------------------------------------

    @staticmethod
    async def create_ama(
        db: AsyncSession,
        event_id: int,
        created_by: User,
        indie_author_id: Optional[int] = None,
        guest_author_name: Optional[str] = None,
        guest_author_bio: Optional[str] = None,
        guest_author_photo_url: Optional[str] = None,
        grace_period_hours: int = 48,
    ) -> AmaSession:
        """Staff creates an AMA session linked to an event."""
        # Verify event exists
        event = await db.get(Event, event_id)
        if not event:
            raise ValueError(f"Event {event_id} not found")

        # Mark event as AMA type
        event.event_type = "ama"

        session = AmaSession(
            event_id=event_id,
            status=AmaSessionStatus.UPCOMING,
            indie_author_id=indie_author_id,
            guest_author_name=guest_author_name,
            guest_author_bio=guest_author_bio,
            guest_author_photo_url=guest_author_photo_url,
            grace_period_hours=grace_period_hours,
            created_by_id=created_by.id,
        )

        # Generate guest token if this is a guest author AMA
        if not indie_author_id and guest_author_name:
            session.guest_author_token = secrets.token_urlsafe(32)

        db.add(session)
        await db.commit()
        await db.refresh(session)
        logger.info("AMA session %d created for event %d by %s", session.id, event_id, created_by.email)
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int) -> Optional[AmaSession]:
        """Get a single AMA session with relationships loaded."""
        result = await db.execute(
            select(AmaSession)
            .options(selectinload(AmaSession.event), selectinload(AmaSession.indie_author))
            .where(AmaSession.id == session_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_sessions(
        db: AsyncSession,
        status: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[AmaSession], int]:
        """List AMA sessions with optional status filter."""
        query = select(AmaSession).options(
            selectinload(AmaSession.event),
            selectinload(AmaSession.indie_author),
        )
        count_query = select(func.count(AmaSession.id))

        if status:
            query = query.where(AmaSession.status == status)
            count_query = count_query.where(AmaSession.status == status)

        # Order: live first, then upcoming by event start, then archived newest first
        query = query.order_by(
            # Live sessions first
            (AmaSession.status == AmaSessionStatus.LIVE).desc(),
            (AmaSession.status == AmaSessionStatus.GRACE_PERIOD).desc(),
            (AmaSession.status == AmaSessionStatus.UPCOMING).desc(),
            AmaSession.created_at.desc(),
        )
        query = query.limit(limit).offset(offset)

        result = await db.execute(query)
        sessions = list(result.scalars().all())

        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        return sessions, total

    @staticmethod
    async def get_author_sessions(
        db: AsyncSession,
        indie_author_id: int,
    ) -> list[AmaSession]:
        """Get all AMA sessions for a specific indie author."""
        result = await db.execute(
            select(AmaSession)
            .options(selectinload(AmaSession.event))
            .where(AmaSession.indie_author_id == indie_author_id)
            .order_by(AmaSession.created_at.desc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def update_session(
        db: AsyncSession,
        session_id: int,
        **kwargs,
    ) -> Optional[AmaSession]:
        """Update AMA session fields."""
        session = await db.get(AmaSession, session_id)
        if not session:
            return None

        for key, value in kwargs.items():
            if hasattr(session, key) and value is not None:
                setattr(session, key, value)

        await db.commit()
        await db.refresh(session)
        return session

    # ------------------------------------------------------------------
    # Status Transitions (Staff only)
    # ------------------------------------------------------------------

    VALID_TRANSITIONS = {
        AmaSessionStatus.UPCOMING: [AmaSessionStatus.LIVE, AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.LIVE: [AmaSessionStatus.GRACE_PERIOD, AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.GRACE_PERIOD: [AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.ARCHIVED: [],
    }

    @staticmethod
    async def update_status(
        db: AsyncSession,
        session_id: int,
        new_status: AmaSessionStatus,
        staff_user: User,
    ) -> AmaSession:
        """Staff transitions AMA status. Validates transition is allowed."""
        session = await db.get(AmaSession, session_id)
        if not session:
            raise ValueError(f"AMA session {session_id} not found")

        allowed = AmaService.VALID_TRANSITIONS.get(session.status, [])
        if new_status not in allowed:
            raise ValueError(
                f"Cannot transition from {session.status.value} to {new_status.value}. "
                f"Allowed: {[s.value for s in allowed]}"
            )

        session.status = new_status

        # Compute grace period end when entering grace period
        if new_status == AmaSessionStatus.GRACE_PERIOD:
            session.grace_period_ends_at = datetime.now(timezone.utc) + timedelta(
                hours=session.grace_period_hours
            )

        # Expire guest token when archiving
        if new_status == AmaSessionStatus.ARCHIVED and session.guest_author_token:
            session.guest_author_token_expires_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(session)

        logger.info(
            "AMA session %d status changed to %s by %s",
            session_id, new_status.value, staff_user.email,
        )
        return session

    @staticmethod
    async def auto_archive_expired(db: AsyncSession) -> int:
        """Archive sessions whose grace period has expired. Returns count archived."""
        now = datetime.now(timezone.utc)
        result = await db.execute(
            select(AmaSession).where(
                AmaSession.status == AmaSessionStatus.GRACE_PERIOD,
                AmaSession.grace_period_ends_at <= now,
            )
        )
        expired = list(result.scalars().all())
        for session in expired:
            session.status = AmaSessionStatus.ARCHIVED
            if session.guest_author_token:
                session.guest_author_token_expires_at = now

        if expired:
            await db.commit()
            logger.info("Auto-archived %d expired AMA sessions", len(expired))

        return len(expired)

    # ------------------------------------------------------------------
    # Questions
    # ------------------------------------------------------------------

    @staticmethod
    async def submit_question(
        db: AsyncSession,
        session_id: int,
        user: User,
        question_text: str,
    ) -> AmaQuestion:
        """Patron submits a question. Goes to PENDING for staff moderation."""
        session = await db.get(AmaSession, session_id)
        if not session:
            raise ValueError(f"AMA session {session_id} not found")

        if session.status == AmaSessionStatus.ARCHIVED:
            raise ValueError("Cannot submit questions to an archived AMA")

        question = AmaQuestion(
            ama_session_id=session_id,
            asked_by_id=user.id,
            question_text=question_text,
            moderation_status=QuestionModerationStatus.PENDING,
        )
        db.add(question)

        # Update denormalized count
        session.total_questions = (session.total_questions or 0) + 1

        await db.commit()
        await db.refresh(question)
        logger.info("Question %d submitted to AMA %d by user %d", question.id, session_id, user.id)
        return question

    @staticmethod
    async def get_approved_questions(
        db: AsyncSession,
        session_id: int,
        current_user_id: Optional[int] = None,
    ) -> list[dict]:
        """Get approved questions for public display, with upvote status."""
        result = await db.execute(
            select(AmaQuestion)
            .options(selectinload(AmaQuestion.asked_by))
            .where(
                AmaQuestion.ama_session_id == session_id,
                AmaQuestion.moderation_status == QuestionModerationStatus.APPROVED,
            )
            .order_by(
                AmaQuestion.is_featured.desc(),
                AmaQuestion.display_order.asc().nullslast(),
                AmaQuestion.upvote_count.desc(),
                AmaQuestion.created_at.asc(),
            )
        )
        questions = list(result.scalars().all())

        # Check which questions current user has upvoted
        user_upvoted_ids: set[int] = set()
        if current_user_id:
            upvote_result = await db.execute(
                select(AmaQuestionUpvote.question_id).where(
                    AmaQuestionUpvote.user_id == current_user_id,
                    AmaQuestionUpvote.question_id.in_([q.id for q in questions]),
                )
            )
            user_upvoted_ids = set(upvote_result.scalars().all())

        return [
            {
                "question": q,
                "user_has_upvoted": q.id in user_upvoted_ids,
            }
            for q in questions
        ]

    @staticmethod
    async def get_pending_questions(
        db: AsyncSession,
        session_id: int,
    ) -> list[AmaQuestion]:
        """Staff gets pending questions for moderation."""
        result = await db.execute(
            select(AmaQuestion)
            .options(selectinload(AmaQuestion.asked_by))
            .where(
                AmaQuestion.ama_session_id == session_id,
                AmaQuestion.moderation_status == QuestionModerationStatus.PENDING,
            )
            .order_by(AmaQuestion.created_at.asc())
        )
        return list(result.scalars().all())

    # ------------------------------------------------------------------
    # Moderation (Staff only)
    # ------------------------------------------------------------------

    @staticmethod
    async def moderate_question(
        db: AsyncSession,
        question_id: int,
        staff_user: User,
        action: QuestionModerationStatus,
        reason: Optional[str] = None,
    ) -> AmaQuestion:
        """Staff approves or rejects a question."""
        question = await db.get(AmaQuestion, question_id)
        if not question:
            raise ValueError(f"Question {question_id} not found")

        question.moderation_status = action
        question.moderated_by_id = staff_user.id
        question.moderated_at = datetime.now(timezone.utc)
        question.moderation_reason = reason

        await db.commit()
        await db.refresh(question)

        logger.info(
            "Question %d %s by %s",
            question_id, action.value, staff_user.email,
        )
        return question

    # ------------------------------------------------------------------
    # Answers (Author only)
    # ------------------------------------------------------------------

    @staticmethod
    async def answer_question(
        db: AsyncSession,
        question_id: int,
        answer_text: str,
        author_user_id: Optional[int] = None,
        guest_token: Optional[str] = None,
    ) -> AmaQuestion:
        """Author answers an approved question."""
        question = await db.execute(
            select(AmaQuestion)
            .options(selectinload(AmaQuestion.ama_session))
            .where(AmaQuestion.id == question_id)
        )
        question = question.scalar_one_or_none()
        if not question:
            raise ValueError(f"Question {question_id} not found")

        session = question.ama_session
        if session.status == AmaSessionStatus.ARCHIVED:
            raise ValueError("Cannot answer questions in an archived AMA")

        # Verify authorization
        if guest_token:
            if (
                session.guest_author_token != guest_token
                or (session.guest_author_token_expires_at and session.guest_author_token_expires_at <= datetime.now(timezone.utc))
            ):
                raise PermissionError("Invalid or expired guest author token")
        elif author_user_id:
            # Must be the linked indie author
            if not session.indie_author_id:
                raise PermissionError("This AMA has no linked indie author")
            # Load the indie author to check user_id
            from ..models.indie_author import IndieAuthor
            indie_author = await db.get(IndieAuthor, session.indie_author_id)
            if not indie_author or indie_author.user_id != author_user_id:
                raise PermissionError("You are not the author for this AMA")
        else:
            raise PermissionError("No authorization provided")

        was_unanswered = question.answer_text is None
        question.answer_text = answer_text
        question.answered_at = datetime.now(timezone.utc)

        # Update denormalized count only for new answers
        if was_unanswered:
            session.total_answered = (session.total_answered or 0) + 1

        await db.commit()
        await db.refresh(question)

        logger.info("Question %d answered in AMA %d", question_id, session.id)
        return question

    # ------------------------------------------------------------------
    # Upvotes
    # ------------------------------------------------------------------

    @staticmethod
    async def toggle_upvote(
        db: AsyncSession,
        question_id: int,
        user: User,
    ) -> tuple[bool, int]:
        """Toggle upvote on a question. Returns (is_upvoted, new_count)."""
        # Check if already upvoted
        existing = await db.execute(
            select(AmaQuestionUpvote).where(
                AmaQuestionUpvote.question_id == question_id,
                AmaQuestionUpvote.user_id == user.id,
            )
        )
        existing_upvote = existing.scalar_one_or_none()

        question = await db.get(AmaQuestion, question_id)
        if not question:
            raise ValueError(f"Question {question_id} not found")

        if existing_upvote:
            await db.delete(existing_upvote)
            question.upvote_count = max(0, (question.upvote_count or 0) - 1)
            is_upvoted = False
        else:
            upvote = AmaQuestionUpvote(
                question_id=question_id,
                user_id=user.id,
            )
            db.add(upvote)
            question.upvote_count = (question.upvote_count or 0) + 1
            is_upvoted = True

        await db.commit()
        return is_upvoted, question.upvote_count

    # ------------------------------------------------------------------
    # Feature / Reorder (Staff only)
    # ------------------------------------------------------------------

    @staticmethod
    async def feature_question(
        db: AsyncSession,
        question_id: int,
    ) -> AmaQuestion:
        """Toggle featured status on a question."""
        question = await db.get(AmaQuestion, question_id)
        if not question:
            raise ValueError(f"Question {question_id} not found")

        question.is_featured = not question.is_featured
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def reorder_question(
        db: AsyncSession,
        question_id: int,
        display_order: int,
    ) -> AmaQuestion:
        """Set display order for a question."""
        question = await db.get(AmaQuestion, question_id)
        if not question:
            raise ValueError(f"Question {question_id} not found")

        question.display_order = display_order
        await db.commit()
        await db.refresh(question)
        return question

    # ------------------------------------------------------------------
    # Guest Token Management
    # ------------------------------------------------------------------

    @staticmethod
    async def regenerate_guest_token(
        db: AsyncSession,
        session_id: int,
    ) -> str:
        """Staff regenerates the guest author token."""
        session = await db.get(AmaSession, session_id)
        if not session:
            raise ValueError(f"AMA session {session_id} not found")

        session.guest_author_token = secrets.token_urlsafe(32)
        session.guest_author_token_expires_at = None  # Reset expiry
        await db.commit()
        return session.guest_author_token

    @staticmethod
    async def validate_guest_token(
        db: AsyncSession,
        token: str,
    ) -> Optional[AmaSession]:
        """Validate a guest author token and return the session."""
        result = await db.execute(
            select(AmaSession).where(AmaSession.guest_author_token == token)
        )
        session = result.scalar_one_or_none()
        if not session:
            return None

        if session.guest_author_token_expires_at and session.guest_author_token_expires_at <= datetime.now(timezone.utc):
            return None

        return session
