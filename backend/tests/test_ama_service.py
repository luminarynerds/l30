"""Tests for AmaService."""

import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.models.ama_session import (
    AmaSession, AmaQuestion, AmaQuestionUpvote,
    AmaSessionStatus, QuestionModerationStatus,
)
from app.models.event import Event
from app.models.user import User
from app.services.ama_service import AmaService


# --- Fixtures ---

def make_user(id=1, email="patron@example.com", role="PATRON"):
    user = MagicMock(spec=User)
    user.id = id
    user.email = email
    user.role = MagicMock()
    user.role.value = role
    user.role.name = role
    user.display_name = "Test User"
    user.first_name = "Test"
    return user


def make_staff_user(id=2, email="staff@example.com"):
    return make_user(id=id, email=email, role="STAFF")


def make_event(id=1, title="Author AMA: Book Launch"):
    event = MagicMock(spec=Event)
    event.id = id
    event.title = title
    event.event_type = "standard"
    event.start_time = datetime.now(timezone.utc)
    event.end_time = datetime.now(timezone.utc) + timedelta(hours=2)
    event.image_url = None
    return event


def make_session(id=1, event_id=1, status=AmaSessionStatus.UPCOMING, indie_author_id=None,
                 guest_author_name=None, guest_author_token=None):
    session = MagicMock(spec=AmaSession)
    session.id = id
    session.event_id = event_id
    session.status = status
    session.indie_author_id = indie_author_id
    session.guest_author_name = guest_author_name
    session.guest_author_bio = None
    session.guest_author_photo_url = None
    session.guest_author_token = guest_author_token
    session.guest_author_token_expires_at = None
    session.grace_period_hours = 48
    session.grace_period_ends_at = None
    session.created_by_id = 2
    session.total_questions = 0
    session.total_answered = 0
    session.created_at = datetime.now(timezone.utc)
    session.updated_at = datetime.now(timezone.utc)
    return session


def make_question(id=1, session_id=1, asked_by_id=1,
                  moderation_status=QuestionModerationStatus.PENDING,
                  answer_text=None):
    q = MagicMock(spec=AmaQuestion)
    q.id = id
    q.ama_session_id = session_id
    q.asked_by_id = asked_by_id
    q.question_text = "What inspired you to write this book?"
    q.moderation_status = moderation_status
    q.moderated_by_id = None
    q.moderated_at = None
    q.moderation_reason = None
    q.answer_text = answer_text
    q.answered_at = None
    q.upvote_count = 0
    q.display_order = None
    q.is_featured = False
    q.created_at = datetime.now(timezone.utc)
    q.updated_at = datetime.now(timezone.utc)
    q.ama_session = make_session(id=session_id)
    q.asked_by = make_user(id=asked_by_id)
    return q


# --- Tests ---

class TestCreateAma:
    @pytest.mark.asyncio
    async def test_create_ama_with_indie_author(self):
        db = AsyncMock()
        db.get = AsyncMock(return_value=make_event())
        db.add = MagicMock()
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        staff = make_staff_user()
        result = await AmaService.create_ama(
            db, event_id=1, created_by=staff, indie_author_id=5
        )

        db.add.assert_called_once()
        db.commit.assert_called_once()
        added = db.add.call_args[0][0]
        assert added.indie_author_id == 5
        assert added.status == AmaSessionStatus.UPCOMING

    @pytest.mark.asyncio
    async def test_create_ama_with_guest_author(self):
        db = AsyncMock()
        db.get = AsyncMock(return_value=make_event())
        db.add = MagicMock()
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        staff = make_staff_user()
        result = await AmaService.create_ama(
            db, event_id=1, created_by=staff,
            guest_author_name="Famous Author",
            guest_author_bio="Bestselling novelist",
        )

        added = db.add.call_args[0][0]
        assert added.guest_author_name == "Famous Author"
        assert added.guest_author_token is not None  # Token generated

    @pytest.mark.asyncio
    async def test_create_ama_event_not_found(self):
        db = AsyncMock()
        db.get = AsyncMock(return_value=None)

        with pytest.raises(ValueError, match="Event .* not found"):
            await AmaService.create_ama(db, event_id=999, created_by=make_staff_user())


class TestStatusTransitions:
    @pytest.mark.asyncio
    async def test_upcoming_to_live(self):
        session = make_session(status=AmaSessionStatus.UPCOMING)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.update_status(
            db, session_id=1, new_status=AmaSessionStatus.LIVE, staff_user=make_staff_user()
        )

        assert session.status == AmaSessionStatus.LIVE

    @pytest.mark.asyncio
    async def test_live_to_grace_period(self):
        session = make_session(status=AmaSessionStatus.LIVE)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.update_status(
            db, session_id=1, new_status=AmaSessionStatus.GRACE_PERIOD, staff_user=make_staff_user()
        )

        assert session.status == AmaSessionStatus.GRACE_PERIOD
        assert session.grace_period_ends_at is not None

    @pytest.mark.asyncio
    async def test_invalid_transition_rejected(self):
        session = make_session(status=AmaSessionStatus.ARCHIVED)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)

        with pytest.raises(ValueError, match="Cannot transition"):
            await AmaService.update_status(
                db, session_id=1, new_status=AmaSessionStatus.LIVE, staff_user=make_staff_user()
            )

    @pytest.mark.asyncio
    async def test_skip_to_archived(self):
        session = make_session(status=AmaSessionStatus.UPCOMING)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.update_status(
            db, session_id=1, new_status=AmaSessionStatus.ARCHIVED, staff_user=make_staff_user()
        )

        assert session.status == AmaSessionStatus.ARCHIVED


class TestQuestions:
    @pytest.mark.asyncio
    async def test_submit_question(self):
        session = make_session(status=AmaSessionStatus.LIVE)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)
        db.add = MagicMock()
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        patron = make_user()
        result = await AmaService.submit_question(
            db, session_id=1, user=patron, question_text="What inspired you?"
        )

        db.add.assert_called_once()
        added = db.add.call_args[0][0]
        assert added.question_text == "What inspired you?"
        assert added.moderation_status == QuestionModerationStatus.PENDING

    @pytest.mark.asyncio
    async def test_submit_question_to_archived_rejected(self):
        session = make_session(status=AmaSessionStatus.ARCHIVED)
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)

        with pytest.raises(ValueError, match="Cannot submit questions to an archived AMA"):
            await AmaService.submit_question(
                db, session_id=1, user=make_user(), question_text="Too late?"
            )

    @pytest.mark.asyncio
    async def test_submit_question_increments_count(self):
        session = make_session(status=AmaSessionStatus.UPCOMING)
        session.total_questions = 3
        db = AsyncMock()
        db.get = AsyncMock(return_value=session)
        db.add = MagicMock()
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        await AmaService.submit_question(
            db, session_id=1, user=make_user(), question_text="Another question"
        )

        assert session.total_questions == 4


class TestModeration:
    @pytest.mark.asyncio
    async def test_approve_question(self):
        question = make_question()
        db = AsyncMock()
        db.get = AsyncMock(return_value=question)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        staff = make_staff_user()
        result = await AmaService.moderate_question(
            db, question_id=1, staff_user=staff,
            action=QuestionModerationStatus.APPROVED
        )

        assert question.moderation_status == QuestionModerationStatus.APPROVED
        assert question.moderated_by_id == staff.id

    @pytest.mark.asyncio
    async def test_reject_question_with_reason(self):
        question = make_question()
        db = AsyncMock()
        db.get = AsyncMock(return_value=question)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.moderate_question(
            db, question_id=1, staff_user=make_staff_user(),
            action=QuestionModerationStatus.REJECTED,
            reason="Inappropriate content"
        )

        assert question.moderation_status == QuestionModerationStatus.REJECTED
        assert question.moderation_reason == "Inappropriate content"


class TestUpvotes:
    @pytest.mark.asyncio
    async def test_toggle_upvote_add(self):
        question = make_question()
        question.upvote_count = 0
        db = AsyncMock()

        # No existing upvote
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        db.execute = AsyncMock(return_value=mock_result)
        db.get = AsyncMock(return_value=question)
        db.add = MagicMock()
        db.commit = AsyncMock()

        patron = make_user()
        is_upvoted, count = await AmaService.toggle_upvote(db, question_id=1, user=patron)

        assert is_upvoted is True
        assert count == 1
        db.add.assert_called_once()

    @pytest.mark.asyncio
    async def test_toggle_upvote_remove(self):
        question = make_question()
        question.upvote_count = 1
        existing_upvote = MagicMock(spec=AmaQuestionUpvote)

        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = existing_upvote
        db.execute = AsyncMock(return_value=mock_result)
        db.get = AsyncMock(return_value=question)
        db.delete = AsyncMock()
        db.commit = AsyncMock()

        patron = make_user()
        is_upvoted, count = await AmaService.toggle_upvote(db, question_id=1, user=patron)

        assert is_upvoted is False
        assert count == 0
        db.delete.assert_called_once_with(existing_upvote)


class TestFeatureToggle:
    @pytest.mark.asyncio
    async def test_feature_question_toggle(self):
        question = make_question()
        question.is_featured = False
        db = AsyncMock()
        db.get = AsyncMock(return_value=question)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.feature_question(db, question_id=1)
        assert question.is_featured is True

    @pytest.mark.asyncio
    async def test_reorder_question(self):
        question = make_question()
        db = AsyncMock()
        db.get = AsyncMock(return_value=question)
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        result = await AmaService.reorder_question(db, question_id=1, display_order=5)
        assert question.display_order == 5
