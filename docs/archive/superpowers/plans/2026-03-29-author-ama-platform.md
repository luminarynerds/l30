# Author AMA Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Author AMA as a MetisLib module with L30 as the first integration, enabling live Q&A sessions between patrons and authors across member libraries.

**Architecture:** Full-service MetisLib module owning all AMA domain logic (models, moderation, trust-tiering, lifecycle, SSE). L30 proxies through its existing MetisLibClient pattern and builds native frontend pages. Patron identity via HMAC `X-Patron-Ref`, staff audit via `X-Staff-Name` header strings.

**Tech Stack:** Python/FastAPI/SQLAlchemy/asyncpg (MetisLib + L30 backends), React/TypeScript/Vite/Tailwind (L30 frontend), PostgreSQL 16, SSE for real-time, Nginx for SSE passthrough.

**Design Spec:** `docs/superpowers/specs/2026-03-29-author-ama-platform-design.md`

---

## Phase 1: MetisLib AMA Module

### Task 1: AMA Models & Migration

**Files:**
- Create: `/opt/metislib/backend/app/models/ama.py`
- Modify: `/opt/metislib/backend/app/models/__init__.py`
- Create: `/opt/metislib/backend/alembic/versions/20260329_add_ama_tables.py`

- [ ] **Step 1: Create the AMA model file**

Create `/opt/metislib/backend/app/models/ama.py`:

```python
"""Author AMA (Ask Me Anything) session models."""
import enum
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, Enum as SAEnum, UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.base import Base, TimestampMixin


class AmaSessionStatus(str, enum.Enum):
    UPCOMING = "upcoming"
    LIVE = "live"
    GRACE_PERIOD = "grace_period"
    ARCHIVED = "archived"


class QuestionModerationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class AmaSession(Base, TimestampMixin):
    __tablename__ = "ama_sessions"

    id = Column(Integer, primary_key=True, index=True)
    library_id = Column(
        Integer, ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status = Column(
        SAEnum(
            AmaSessionStatus,
            name="amasessionstatus",
            create_type=False,
            values_callable=lambda x: [e.value for e in x],
        ),
        nullable=False,
        default=AmaSessionStatus.UPCOMING,
        index=True,
    )

    # Author — either indie or guest, not both
    indie_author_id = Column(
        Integer, ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True
    )
    guest_author_name = Column(String(255), nullable=True)
    guest_author_bio = Column(Text, nullable=True)
    guest_author_photo_url = Column(String(500), nullable=True)
    guest_author_token = Column(String(255), nullable=True, unique=True)
    guest_author_token_expires_at = Column(DateTime(timezone=True), nullable=True)

    # Event metadata (owned by MetisLib, not the library's event system)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    scheduled_start = Column(DateTime(timezone=True), nullable=False)
    scheduled_end = Column(DateTime(timezone=True), nullable=True)

    # Grace period
    grace_period_hours = Column(Integer, nullable=False, default=48)
    grace_period_ends_at = Column(DateTime(timezone=True), nullable=True)

    # Rate limiting
    max_questions_per_patron = Column(Integer, nullable=False, default=5)

    # Denormalized counts
    total_questions = Column(Integer, nullable=False, default=0)
    total_answered = Column(Integer, nullable=False, default=0)

    # Audit (name string — MetisLib convention, no User FK)
    created_by_name = Column(String(255), nullable=True)

    # Relationships
    library = relationship("Library", lazy="selectin")
    indie_author = relationship("IndieAuthor", lazy="selectin")
    questions = relationship(
        "AmaQuestion",
        back_populates="ama_session",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class AmaQuestion(Base, TimestampMixin):
    __tablename__ = "ama_questions"

    id = Column(Integer, primary_key=True, index=True)
    ama_session_id = Column(
        Integer, ForeignKey("ama_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    patron_ref_hash = Column(String(255), nullable=False, index=True)
    patron_display_name = Column(String(255), nullable=True)

    question_text = Column(Text, nullable=False)

    # Moderation
    moderation_status = Column(
        SAEnum(
            QuestionModerationStatus,
            name="questionmoderationstatus",
            create_type=False,
            values_callable=lambda x: [e.value for e in x],
        ),
        nullable=False,
        default=QuestionModerationStatus.PENDING,
        index=True,
    )
    moderated_by_name = Column(String(255), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_reason = Column(String(500), nullable=True)
    trust_auto_approved = Column(Boolean, nullable=False, default=False)

    # Answer
    answer_text = Column(Text, nullable=True)
    answered_at = Column(DateTime(timezone=True), nullable=True)

    # Engagement
    upvote_count = Column(Integer, nullable=False, default=0)
    display_order = Column(Integer, nullable=True)
    is_featured = Column(Boolean, nullable=False, default=False)

    # Relationships
    ama_session = relationship("AmaSession", back_populates="questions")
    upvotes = relationship(
        "AmaQuestionUpvote",
        back_populates="question",
        cascade="all, delete-orphan",
        lazy="select",
    )


class AmaQuestionUpvote(Base):
    __tablename__ = "ama_question_upvotes"
    __table_args__ = (
        UniqueConstraint("question_id", "patron_ref_hash", name="uq_ama_upvote_patron"),
    )

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(
        Integer, ForeignKey("ama_questions.id", ondelete="CASCADE"), nullable=False
    )
    patron_ref_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    question = relationship("AmaQuestion", back_populates="upvotes")
```

- [ ] **Step 2: Register models in `__init__.py`**

Add to `/opt/metislib/backend/app/models/__init__.py`:

```python
from app.models.ama import (
    AmaSession, AmaQuestion, AmaQuestionUpvote,
    AmaSessionStatus, QuestionModerationStatus,
)
```

And add to the `__all__` list:

```python
"AmaSession", "AmaQuestion", "AmaQuestionUpvote",
"AmaSessionStatus", "QuestionModerationStatus",
```

- [ ] **Step 3: Generate Alembic migration**

Run inside the MetisLib backend container:

```bash
cd /opt/metislib && docker compose exec backend alembic revision --autogenerate -m "add ama tables"
```

Review the generated migration file. It should create `ama_sessions`, `ama_questions`, `ama_question_upvotes` tables and the two enums.

- [ ] **Step 4: Run migration**

```bash
cd /opt/metislib && docker compose exec backend alembic upgrade head
```

Expected: Tables created successfully, no errors.

- [ ] **Step 5: Verify tables exist**

```bash
cd /opt/metislib && docker compose exec database psql -U metislib -d metislib -c "\dt ama_*"
```

Expected: Three tables listed — `ama_sessions`, `ama_questions`, `ama_question_upvotes`.

- [ ] **Step 6: Commit**

```bash
cd /opt/metislib && git add backend/app/models/ama.py backend/app/models/__init__.py backend/alembic/versions/
git commit -m "feat: add AMA session, question, upvote models and migration"
```

---

### Task 2: AMA Schemas (Pydantic)

**Files:**
- Create: `/opt/metislib/backend/app/schemas/ama.py`

- [ ] **Step 1: Create AMA request/response schemas**

Create `/opt/metislib/backend/app/schemas/ama.py`:

```python
"""Pydantic schemas for AMA endpoints."""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


# --- Requests ---

class AmaSessionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    scheduled_start: datetime
    scheduled_end: Optional[datetime] = None
    indie_author_id: Optional[int] = None
    guest_author_name: Optional[str] = Field(None, max_length=255)
    guest_author_bio: Optional[str] = None
    guest_author_photo_url: Optional[str] = Field(None, max_length=500)
    grace_period_hours: int = Field(48, ge=1, le=168)
    max_questions_per_patron: int = Field(5, ge=1, le=50)


class AmaSessionUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    scheduled_start: Optional[datetime] = None
    scheduled_end: Optional[datetime] = None
    grace_period_hours: Optional[int] = Field(None, ge=1, le=168)
    max_questions_per_patron: Optional[int] = Field(None, ge=1, le=50)


class AmaStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(upcoming|live|grace_period|archived)$")


class QuestionSubmit(BaseModel):
    question_text: str = Field(..., min_length=1, max_length=2000)
    display_name: Optional[str] = Field(None, max_length=255)


class QuestionModerate(BaseModel):
    action: str = Field(..., pattern="^(approve|reject)$")
    reason: Optional[str] = Field(None, max_length=500)


class QuestionAnswer(BaseModel):
    answer_text: str = Field(..., min_length=1, max_length=5000)


class QuestionReorder(BaseModel):
    display_order: int = Field(..., ge=0)


# --- Responses ---

class AuthorSummary(BaseModel):
    indie_author_id: Optional[int] = None
    pen_name: Optional[str] = None
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    guest_author_name: Optional[str] = None
    guest_author_bio: Optional[str] = None
    guest_author_photo_url: Optional[str] = None


class QuestionResponse(BaseModel):
    id: int
    question_text: str
    patron_display_name: Optional[str] = None
    moderation_status: str
    trust_auto_approved: bool = False
    answer_text: Optional[str] = None
    answered_at: Optional[datetime] = None
    upvote_count: int = 0
    is_featured: bool = False
    display_order: Optional[int] = None
    patron_has_upvoted: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class AmaSessionResponse(BaseModel):
    id: int
    library_id: int
    status: str
    title: str
    description: Optional[str] = None
    scheduled_start: datetime
    scheduled_end: Optional[datetime] = None
    grace_period_hours: int
    grace_period_ends_at: Optional[datetime] = None
    max_questions_per_patron: int
    total_questions: int
    total_answered: int
    author: AuthorSummary
    created_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AmaSessionListItem(BaseModel):
    id: int
    status: str
    title: str
    scheduled_start: datetime
    scheduled_end: Optional[datetime] = None
    total_questions: int
    total_answered: int
    author: AuthorSummary
    created_at: datetime


class AmaSessionListResponse(BaseModel):
    items: List[AmaSessionListItem]
    total: int
    page: int
    limit: int


class AmaDetailResponse(BaseModel):
    session: AmaSessionResponse
    questions: List[QuestionResponse]
```

- [ ] **Step 2: Commit**

```bash
cd /opt/metislib && git add backend/app/schemas/ama.py
git commit -m "feat: add AMA Pydantic request/response schemas"
```

---

### Task 3: AMA Service — Core Business Logic

**Files:**
- Create: `/opt/metislib/backend/app/services/ama_service.py`

- [ ] **Step 1: Write AMA service tests**

Create `/opt/metislib/backend/tests/test_ama_service.py`:

```python
"""Tests for AMA service business logic."""
import pytest
from datetime import datetime, timedelta, timezone
from app.models.ama import AmaSessionStatus, QuestionModerationStatus


def test_ama_session_status_values():
    """AmaSessionStatus enum has all lifecycle states."""
    assert AmaSessionStatus.UPCOMING.value == "upcoming"
    assert AmaSessionStatus.LIVE.value == "live"
    assert AmaSessionStatus.GRACE_PERIOD.value == "grace_period"
    assert AmaSessionStatus.ARCHIVED.value == "archived"


def test_question_moderation_status_values():
    """QuestionModerationStatus enum has all states."""
    assert QuestionModerationStatus.PENDING.value == "pending"
    assert QuestionModerationStatus.APPROVED.value == "approved"
    assert QuestionModerationStatus.REJECTED.value == "rejected"


def test_valid_status_transitions():
    """Only valid lifecycle transitions are allowed."""
    from app.services.ama_service import AmaService
    assert AmaService.VALID_TRANSITIONS == {
        AmaSessionStatus.UPCOMING: [AmaSessionStatus.LIVE],
        AmaSessionStatus.LIVE: [AmaSessionStatus.GRACE_PERIOD, AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.GRACE_PERIOD: [AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.ARCHIVED: [],
    }


def test_grace_period_calculation():
    """Grace period end is calculated from now + grace_period_hours."""
    from app.services.ama_service import AmaService
    now = datetime.now(timezone.utc)
    ends_at = AmaService.calculate_grace_period_end(48, now)
    assert ends_at == now + timedelta(hours=48)
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /opt/metislib && docker compose exec backend python -m pytest tests/test_ama_service.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.ama_service'`

- [ ] **Step 3: Implement AMA service**

Create `/opt/metislib/backend/app/services/ama_service.py`:

```python
"""Service for Author AMA (Ask Me Anything) sessions."""
import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple, List

from sqlalchemy import select, func, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.ama import (
    AmaSession, AmaQuestion, AmaQuestionUpvote,
    AmaSessionStatus, QuestionModerationStatus,
)
from app.models.library import Library
from app.models.author import IndieAuthor
from app.api.v1.deps import hash_patron_ref

logger = logging.getLogger(__name__)


class AmaService:
    """Manages AMA session lifecycle, questions, and moderation."""

    VALID_TRANSITIONS = {
        AmaSessionStatus.UPCOMING: [AmaSessionStatus.LIVE],
        AmaSessionStatus.LIVE: [AmaSessionStatus.GRACE_PERIOD, AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.GRACE_PERIOD: [AmaSessionStatus.ARCHIVED],
        AmaSessionStatus.ARCHIVED: [],
    }

    @staticmethod
    def calculate_grace_period_end(hours: int, from_time: Optional[datetime] = None) -> datetime:
        base = from_time or datetime.now(timezone.utc)
        return base + timedelta(hours=hours)

    # --- Session CRUD ---

    @staticmethod
    async def create_session(
        db: AsyncSession,
        library: Library,
        data: dict,
        staff_name: Optional[str] = None,
    ) -> AmaSession:
        """Create an AMA session for a library."""
        session = AmaSession(
            library_id=library.id,
            status=AmaSessionStatus.UPCOMING,
            title=data["title"],
            description=data.get("description"),
            scheduled_start=data["scheduled_start"],
            scheduled_end=data.get("scheduled_end"),
            indie_author_id=data.get("indie_author_id"),
            guest_author_name=data.get("guest_author_name"),
            guest_author_bio=data.get("guest_author_bio"),
            guest_author_photo_url=data.get("guest_author_photo_url"),
            grace_period_hours=data.get("grace_period_hours", 48),
            max_questions_per_patron=data.get("max_questions_per_patron", 5),
            created_by_name=staff_name,
        )

        # Generate guest token if guest author
        if not data.get("indie_author_id") and data.get("guest_author_name"):
            session.guest_author_token = secrets.token_urlsafe(32)
            session.guest_author_token_expires_at = (
                data["scheduled_start"] + timedelta(hours=data.get("grace_period_hours", 48) + 24)
            )

        db.add(session)
        await db.commit()
        await db.refresh(session)
        logger.info("AMA session %d created for library %d", session.id, library.id)
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int, library_id: int) -> Optional[AmaSession]:
        """Get a session by ID, scoped to a library."""
        result = await db.execute(
            select(AmaSession)
            .options(selectinload(AmaSession.indie_author))
            .where(AmaSession.id == session_id, AmaSession.library_id == library_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_sessions(
        db: AsyncSession,
        library_id: int,
        status: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> Tuple[List[AmaSession], int]:
        """List sessions for a library with optional status filter and pagination."""
        query = select(AmaSession).where(AmaSession.library_id == library_id)
        count_query = select(func.count(AmaSession.id)).where(AmaSession.library_id == library_id)

        if status:
            query = query.where(AmaSession.status == status)
            count_query = count_query.where(AmaSession.status == status)

        query = (
            query
            .options(selectinload(AmaSession.indie_author))
            .order_by(AmaSession.scheduled_start.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        )

        result = await db.execute(query)
        sessions = result.scalars().all()
        total_result = await db.execute(count_query)
        total = total_result.scalar()
        return sessions, total

    @staticmethod
    async def update_session(
        db: AsyncSession, session: AmaSession, data: dict
    ) -> AmaSession:
        """Update mutable session fields."""
        for field in ("title", "description", "scheduled_start", "scheduled_end",
                      "grace_period_hours", "max_questions_per_patron"):
            if field in data and data[field] is not None:
                setattr(session, field, data[field])
        await db.commit()
        await db.refresh(session)
        return session

    @staticmethod
    async def transition_status(
        db: AsyncSession, session: AmaSession, new_status: AmaSessionStatus
    ) -> AmaSession:
        """Transition session to a new lifecycle status."""
        allowed = AmaService.VALID_TRANSITIONS.get(session.status, [])
        if new_status not in allowed:
            raise ValueError(
                f"Cannot transition from {session.status.value} to {new_status.value}"
            )

        session.status = new_status

        if new_status == AmaSessionStatus.GRACE_PERIOD:
            session.grace_period_ends_at = AmaService.calculate_grace_period_end(
                session.grace_period_hours
            )

        await db.commit()
        await db.refresh(session)
        logger.info("AMA session %d transitioned to %s", session.id, new_status.value)
        return session

    @staticmethod
    async def delete_session(db: AsyncSession, session: AmaSession) -> None:
        """Delete an upcoming session. Raises ValueError if not upcoming."""
        if session.status != AmaSessionStatus.UPCOMING:
            raise ValueError("Can only delete sessions with status 'upcoming'")
        await db.delete(session)
        await db.commit()
        logger.info("AMA session %d deleted", session.id)

    # --- Questions ---

    @staticmethod
    async def submit_question(
        db: AsyncSession,
        session: AmaSession,
        patron_ref_hash: str,
        question_text: str,
        display_name: Optional[str] = None,
        trust_threshold: int = 5,
    ) -> AmaQuestion:
        """Patron submits a question. Auto-approves if patron meets trust threshold."""
        if session.status not in (AmaSessionStatus.LIVE, AmaSessionStatus.GRACE_PERIOD):
            raise ValueError("Questions can only be submitted to live or grace period sessions")

        if session.status == AmaSessionStatus.GRACE_PERIOD:
            raise ValueError("No new questions during grace period")

        # Rate limit: count patron's questions in this session
        count_result = await db.execute(
            select(func.count(AmaQuestion.id)).where(
                AmaQuestion.ama_session_id == session.id,
                AmaQuestion.patron_ref_hash == patron_ref_hash,
            )
        )
        patron_question_count = count_result.scalar()
        if patron_question_count >= session.max_questions_per_patron:
            raise ValueError(
                f"Maximum {session.max_questions_per_patron} questions per patron reached"
            )

        # Trust-tiered auto-approval: check patron activity across all sessions
        activity_result = await db.execute(
            select(func.count(AmaQuestion.id)).where(
                AmaQuestion.patron_ref_hash == patron_ref_hash,
                AmaQuestion.moderation_status == QuestionModerationStatus.APPROVED,
            )
        )
        patron_activity = activity_result.scalar()
        auto_approve = patron_activity >= trust_threshold

        question = AmaQuestion(
            ama_session_id=session.id,
            patron_ref_hash=patron_ref_hash,
            patron_display_name=display_name,
            question_text=question_text,
            moderation_status=(
                QuestionModerationStatus.APPROVED if auto_approve
                else QuestionModerationStatus.PENDING
            ),
            trust_auto_approved=auto_approve,
        )

        db.add(question)
        session.total_questions = (session.total_questions or 0) + 1
        await db.commit()
        await db.refresh(question)
        logger.info(
            "Question %d submitted to AMA %d (auto_approved=%s)",
            question.id, session.id, auto_approve,
        )
        return question

    @staticmethod
    async def moderate_question(
        db: AsyncSession,
        question: AmaQuestion,
        action: str,
        staff_name: str,
        reason: Optional[str] = None,
    ) -> AmaQuestion:
        """Staff approves or rejects a question."""
        if action == "approve":
            question.moderation_status = QuestionModerationStatus.APPROVED
        elif action == "reject":
            question.moderation_status = QuestionModerationStatus.REJECTED
        else:
            raise ValueError(f"Invalid moderation action: {action}")

        question.moderated_by_name = staff_name
        question.moderated_at = datetime.now(timezone.utc)
        question.moderation_reason = reason
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def answer_question(
        db: AsyncSession,
        question: AmaQuestion,
        answer_text: str,
    ) -> AmaQuestion:
        """Author answers a question."""
        session = question.ama_session
        if not session:
            result = await db.execute(
                select(AmaSession).where(AmaSession.id == question.ama_session_id)
            )
            session = result.scalar_one_or_none()

        if session and session.status == AmaSessionStatus.ARCHIVED:
            raise ValueError("Cannot answer questions in an archived session")

        was_unanswered = question.answer_text is None
        question.answer_text = answer_text
        question.answered_at = datetime.now(timezone.utc)

        if was_unanswered and session:
            session.total_answered = (session.total_answered or 0) + 1

        await db.commit()
        await db.refresh(question)
        logger.info("Question %d answered", question.id)
        return question

    @staticmethod
    async def toggle_upvote(
        db: AsyncSession, question: AmaQuestion, patron_ref_hash: str
    ) -> Tuple[bool, int]:
        """Toggle upvote on a question. Returns (is_upvoted, new_count)."""
        existing = await db.execute(
            select(AmaQuestionUpvote).where(
                AmaQuestionUpvote.question_id == question.id,
                AmaQuestionUpvote.patron_ref_hash == patron_ref_hash,
            )
        )
        upvote = existing.scalar_one_or_none()

        if upvote:
            await db.delete(upvote)
            question.upvote_count = max((question.upvote_count or 0) - 1, 0)
            is_upvoted = False
        else:
            new_upvote = AmaQuestionUpvote(
                question_id=question.id,
                patron_ref_hash=patron_ref_hash,
            )
            db.add(new_upvote)
            question.upvote_count = (question.upvote_count or 0) + 1
            is_upvoted = True

        await db.commit()
        await db.refresh(question)
        return is_upvoted, question.upvote_count

    @staticmethod
    async def feature_question(
        db: AsyncSession, question: AmaQuestion
    ) -> AmaQuestion:
        """Toggle featured status on a question."""
        question.is_featured = not question.is_featured
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def reorder_question(
        db: AsyncSession, question: AmaQuestion, display_order: int
    ) -> AmaQuestion:
        """Set display order for a question."""
        question.display_order = display_order
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def get_questions(
        db: AsyncSession,
        session_id: int,
        status_filter: Optional[str] = None,
        patron_ref_hash: Optional[str] = None,
    ) -> List[AmaQuestion]:
        """Get questions for a session, optionally filtered."""
        query = select(AmaQuestion).where(AmaQuestion.ama_session_id == session_id)

        if status_filter:
            query = query.where(AmaQuestion.moderation_status == status_filter)

        query = query.order_by(
            AmaQuestion.is_featured.desc(),
            AmaQuestion.upvote_count.desc(),
            AmaQuestion.created_at.asc(),
        )

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_patron_questions(
        db: AsyncSession, session_id: int, patron_ref_hash: str
    ) -> List[AmaQuestion]:
        """Get a patron's own questions in a session (all statuses)."""
        result = await db.execute(
            select(AmaQuestion)
            .where(
                AmaQuestion.ama_session_id == session_id,
                AmaQuestion.patron_ref_hash == patron_ref_hash,
            )
            .order_by(AmaQuestion.created_at.asc())
        )
        return result.scalars().all()

    @staticmethod
    async def get_question(db: AsyncSession, question_id: int) -> Optional[AmaQuestion]:
        """Get a single question by ID."""
        result = await db.execute(
            select(AmaQuestion)
            .options(selectinload(AmaQuestion.ama_session))
            .where(AmaQuestion.id == question_id)
        )
        return result.scalar_one_or_none()

    # --- Auth helpers ---

    @staticmethod
    async def validate_author_for_session(
        db: AsyncSession, session: AmaSession, author_id: Optional[int] = None,
        guest_token: Optional[str] = None,
    ) -> bool:
        """Check if the caller is the author for this session."""
        if guest_token:
            return (
                session.guest_author_token == guest_token
                and (
                    session.guest_author_token_expires_at is None
                    or session.guest_author_token_expires_at > datetime.now(timezone.utc)
                )
            )
        if author_id:
            return session.indie_author_id == author_id
        return False

    # --- Lifecycle automation ---

    @staticmethod
    async def archive_expired_sessions(db: AsyncSession) -> int:
        """Archive sessions whose grace period has ended. Returns count archived."""
        now = datetime.now(timezone.utc)
        result = await db.execute(
            select(AmaSession).where(
                AmaSession.status == AmaSessionStatus.GRACE_PERIOD,
                AmaSession.grace_period_ends_at <= now,
            )
        )
        sessions = result.scalars().all()
        count = 0
        for session in sessions:
            session.status = AmaSessionStatus.ARCHIVED
            count += 1
        if count:
            await db.commit()
            logger.info("Auto-archived %d expired AMA sessions", count)
        return count
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /opt/metislib && docker compose exec backend python -m pytest tests/test_ama_service.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /opt/metislib && git add backend/app/services/ama_service.py backend/tests/test_ama_service.py
git commit -m "feat: add AMA service with lifecycle, moderation, trust-tiering"
```

---

### Task 4: AMA API Router — Public & Patron Endpoints

**Files:**
- Create: `/opt/metislib/backend/app/api/v1/amas.py`
- Modify: `/opt/metislib/backend/app/api/v1/__init__.py`

- [ ] **Step 1: Create AMA router with public and patron endpoints**

Create `/opt/metislib/backend/app/api/v1/amas.py`:

```python
"""AMA (Ask Me Anything) API endpoints."""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Header, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.api.v1.deps import get_library, get_patron_ref, hash_patron_ref
from app.models.library import Library
from app.models.ama import AmaSession, AmaQuestion, AmaSessionStatus, QuestionModerationStatus
from app.services.ama_service import AmaService
from app.schemas.ama import (
    AmaSessionCreate, AmaSessionUpdate, AmaStatusUpdate,
    AmaSessionResponse, AmaSessionListResponse, AmaSessionListItem,
    AmaDetailResponse, QuestionResponse, AuthorSummary,
    QuestionSubmit, QuestionModerate, QuestionAnswer, QuestionReorder,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ama", tags=["ama"])


def _build_author_summary(session: AmaSession) -> AuthorSummary:
    """Build author info from session (indie or guest)."""
    if session.indie_author:
        return AuthorSummary(
            indie_author_id=session.indie_author.id,
            pen_name=session.indie_author.pen_name,
            bio=session.indie_author.bio,
            profile_image_url=session.indie_author.profile_image_url,
        )
    return AuthorSummary(
        guest_author_name=session.guest_author_name,
        guest_author_bio=session.guest_author_bio,
        guest_author_photo_url=session.guest_author_photo_url,
    )


def _build_session_response(session: AmaSession) -> AmaSessionResponse:
    return AmaSessionResponse(
        id=session.id,
        library_id=session.library_id,
        status=session.status.value if isinstance(session.status, AmaSessionStatus) else session.status,
        title=session.title,
        description=session.description,
        scheduled_start=session.scheduled_start,
        scheduled_end=session.scheduled_end,
        grace_period_hours=session.grace_period_hours,
        grace_period_ends_at=session.grace_period_ends_at,
        max_questions_per_patron=session.max_questions_per_patron,
        total_questions=session.total_questions,
        total_answered=session.total_answered,
        author=_build_author_summary(session),
        created_by_name=session.created_by_name,
        created_at=session.created_at,
        updated_at=session.updated_at,
    )


def _build_question_response(
    question: AmaQuestion, patron_ref_hash: Optional[str] = None
) -> QuestionResponse:
    patron_has_upvoted = False
    if patron_ref_hash and question.upvotes:
        patron_has_upvoted = any(
            u.patron_ref_hash == patron_ref_hash for u in question.upvotes
        )
    return QuestionResponse(
        id=question.id,
        question_text=question.question_text,
        patron_display_name=question.patron_display_name,
        moderation_status=question.moderation_status.value if isinstance(question.moderation_status, QuestionModerationStatus) else question.moderation_status,
        trust_auto_approved=question.trust_auto_approved,
        answer_text=question.answer_text,
        answered_at=question.answered_at,
        upvote_count=question.upvote_count,
        is_featured=question.is_featured,
        display_order=question.display_order,
        patron_has_upvoted=patron_has_upvoted,
        created_at=question.created_at,
    )


# --- Public endpoints (library API key only) ---

@router.get("/sessions")
async def list_sessions(
    status: Optional[str] = Query(None, pattern="^(upcoming|live|grace_period|archived)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """List AMA sessions for this library."""
    sessions, total = await AmaService.list_sessions(
        db, library_id=library.id, status=status, page=page, limit=limit
    )
    return {
        "items": [
            AmaSessionListItem(
                id=s.id,
                status=s.status.value if isinstance(s.status, AmaSessionStatus) else s.status,
                title=s.title,
                scheduled_start=s.scheduled_start,
                scheduled_end=s.scheduled_end,
                total_questions=s.total_questions,
                total_answered=s.total_answered,
                author=_build_author_summary(s),
                created_at=s.created_at,
            ).model_dump()
            for s in sessions
        ],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.get("/sessions/{session_id}")
async def get_session_detail(
    session_id: int,
    library: Library = Depends(get_library),
    patron_ref: Optional[str] = Depends(get_patron_ref),
    db: AsyncSession = Depends(get_db),
):
    """Get AMA session detail with approved questions."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    questions = await AmaService.get_questions(
        db, session_id, status_filter="approved"
    )
    p_hash = hash_patron_ref(patron_ref) if patron_ref else None
    return AmaDetailResponse(
        session=_build_session_response(session),
        questions=[_build_question_response(q, p_hash) for q in questions],
    ).model_dump()


# --- Patron endpoints (+ X-Patron-Ref) ---

@router.post("/sessions/{session_id}/questions")
async def submit_question(
    session_id: int,
    data: QuestionSubmit,
    library: Library = Depends(get_library),
    patron_ref: str = Depends(get_patron_ref),
    db: AsyncSession = Depends(get_db),
):
    """Patron submits a question to an AMA session."""
    if not patron_ref:
        raise HTTPException(status_code=400, detail="X-Patron-Ref header required")

    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    p_hash = hash_patron_ref(patron_ref)

    # Get trust threshold from platform settings (default 5)
    from app.models.platform_settings import PlatformSettings
    from sqlalchemy import select as sa_select
    threshold_result = await db.execute(
        sa_select(PlatformSettings.value).where(
            PlatformSettings.key == "ama_trust_threshold",
            PlatformSettings.library_id == library.id,
        )
    )
    threshold_row = threshold_result.scalar_one_or_none()
    trust_threshold = int(threshold_row) if threshold_row else 5

    try:
        question = await AmaService.submit_question(
            db, session, p_hash,
            question_text=data.question_text,
            display_name=data.display_name,
            trust_threshold=trust_threshold,
        )
        return _build_question_response(question, p_hash)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/questions/{question_id}/upvote")
async def toggle_upvote(
    question_id: int,
    library: Library = Depends(get_library),
    patron_ref: str = Depends(get_patron_ref),
    db: AsyncSession = Depends(get_db),
):
    """Toggle upvote on a question."""
    if not patron_ref:
        raise HTTPException(status_code=400, detail="X-Patron-Ref header required")

    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    p_hash = hash_patron_ref(patron_ref)
    is_upvoted, new_count = await AmaService.toggle_upvote(db, question, p_hash)
    return {"is_upvoted": is_upvoted, "upvote_count": new_count}


@router.get("/sessions/{session_id}/my-questions")
async def get_my_questions(
    session_id: int,
    library: Library = Depends(get_library),
    patron_ref: str = Depends(get_patron_ref),
    db: AsyncSession = Depends(get_db),
):
    """Get patron's own questions in a session (all statuses)."""
    if not patron_ref:
        raise HTTPException(status_code=400, detail="X-Patron-Ref header required")

    p_hash = hash_patron_ref(patron_ref)
    questions = await AmaService.get_patron_questions(db, session_id, p_hash)
    return {"items": [_build_question_response(q, p_hash) for q in questions]}
```

- [ ] **Step 2: Register router in `__init__.py`**

Add to `/opt/metislib/backend/app/api/v1/__init__.py`:

```python
from app.api.v1 import amas
```

And add the include:

```python
api_router.include_router(amas.router)
```

- [ ] **Step 3: Verify server starts**

```bash
cd /opt/metislib && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No import errors, server starts successfully.

- [ ] **Step 4: Commit**

```bash
cd /opt/metislib && git add backend/app/api/v1/amas.py backend/app/api/v1/__init__.py
git commit -m "feat: add AMA public and patron API endpoints"
```

---

### Task 5: AMA API Router — Author & Staff Endpoints

**Files:**
- Modify: `/opt/metislib/backend/app/api/v1/amas.py`

- [ ] **Step 1: Add author endpoints to the AMA router**

Append to `/opt/metislib/backend/app/api/v1/amas.py`:

```python
# --- Author endpoints (Author JWT or Guest Token) ---

@router.get("/author/sessions")
async def list_author_sessions(
    authorization: str = Header(...),
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """List AMA sessions for the authenticated author."""
    author_id, guest_token = await _resolve_author_auth(authorization, db)

    query = select(AmaSession).where(AmaSession.library_id == library.id)
    if author_id:
        query = query.where(AmaSession.indie_author_id == author_id)
    elif guest_token:
        query = query.where(AmaSession.guest_author_token == guest_token)
    else:
        raise HTTPException(status_code=401, detail="Invalid author credentials")

    query = query.options(selectinload(AmaSession.indie_author)).order_by(
        AmaSession.scheduled_start.desc()
    )
    result = await db.execute(query)
    sessions = result.scalars().all()
    return {"items": [_build_session_response(s).model_dump() for s in sessions]}


@router.get("/author/sessions/{session_id}")
async def get_author_session_detail(
    session_id: int,
    authorization: str = Header(...),
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Get session detail with ALL questions (including pending) for the author."""
    author_id, guest_token = await _resolve_author_auth(authorization, db)

    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    if not await AmaService.validate_author_for_session(db, session, author_id, guest_token):
        raise HTTPException(status_code=403, detail="Not the author for this session")

    questions = await AmaService.get_questions(db, session_id)
    return AmaDetailResponse(
        session=_build_session_response(session),
        questions=[_build_question_response(q) for q in questions],
    ).model_dump()


@router.post("/questions/{question_id}/answer")
async def answer_question(
    question_id: int,
    data: QuestionAnswer,
    authorization: str = Header(...),
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Author answers a question."""
    author_id, guest_token = await _resolve_author_auth(authorization, db)

    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    session = await AmaService.get_session(db, question.ama_session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not await AmaService.validate_author_for_session(db, session, author_id, guest_token):
        raise HTTPException(status_code=403, detail="Not the author for this session")

    try:
        question = await AmaService.answer_question(db, question, data.answer_text)
        return _build_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/questions/{question_id}/answer")
async def edit_answer(
    question_id: int,
    data: QuestionAnswer,
    authorization: str = Header(...),
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Author edits an existing answer."""
    author_id, guest_token = await _resolve_author_auth(authorization, db)

    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    if not question.answer_text:
        raise HTTPException(status_code=400, detail="No existing answer to edit")

    session = await AmaService.get_session(db, question.ama_session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not await AmaService.validate_author_for_session(db, session, author_id, guest_token):
        raise HTTPException(status_code=403, detail="Not the author for this session")

    try:
        question = await AmaService.answer_question(db, question, data.answer_text)
        return _build_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


async def _resolve_author_auth(
    authorization: str, db: AsyncSession
) -> tuple[Optional[int], Optional[str]]:
    """Resolve author identity from Authorization header.
    Returns (indie_author_id, guest_token). One will be set, the other None.
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization")
    token = authorization[7:]

    # Try as author JWT first
    try:
        from app.api.v1.author_auth import decode_author_token
        payload = decode_author_token(token)
        return payload.get("sub"), None
    except Exception:
        pass

    # Try as guest token
    result = await db.execute(
        select(AmaSession).where(AmaSession.guest_author_token == token)
    )
    session = result.scalar_one_or_none()
    if session:
        from datetime import datetime, timezone
        if (
            session.guest_author_token_expires_at
            and session.guest_author_token_expires_at <= datetime.now(timezone.utc)
        ):
            raise HTTPException(status_code=401, detail="Guest token expired")
        return None, token

    raise HTTPException(status_code=401, detail="Invalid author credentials")


# --- Staff endpoints (+ X-Staff-Name) ---

def _get_staff_name(x_staff_name: str = Header(None)) -> Optional[str]:
    return x_staff_name


@router.post("/sessions", status_code=201)
async def create_session(
    data: AmaSessionCreate,
    library: Library = Depends(get_library),
    staff_name: Optional[str] = Depends(_get_staff_name),
    db: AsyncSession = Depends(get_db),
):
    """Staff creates an AMA session."""
    session = await AmaService.create_session(
        db, library, data.model_dump(), staff_name=staff_name
    )
    session = await AmaService.get_session(db, session.id, library.id)
    return _build_session_response(session).model_dump()


@router.put("/sessions/{session_id}")
async def update_session(
    session_id: int,
    data: AmaSessionUpdate,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff updates session details."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    update_data = data.model_dump(exclude_unset=True)
    session = await AmaService.update_session(db, session, update_data)
    return _build_session_response(session).model_dump()


@router.put("/sessions/{session_id}/status")
async def transition_session_status(
    session_id: int,
    data: AmaStatusUpdate,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff transitions session lifecycle status."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    new_status = AmaSessionStatus(data.status)
    try:
        session = await AmaService.transition_status(db, session, new_status)
        return _build_session_response(session).model_dump()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: int,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff deletes an upcoming session."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")
    try:
        await AmaService.delete_session(db, session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/sessions/{session_id}/moderate")
async def get_moderation_queue(
    session_id: int,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff gets pending questions for moderation."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    questions = await AmaService.get_questions(db, session_id, status_filter="pending")
    return {"items": [_build_question_response(q) for q in questions]}


@router.post("/questions/{question_id}/moderate")
async def moderate_question(
    question_id: int,
    data: QuestionModerate,
    library: Library = Depends(get_library),
    staff_name: Optional[str] = Depends(_get_staff_name),
    db: AsyncSession = Depends(get_db),
):
    """Staff approves or rejects a question."""
    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question = await AmaService.moderate_question(
        db, question, data.action, staff_name or "unknown", data.reason
    )
    return _build_question_response(question)


@router.post("/questions/{question_id}/feature")
async def toggle_feature(
    question_id: int,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff toggles featured/pinned status."""
    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question = await AmaService.feature_question(db, question)
    return {"is_featured": question.is_featured}


@router.put("/questions/{question_id}/order")
async def set_question_order(
    question_id: int,
    data: QuestionReorder,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """Staff sets display order for a question."""
    question = await AmaService.get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question = await AmaService.reorder_question(db, question, data.display_order)
    return _build_question_response(question)
```

- [ ] **Step 2: Verify server starts with all endpoints**

```bash
cd /opt/metislib && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No errors, all AMA endpoints registered.

- [ ] **Step 3: Commit**

```bash
cd /opt/metislib && git add backend/app/api/v1/amas.py
git commit -m "feat: add AMA author and staff API endpoints"
```

---

### Task 6: SSE Streaming Endpoint

**Files:**
- Modify: `/opt/metislib/backend/app/api/v1/amas.py`
- Create: `/opt/metislib/backend/app/services/ama_sse.py`

- [ ] **Step 1: Create SSE manager service**

Create `/opt/metislib/backend/app/services/ama_sse.py`:

```python
"""SSE (Server-Sent Events) manager for live AMA sessions."""
import asyncio
import json
import logging
from collections import defaultdict
from datetime import datetime, timezone
from typing import AsyncGenerator, Optional

logger = logging.getLogger(__name__)

MAX_CONNECTIONS_PER_LIBRARY = 500


class AmaSSEManager:
    """Manages SSE connections for live AMA sessions."""

    def __init__(self):
        # {session_id: set of asyncio.Queue}
        self._subscribers: dict[int, set[asyncio.Queue]] = defaultdict(set)
        # {library_id: int} — connection count per library
        self._library_connections: dict[int, int] = defaultdict(int)

    def subscriber_count(self, session_id: int) -> int:
        return len(self._subscribers.get(session_id, set()))

    async def subscribe(
        self, session_id: int, library_id: int
    ) -> AsyncGenerator[str, None]:
        """Subscribe to SSE events for a session. Yields SSE-formatted strings."""
        if self._library_connections[library_id] >= MAX_CONNECTIONS_PER_LIBRARY:
            yield f"event: error\ndata: {json.dumps({'detail': 'Connection limit reached'})}\n\n"
            return

        queue: asyncio.Queue = asyncio.Queue(maxsize=100)
        self._subscribers[session_id].add(queue)
        self._library_connections[library_id] += 1

        try:
            while True:
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=30.0)
                    yield event
                except asyncio.TimeoutError:
                    # Send heartbeat
                    yield f"event: heartbeat\ndata: {json.dumps({'ts': datetime.now(timezone.utc).isoformat()})}\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            self._subscribers[session_id].discard(queue)
            self._library_connections[library_id] = max(
                self._library_connections[library_id] - 1, 0
            )
            if not self._subscribers[session_id]:
                del self._subscribers[session_id]

    async def publish(self, session_id: int, event_type: str, data: dict) -> None:
        """Publish an event to all subscribers of a session."""
        message = f"event: {event_type}\ndata: {json.dumps(data, default=str)}\n\n"
        dead_queues = []
        for queue in self._subscribers.get(session_id, set()):
            try:
                queue.put_nowait(message)
            except asyncio.QueueFull:
                dead_queues.append(queue)

        for q in dead_queues:
            self._subscribers[session_id].discard(q)


# Global singleton
ama_sse_manager = AmaSSEManager()
```

- [ ] **Step 2: Add SSE endpoint to AMA router**

Add to `/opt/metislib/backend/app/api/v1/amas.py` (after the public endpoints section):

```python
from starlette.responses import StreamingResponse
from app.services.ama_sse import ama_sse_manager


@router.get("/sessions/{session_id}/stream")
async def stream_session(
    session_id: int,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    """SSE stream for live AMA session updates."""
    session = await AmaService.get_session(db, session_id, library.id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    if session.status == AmaSessionStatus.ARCHIVED:
        raise HTTPException(status_code=400, detail="Session is archived")

    return StreamingResponse(
        ama_sse_manager.subscribe(session_id, library.id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
```

- [ ] **Step 3: Integrate SSE publishing into service methods**

Add to the end of `/opt/metislib/backend/app/services/ama_service.py`:

```python
from app.services.ama_sse import ama_sse_manager
```

Then update `submit_question` — after `await db.refresh(question)`, add:

```python
        if auto_approve:
            await ama_sse_manager.publish(session.id, "question_approved", {
                "id": question.id,
                "question_text": question.question_text,
                "patron_display_name": question.patron_display_name,
                "created_at": question.created_at.isoformat() if question.created_at else None,
            })
```

Update `moderate_question` — after `await db.refresh(question)`, add:

```python
        if question.moderation_status == QuestionModerationStatus.APPROVED:
            await ama_sse_manager.publish(question.ama_session_id, "question_approved", {
                "id": question.id,
                "question_text": question.question_text,
                "patron_display_name": question.patron_display_name,
                "created_at": question.created_at.isoformat() if question.created_at else None,
            })
```

Update `answer_question` — after `await db.refresh(question)`, add:

```python
        await ama_sse_manager.publish(question.ama_session_id, "question_answered", {
            "question_id": question.id,
            "answer_text": question.answer_text,
            "answered_at": question.answered_at.isoformat() if question.answered_at else None,
        })
```

Update `toggle_upvote` — after `await db.refresh(question)`, add:

```python
        await ama_sse_manager.publish(question.ama_session_id, "upvote_update", {
            "question_id": question.id,
            "upvote_count": question.upvote_count,
        })
```

Update `feature_question` — after `await db.refresh(question)`, add:

```python
        await ama_sse_manager.publish(question.ama_session_id, "question_featured", {
            "question_id": question.id,
            "is_featured": question.is_featured,
        })
```

Update `transition_status` — after `await db.refresh(session)`, add:

```python
        await ama_sse_manager.publish(session.id, "status_change", {
            "new_status": new_status.value,
        })
```

- [ ] **Step 4: Verify server starts**

```bash
cd /opt/metislib && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
cd /opt/metislib && git add backend/app/services/ama_sse.py backend/app/services/ama_service.py backend/app/api/v1/amas.py
git commit -m "feat: add SSE streaming for live AMA session updates"
```

---

## Phase 2: L30 Backend Integration

### Task 7: Extend MetisLibClient with AMA Methods

**Files:**
- Modify: `/opt/l30/backend/app/services/metislib_client.py`

- [ ] **Step 1: Add AMA methods to MetisLibClient**

Add to the `MetisLibClient` class in `/opt/l30/backend/app/services/metislib_client.py`:

```python
    # --- AMA ---

    async def ama_list_sessions(
        self, status: str | None = None, page: int = 1, limit: int = 20
    ) -> dict:
        params = {"page": page, "limit": limit}
        if status:
            params["status"] = status
        return await self._request("GET", "/ama/sessions", params=params)

    async def ama_get_session(self, session_id: int) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}")

    async def ama_get_session_detail(
        self, session_id: int, patron_hash: str | None = None
    ) -> dict:
        return await self._request(
            "GET", f"/ama/sessions/{session_id}", patron_hash=patron_hash
        )

    async def ama_create_session(self, data: dict, staff_name: str | None = None) -> dict:
        return await self._request(
            "POST", "/ama/sessions", json_body=data,
            extra_headers={"X-Staff-Name": staff_name} if staff_name else None,
        )

    async def ama_update_session(self, session_id: int, data: dict) -> dict:
        return await self._request("PUT", f"/ama/sessions/{session_id}", json_body=data)

    async def ama_transition_status(self, session_id: int, status: str) -> dict:
        return await self._request(
            "PUT", f"/ama/sessions/{session_id}/status", json_body={"status": status}
        )

    async def ama_delete_session(self, session_id: int) -> None:
        await self._request("DELETE", f"/ama/sessions/{session_id}")

    async def ama_submit_question(
        self, session_id: int, patron_hash: str, question_text: str,
        display_name: str | None = None,
    ) -> dict:
        body = {"question_text": question_text}
        if display_name:
            body["display_name"] = display_name
        return await self._request(
            "POST", f"/ama/sessions/{session_id}/questions",
            json_body=body, patron_hash=patron_hash,
        )

    async def ama_toggle_upvote(self, question_id: int, patron_hash: str) -> dict:
        return await self._request(
            "POST", f"/ama/questions/{question_id}/upvote", patron_hash=patron_hash,
        )

    async def ama_get_my_questions(
        self, session_id: int, patron_hash: str
    ) -> dict:
        return await self._request(
            "GET", f"/ama/sessions/{session_id}/my-questions", patron_hash=patron_hash,
        )

    async def ama_get_moderation_queue(self, session_id: int) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}/moderate")

    async def ama_moderate_question(
        self, question_id: int, action: str, staff_name: str,
        reason: str | None = None,
    ) -> dict:
        body = {"action": action}
        if reason:
            body["reason"] = reason
        return await self._request(
            "POST", f"/ama/questions/{question_id}/moderate",
            json_body=body,
            extra_headers={"X-Staff-Name": staff_name},
        )

    async def ama_answer_question(
        self, question_id: int, answer_text: str, author_token: str
    ) -> dict:
        return await self._request(
            "POST", f"/ama/questions/{question_id}/answer",
            json_body={"answer_text": answer_text},
            extra_headers={"Authorization": f"Bearer {author_token}"},
        )

    async def ama_toggle_feature(self, question_id: int) -> dict:
        return await self._request("POST", f"/ama/questions/{question_id}/feature")

    async def ama_reorder_question(self, question_id: int, display_order: int) -> dict:
        return await self._request(
            "PUT", f"/ama/questions/{question_id}/order",
            json_body={"display_order": display_order},
        )
```

- [ ] **Step 2: Add `extra_headers` support to `_request` if not present**

Check if the `_request` method in MetisLibClient already supports an `extra_headers` parameter. If not, add it:

In the `_request` method signature, add `extra_headers: dict | None = None`. In the method body, after `headers = {}`, add:

```python
        if extra_headers:
            headers.update(extra_headers)
```

- [ ] **Step 3: Verify L30 backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No import errors.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add backend/app/services/metislib_client.py
git commit -m "feat: add AMA methods to MetisLibClient"
```

---

### Task 8: L30 AMA Proxy Router

**Files:**
- Create: `/opt/l30/backend/app/api/v1/metislib_amas.py`
- Modify: `/opt/l30/backend/app/api/v1/__init__.py` (or wherever routers are registered)

- [ ] **Step 1: Create L30 AMA proxy router**

Create `/opt/l30/backend/app/api/v1/metislib_amas.py`:

```python
"""AMA proxy routes — forwards to MetisLib AMA module."""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...services.metislib_client import get_metislib_client
from ...services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError,
)
from .auth import get_current_user, get_current_user_optional
from .dependencies import check_staff_access

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/amas", tags=["amas"])


def _require_metislib():
    from ...core.config import get_settings
    settings = get_settings()
    if not settings.metislib_enabled:
        raise HTTPException(status_code=503, detail="AMA service not available")
    return get_metislib_client()


def _patron_hash(user: User) -> str:
    from ...services.metislib_client import generate_patron_hash
    return generate_patron_hash(user.id)


# --- Public ---

@router.get("/sessions")
async def list_sessions(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    """List AMA sessions."""
    client = _require_metislib()
    try:
        return await client.ama_list_sessions(status=status, page=page, limit=limit)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib AMA list error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching AMA sessions")


@router.get("/sessions/{session_id}")
async def get_session_detail(
    session_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get AMA session with approved questions."""
    client = _require_metislib()
    patron_hash = _patron_hash(current_user) if current_user else None
    try:
        return await client.ama_get_session_detail(session_id, patron_hash=patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib AMA detail error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching AMA session")


# --- Patron ---

@router.post("/sessions/{session_id}/questions")
async def submit_question(
    session_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
):
    """Submit a question to an AMA session."""
    client = _require_metislib()
    patron_hash = _patron_hash(current_user)
    d_name = data.get("display_name") or current_user.first_name
    try:
        return await client.ama_submit_question(
            session_id, patron_hash, data["question_text"], display_name=d_name
        )
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib AMA question error: {e}")
        raise HTTPException(status_code=502, detail="Error submitting question")


@router.post("/questions/{question_id}/upvote")
async def toggle_upvote(
    question_id: int,
    current_user: User = Depends(get_current_user),
):
    """Toggle upvote on a question."""
    client = _require_metislib()
    patron_hash = _patron_hash(current_user)
    try:
        return await client.ama_toggle_upvote(question_id, patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Question not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.get("/sessions/{session_id}/my-questions")
async def get_my_questions(
    session_id: int,
    current_user: User = Depends(get_current_user),
):
    """Get patron's own questions in a session."""
    client = _require_metislib()
    patron_hash = _patron_hash(current_user)
    try:
        return await client.ama_get_my_questions(session_id, patron_hash)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


# --- Staff ---

@router.post("/sessions", status_code=201)
async def create_session(
    data: dict,
    current_user: User = Depends(get_current_user),
):
    """Staff creates an AMA session."""
    check_staff_access(current_user)
    client = _require_metislib()
    staff_name = f"{current_user.first_name} {current_user.last_name}".strip()
    try:
        return await client.ama_create_session(data, staff_name=staff_name)
    except MetisLibValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib AMA create error: {e}")
        raise HTTPException(status_code=502, detail="Error creating AMA session")


@router.put("/sessions/{session_id}")
async def update_session(
    session_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
):
    """Staff updates session details."""
    check_staff_access(current_user)
    client = _require_metislib()
    try:
        return await client.ama_update_session(session_id, data)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.put("/sessions/{session_id}/status")
async def transition_status(
    session_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
):
    """Staff transitions session lifecycle."""
    check_staff_access(current_user)
    client = _require_metislib()
    try:
        return await client.ama_transition_status(session_id, data["status"])
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
):
    """Staff deletes an upcoming session."""
    check_staff_access(current_user)
    client = _require_metislib()
    try:
        await client.ama_delete_session(session_id)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.get("/sessions/{session_id}/moderate")
async def get_moderation_queue(
    session_id: int,
    current_user: User = Depends(get_current_user),
):
    """Staff gets pending questions."""
    check_staff_access(current_user)
    client = _require_metislib()
    try:
        return await client.ama_get_moderation_queue(session_id)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="AMA session not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.post("/questions/{question_id}/moderate")
async def moderate_question(
    question_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
):
    """Staff approves or rejects a question."""
    check_staff_access(current_user)
    client = _require_metislib()
    staff_name = f"{current_user.first_name} {current_user.last_name}".strip()
    try:
        return await client.ama_moderate_question(
            question_id, data["action"], staff_name, data.get("reason")
        )
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Question not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")


@router.post("/questions/{question_id}/feature")
async def toggle_feature(
    question_id: int,
    current_user: User = Depends(get_current_user),
):
    """Staff toggles featured status."""
    check_staff_access(current_user)
    client = _require_metislib()
    try:
        return await client.ama_toggle_feature(question_id)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Question not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="AMA service temporarily unavailable")
```

- [ ] **Step 2: Register router**

Add to the router registration file (check `/opt/l30/backend/app/api/v1/__init__.py` or `main.py` for the pattern):

```python
from app.api.v1.metislib_amas import router as metislib_amas_router
api_router.include_router(metislib_amas_router)
```

- [ ] **Step 3: Verify L30 backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No errors, new `/api/v1/amas/*` endpoints registered.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add backend/app/api/v1/metislib_amas.py backend/app/api/v1/__init__.py
git commit -m "feat: add L30 AMA proxy router forwarding to MetisLib"
```

---

### Task 9: Nginx SSE Passthrough Configuration

**Files:**
- Modify: `/opt/l30/nginx/nginx.prod.conf`

- [ ] **Step 1: Add SSE-specific location block**

Add to `/opt/l30/nginx/nginx.prod.conf`, before the general `/api/` location block:

```nginx
    # SSE stream for live AMA sessions — proxy buffering disabled
    location ~ ^/api/v1/amas/sessions/\d+/stream$ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
        proxy_set_header Connection '';
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        add_header X-Accel-Buffering no;
    }
```

- [ ] **Step 2: Rebuild nginx container**

```bash
cd /opt/l30 && docker compose restart nginx && sleep 2 && docker compose logs nginx --tail=10
```

Expected: Nginx reloads without config errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add nginx/nginx.prod.conf
git commit -m "feat: add nginx SSE passthrough for AMA live streams"
```

---

## Phase 3: L30 Frontend

### Task 10: AMA API Client

**Files:**
- Create: `/opt/l30/frontend/src/api/domains/content/amas-api.ts`

Note: This file may already exist from the previous local AMA implementation. If so, replace its contents to point at the new proxy endpoints.

- [ ] **Step 1: Create/replace AMA API client**

Write `/opt/l30/frontend/src/api/domains/content/amas-api.ts`:

```typescript
/**
 * AMA API client — proxies through L30 backend to MetisLib AMA module.
 */
import { apiClient } from '../../../lib/api-client';

export interface AmaAuthorSummary {
  indie_author_id: number | null;
  pen_name: string | null;
  bio: string | null;
  profile_image_url: string | null;
  guest_author_name: string | null;
  guest_author_bio: string | null;
  guest_author_photo_url: string | null;
}

export interface AmaSessionListItem {
  id: number;
  status: 'upcoming' | 'live' | 'grace_period' | 'archived';
  title: string;
  scheduled_start: string;
  scheduled_end: string | null;
  total_questions: number;
  total_answered: number;
  author: AmaAuthorSummary;
  created_at: string;
}

export interface AmaSessionDetail {
  id: number;
  library_id: number;
  status: 'upcoming' | 'live' | 'grace_period' | 'archived';
  title: string;
  description: string | null;
  scheduled_start: string;
  scheduled_end: string | null;
  grace_period_hours: number;
  grace_period_ends_at: string | null;
  max_questions_per_patron: number;
  total_questions: number;
  total_answered: number;
  author: AmaAuthorSummary;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface AmaQuestion {
  id: number;
  question_text: string;
  patron_display_name: string | null;
  moderation_status: 'pending' | 'approved' | 'rejected';
  trust_auto_approved: boolean;
  answer_text: string | null;
  answered_at: string | null;
  upvote_count: number;
  is_featured: boolean;
  display_order: number | null;
  patron_has_upvoted: boolean;
  created_at: string;
}

export interface AmaDetailResponse {
  session: AmaSessionDetail;
  questions: AmaQuestion[];
}

export interface AmaSessionsResponse {
  items: AmaSessionListItem[];
  total: number;
  page: number;
  limit: number;
}

// --- Public ---

export async function listAmaSessions(
  params?: { status?: string; page?: number; limit?: number }
): Promise<AmaSessionsResponse> {
  return apiClient('/api/v1/amas/sessions', { params });
}

export async function getAmaDetail(
  sessionId: number,
  token?: string
): Promise<AmaDetailResponse> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}`, { token });
}

// --- Patron ---

export async function submitQuestion(
  token: string,
  sessionId: number,
  questionText: string,
  displayName?: string
): Promise<AmaQuestion> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}/questions`, {
    method: 'POST',
    token,
    body: { question_text: questionText, display_name: displayName },
  });
}

export async function toggleUpvote(
  token: string,
  questionId: number
): Promise<{ is_upvoted: boolean; upvote_count: number }> {
  return apiClient(`/api/v1/amas/questions/${questionId}/upvote`, {
    method: 'POST',
    token,
  });
}

export async function getMyQuestions(
  token: string,
  sessionId: number
): Promise<{ items: AmaQuestion[] }> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}/my-questions`, { token });
}

// --- Staff ---

export async function createAmaSession(
  token: string,
  data: {
    title: string;
    description?: string;
    scheduled_start: string;
    scheduled_end?: string;
    indie_author_id?: number;
    guest_author_name?: string;
    guest_author_bio?: string;
    guest_author_photo_url?: string;
    grace_period_hours?: number;
    max_questions_per_patron?: number;
  }
): Promise<AmaSessionDetail> {
  return apiClient('/api/v1/amas/sessions', {
    method: 'POST',
    token,
    body: data,
  });
}

export async function updateAmaSession(
  token: string,
  sessionId: number,
  data: Record<string, unknown>
): Promise<AmaSessionDetail> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}`, {
    method: 'PUT',
    token,
    body: data,
  });
}

export async function transitionAmaStatus(
  token: string,
  sessionId: number,
  status: string
): Promise<AmaSessionDetail> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}/status`, {
    method: 'PUT',
    token,
    body: { status },
  });
}

export async function deleteAmaSession(
  token: string,
  sessionId: number
): Promise<void> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}`, {
    method: 'DELETE',
    token,
  });
}

export async function getModerationQueue(
  token: string,
  sessionId: number
): Promise<{ items: AmaQuestion[] }> {
  return apiClient(`/api/v1/amas/sessions/${sessionId}/moderate`, { token });
}

export async function moderateQuestion(
  token: string,
  questionId: number,
  action: 'approve' | 'reject',
  reason?: string
): Promise<AmaQuestion> {
  return apiClient(`/api/v1/amas/questions/${questionId}/moderate`, {
    method: 'POST',
    token,
    body: { action, reason },
  });
}

export async function toggleFeature(
  token: string,
  questionId: number
): Promise<{ is_featured: boolean }> {
  return apiClient(`/api/v1/amas/questions/${questionId}/feature`, {
    method: 'POST',
    token,
  });
}

// --- SSE ---

export function createAmaSSEConnection(
  sessionId: number
): EventSource {
  return new EventSource(`/api/v1/amas/sessions/${sessionId}/stream`);
}
```

- [ ] **Step 2: Commit**

```bash
cd /opt/l30 && git add frontend/src/api/domains/content/amas-api.ts
git commit -m "feat: add AMA API client pointing to MetisLib proxy"
```

---

### Task 11: SSE React Hook

**Files:**
- Create: `/opt/l30/frontend/src/hooks/useAmaStream.ts`

- [ ] **Step 1: Create SSE hook for AMA live updates**

Create `/opt/l30/frontend/src/hooks/useAmaStream.ts`:

```typescript
/**
 * React hook for subscribing to AMA live updates via SSE.
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export type AmaSSEEvent =
  | { type: 'question_approved'; data: { id: number; question_text: string; patron_display_name: string | null; created_at: string } }
  | { type: 'question_answered'; data: { question_id: number; answer_text: string; answered_at: string } }
  | { type: 'upvote_update'; data: { question_id: number; upvote_count: number } }
  | { type: 'question_featured'; data: { question_id: number; is_featured: boolean } }
  | { type: 'status_change'; data: { new_status: string } }
  | { type: 'heartbeat'; data: { ts: string } };

interface UseAmaStreamOptions {
  sessionId: number;
  enabled?: boolean;
  onEvent?: (event: AmaSSEEvent) => void;
}

export function useAmaStream({ sessionId, enabled = true, onEvent }: UseAmaStreamOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const queryClient = useQueryClient();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const es = new EventSource(`/api/v1/amas/sessions/${sessionId}/stream`);
    eventSourceRef.current = es;

    es.onopen = () => setIsConnected(true);
    es.onerror = () => {
      setIsConnected(false);
      // EventSource auto-reconnects
    };

    const eventTypes = [
      'question_approved', 'question_answered', 'upvote_update',
      'question_featured', 'status_change', 'heartbeat',
    ];

    for (const type of eventTypes) {
      es.addEventListener(type, (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        const event = { type, data } as AmaSSEEvent;

        onEventRef.current?.(event);

        // Auto-invalidate queries on data changes
        if (type !== 'heartbeat') {
          queryClient.invalidateQueries({ queryKey: ['ama', sessionId] });
        }
      });
    }
  }, [sessionId, queryClient]);

  useEffect(() => {
    if (!enabled) return;
    connect();
    return () => {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    };
  }, [connect, enabled]);

  return { isConnected };
}
```

- [ ] **Step 2: Commit**

```bash
cd /opt/l30 && git add frontend/src/hooks/useAmaStream.ts
git commit -m "feat: add useAmaStream SSE hook for live AMA updates"
```

---

### Task 12: Public AMA View Component

**Files:**
- Create: `/opt/l30/frontend/src/components/ama/AmaQuestionCard.tsx`
- Create: `/opt/l30/frontend/src/components/ama/AmaQuestionFeed.tsx`
- Create: `/opt/l30/frontend/src/components/ama/AmaSubmitForm.tsx`
- Create: `/opt/l30/frontend/src/components/ama/AmaSessionHeader.tsx`

- [ ] **Step 1: Create AmaQuestionCard component**

Create `/opt/l30/frontend/src/components/ama/AmaQuestionCard.tsx`:

```tsx
import { useState } from 'react';
import { ThumbsUp, Star, MessageCircle, Clock } from 'lucide-react';
import { clsx } from '../../utils/helpers';
import type { AmaQuestion } from '../../api/domains/content/amas-api';

interface AmaQuestionCardProps {
  question: AmaQuestion;
  onUpvote?: (questionId: number) => void;
  isAuthenticated?: boolean;
}

export function AmaQuestionCard({ question, onUpvote, isAuthenticated }: AmaQuestionCardProps) {
  const [optimisticUpvoted, setOptimisticUpvoted] = useState(question.patron_has_upvoted);
  const [optimisticCount, setOptimisticCount] = useState(question.upvote_count);

  const handleUpvote = () => {
    if (!onUpvote || !isAuthenticated) return;
    setOptimisticUpvoted(!optimisticUpvoted);
    setOptimisticCount(optimisticUpvoted ? optimisticCount - 1 : optimisticCount + 1);
    onUpvote(question.id);
  };

  const timeAgo = new Date(question.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div
      className={clsx(
        'rounded-lg border p-4 transition-colors',
        question.is_featured
          ? 'border-lsc-orange/30 bg-lsc-orange/5 dark:border-lsc-orange/20 dark:bg-lsc-orange/5'
          : 'border-lsc-border bg-lsc-white dark:border-earth-700 dark:bg-earth-800'
      )}
    >
      {question.is_featured && (
        <div className="mb-2 flex items-center gap-1 text-xs font-medium text-lsc-orange">
          <Star className="h-3 w-3 fill-current" />
          Featured Question
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-white">
            {question.patron_display_name || 'Anonymous'}
          </p>
          <p className="mt-1 text-base text-lsc-dark dark:text-gray-200">
            {question.question_text}
          </p>
        </div>

        <button
          onClick={handleUpvote}
          disabled={!isAuthenticated}
          className={clsx(
            'flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-xs transition-colors',
            optimisticUpvoted
              ? 'bg-lsc-orange/10 text-lsc-orange'
              : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-earth-700',
            !isAuthenticated && 'cursor-default opacity-50'
          )}
          title={isAuthenticated ? 'Upvote this question' : 'Sign in to upvote'}
        >
          <ThumbsUp className={clsx('h-4 w-4', optimisticUpvoted && 'fill-current')} />
          <span>{optimisticCount}</span>
        </button>
      </div>

      {question.answer_text && (
        <div className="mt-3 rounded-md border-l-2 border-lsc-orange/50 bg-lsc-cream/50 p-3 dark:bg-earth-900/50">
          <div className="flex items-center gap-1 text-xs font-medium text-lsc-orange mb-1">
            <MessageCircle className="h-3 w-3" />
            Author's Answer
          </div>
          <p className="text-sm text-lsc-dark dark:text-gray-200">{question.answer_text}</p>
        </div>
      )}

      <div className="mt-2 flex items-center gap-1 text-xs text-gray-400">
        <Clock className="h-3 w-3" />
        {timeAgo}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create AmaQuestionFeed component**

Create `/opt/l30/frontend/src/components/ama/AmaQuestionFeed.tsx`:

```tsx
import { AmaQuestionCard } from './AmaQuestionCard';
import type { AmaQuestion } from '../../api/domains/content/amas-api';

interface AmaQuestionFeedProps {
  questions: AmaQuestion[];
  onUpvote?: (questionId: number) => void;
  isAuthenticated?: boolean;
}

export function AmaQuestionFeed({ questions, onUpvote, isAuthenticated }: AmaQuestionFeedProps) {
  if (questions.length === 0) {
    return (
      <div className="py-12 text-center text-gray-400 dark:text-gray-500">
        <p className="text-lg">No questions yet</p>
        <p className="mt-1 text-sm">Be the first to ask!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {questions.map((q) => (
        <AmaQuestionCard
          key={q.id}
          question={q}
          onUpvote={onUpvote}
          isAuthenticated={isAuthenticated}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create AmaSubmitForm component**

Create `/opt/l30/frontend/src/components/ama/AmaSubmitForm.tsx`:

```tsx
import { useState } from 'react';
import { Send } from 'lucide-react';

interface AmaSubmitFormProps {
  onSubmit: (questionText: string) => Promise<void>;
  maxLength?: number;
  disabled?: boolean;
}

export function AmaSubmitForm({ onSubmit, maxLength = 2000, disabled }: AmaSubmitFormProps) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || submitting || disabled) return;

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(text.trim());
      setText('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit question';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask a question..."
          maxLength={maxLength}
          rows={3}
          disabled={disabled || submitting}
          className="w-full rounded-lg border border-lsc-border bg-lsc-white p-3 pr-12 text-sm text-lsc-dark placeholder-gray-400 focus:border-lsc-orange focus:outline-none focus:ring-1 focus:ring-lsc-orange dark:border-earth-700 dark:bg-earth-800 dark:text-lsc-white disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!text.trim() || submitting || disabled}
          className="absolute bottom-3 right-3 rounded-md bg-lsc-orange p-1.5 text-white transition-opacity hover:opacity-80 disabled:opacity-30"
          title="Submit question"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">{text.length}/{maxLength}</span>
        {error && <span className="text-red-500">{error}</span>}
      </div>
    </form>
  );
}
```

- [ ] **Step 4: Create AmaSessionHeader component**

Create `/opt/l30/frontend/src/components/ama/AmaSessionHeader.tsx`:

```tsx
import { Radio, Clock, CheckCircle, Archive } from 'lucide-react';
import { clsx } from '../../utils/helpers';
import type { AmaSessionDetail, AmaAuthorSummary } from '../../api/domains/content/amas-api';

interface AmaSessionHeaderProps {
  session: AmaSessionDetail;
}

const statusConfig = {
  upcoming: { label: 'Upcoming', icon: Clock, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
  live: { label: 'Live Now', icon: Radio, color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
  grace_period: { label: 'Grace Period', icon: CheckCircle, color: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' },
  archived: { label: 'Archived', icon: Archive, color: 'text-gray-500 bg-gray-50 dark:bg-gray-800' },
};

function authorName(author: AmaAuthorSummary): string {
  return author.pen_name || author.guest_author_name || 'Unknown Author';
}

function authorBio(author: AmaAuthorSummary): string | null {
  return author.bio || author.guest_author_bio || null;
}

function authorPhoto(author: AmaAuthorSummary): string | null {
  return author.profile_image_url || author.guest_author_photo_url || null;
}

export function AmaSessionHeader({ session }: AmaSessionHeaderProps) {
  const config = statusConfig[session.status];
  const StatusIcon = config.icon;
  const photo = authorPhoto(session.author);
  const startDate = new Date(session.scheduled_start).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium', config.color)}>
            <StatusIcon className={clsx('h-3 w-3', session.status === 'live' && 'animate-pulse')} />
            {config.label}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-lsc-dark dark:text-lsc-white">
            {session.title}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{startDate}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-lg border border-lsc-border bg-lsc-cream/30 p-4 dark:border-earth-700 dark:bg-earth-900/30">
        {photo && (
          <img
            src={photo}
            alt={authorName(session.author)}
            className="h-16 w-16 rounded-full object-cover"
          />
        )}
        <div>
          <p className="font-semibold text-lsc-dark dark:text-lsc-white">
            {authorName(session.author)}
          </p>
          {authorBio(session.author) && (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {authorBio(session.author)}
            </p>
          )}
        </div>
      </div>

      {session.description && (
        <p className="text-sm text-gray-600 dark:text-gray-400">{session.description}</p>
      )}

      <div className="flex gap-4 text-sm text-gray-500 dark:text-gray-400">
        <span>{session.total_questions} questions</span>
        <span>{session.total_answered} answered</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/ama/
git commit -m "feat: add AMA UI components — question card, feed, submit form, session header"
```

---

### Task 13: AMA Event Detail Page Integration

**Files:**
- Create: `/opt/l30/frontend/src/pages/AmaSessionPage.tsx`
- Modify: `/opt/l30/frontend/src/routes/public.tsx` (add route)

- [ ] **Step 1: Create AmaSessionPage**

Create `/opt/l30/frontend/src/pages/AmaSessionPage.tsx`:

```tsx
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { AmaSessionHeader } from '../components/ama/AmaSessionHeader';
import { AmaQuestionFeed } from '../components/ama/AmaQuestionFeed';
import { AmaSubmitForm } from '../components/ama/AmaSubmitForm';
import { useAmaStream } from '../hooks/useAmaStream';
import { getAmaDetail, submitQuestion, toggleUpvote } from '../api/domains/content/amas-api';
import { Loader, WifiOff, Wifi } from 'lucide-react';

export default function AmaSessionPage() {
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);
  const { token, user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['ama', sessionId],
    queryFn: () => getAmaDetail(sessionId, token || undefined),
    enabled: !!sessionId,
    refetchInterval: 30000, // Fallback polling every 30s
  });

  const session = data?.session;
  const questions = data?.questions || [];
  const isLive = session?.status === 'live';
  const canSubmit = isAuthenticated && session?.status === 'live';

  const { isConnected } = useAmaStream({
    sessionId,
    enabled: !!session && session.status !== 'archived' && session.status !== 'upcoming',
  });

  const submitMutation = useMutation({
    mutationFn: (questionText: string) =>
      submitQuestion(token!, sessionId, questionText, user?.first_name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ama', sessionId] });
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: (questionId: number) => toggleUpvote(token!, questionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ama', sessionId] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader className="h-8 w-8 animate-spin text-lsc-orange" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="py-20 text-center text-gray-500">
        <p>AMA session not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <AmaSessionHeader session={session} />

      {(isLive || session.status === 'grace_period') && (
        <div className="mt-4 flex items-center gap-2 text-xs">
          {isConnected ? (
            <span className="flex items-center gap-1 text-green-500">
              <Wifi className="h-3 w-3" /> Live updates active
            </span>
          ) : (
            <span className="flex items-center gap-1 text-gray-400">
              <WifiOff className="h-3 w-3" /> Reconnecting...
            </span>
          )}
        </div>
      )}

      {canSubmit && (
        <div className="mt-6">
          <AmaSubmitForm onSubmit={(text) => submitMutation.mutateAsync(text)} />
        </div>
      )}

      {!isAuthenticated && isLive && (
        <p className="mt-6 text-center text-sm text-gray-400">
          Sign in to ask questions and upvote.
        </p>
      )}

      <div className="mt-6">
        <AmaQuestionFeed
          questions={questions}
          onUpvote={(qId) => upvoteMutation.mutate(qId)}
          isAuthenticated={isAuthenticated}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add route**

Add to `/opt/l30/frontend/src/routes/public.tsx` (in the public routes array):

```tsx
{ path: 'ama/:id', element: <AmaSessionPage /> },
```

And add the import at the top:

```tsx
import AmaSessionPage from '../pages/AmaSessionPage';
```

Or use lazy loading if the codebase uses that pattern:

```tsx
const AmaSessionPage = lazy(() => import('../pages/AmaSessionPage'));
```

- [ ] **Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker compose exec frontend npm run build 2>&1 | tail -20
```

Expected: Build succeeds, no TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AmaSessionPage.tsx frontend/src/routes/public.tsx
git commit -m "feat: add public AMA session page with live Q&A feed"
```

---

### Task 14: Staff Admin AMA Page Refactor

**Files:**
- Modify: `/opt/l30/frontend/src/pages/AdminAmaPage.tsx`

- [ ] **Step 1: Refactor AdminAmaPage to use MetisLib proxy**

Read the existing `AdminAmaPage.tsx` first, then update its API calls to use the new `amas-api.ts` client functions instead of directly calling local endpoints. The page structure (tabs, moderation queue, create modal) should stay the same — only the data layer changes.

Key changes:
- Replace any direct `/api/v1/ama/*` calls with imports from `../../api/domains/content/amas-api`
- Replace `useQuery` keys from `['ama-sessions']` to `['ama', 'sessions']` for consistency
- Update `createAmaSession` call to pass title/description/scheduled_start instead of event_id (MetisLib owns the event metadata)
- Replace any references to local `AmaSession` types with the new `AmaSessionDetail`/`AmaSessionListItem` types
- Update moderation calls to use `moderateQuestion` from the API client

- [ ] **Step 2: Verify frontend builds**

```bash
cd /opt/l30 && docker compose exec frontend npm run build 2>&1 | tail -20
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminAmaPage.tsx
git commit -m "refactor: update AdminAmaPage to use MetisLib AMA proxy"
```

---

### Task 15: Author Dashboard AMA Tab

**Files:**
- Create: `/opt/l30/frontend/src/components/ama/AuthorAmaTab.tsx`
- Modify: `/opt/l30/frontend/src/pages/IndieAuthorDashboardPage.tsx`

- [ ] **Step 1: Create AuthorAmaTab component**

Create `/opt/l30/frontend/src/components/ama/AuthorAmaTab.tsx`:

```tsx
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { listAmaSessions } from '../../api/domains/content/amas-api';
import { Link } from 'react-router-dom';
import { Radio, Clock, Archive, MessageCircle } from 'lucide-react';
import { clsx } from '../../utils/helpers';

const statusIcons = {
  upcoming: Clock,
  live: Radio,
  grace_period: Clock,
  archived: Archive,
};

const statusColors = {
  upcoming: 'text-blue-500',
  live: 'text-red-500',
  grace_period: 'text-amber-500',
  archived: 'text-gray-400',
};

export function AuthorAmaTab() {
  const { token } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['ama', 'author-sessions'],
    queryFn: () => listAmaSessions(),
    enabled: !!token,
  });

  const sessions = data?.items || [];

  if (isLoading) {
    return <div className="py-8 text-center text-gray-400">Loading sessions...</div>;
  }

  if (sessions.length === 0) {
    return (
      <div className="py-8 text-center text-gray-400">
        <MessageCircle className="mx-auto h-8 w-8 mb-2" />
        <p>No AMA sessions yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((s) => {
        const Icon = statusIcons[s.status];
        return (
          <Link
            key={s.id}
            to={`/ama/${s.id}`}
            className="flex items-center justify-between rounded-lg border border-lsc-border p-4 transition-colors hover:border-lsc-orange/30 dark:border-earth-700 dark:hover:border-lsc-orange/20"
          >
            <div className="flex items-center gap-3">
              <Icon className={clsx('h-5 w-5', statusColors[s.status])} />
              <div>
                <p className="font-medium text-lsc-dark dark:text-lsc-white">{s.title}</p>
                <p className="text-xs text-gray-400">
                  {new Date(s.scheduled_start).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-gray-400">
              <p>{s.total_questions} questions</p>
              <p>{s.total_answered} answered</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Add AMA tab to IndieAuthorDashboardPage**

Modify `/opt/l30/frontend/src/pages/IndieAuthorDashboardPage.tsx`:

Add import:
```tsx
import { AuthorAmaTab } from '../components/ama/AuthorAmaTab';
```

Add 'amas' to the tabs array/enum and render `<AuthorAmaTab />` when that tab is active. Follow the existing tab pattern in the file.

- [ ] **Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker compose exec frontend npm run build 2>&1 | tail -20
```

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/ama/AuthorAmaTab.tsx frontend/src/pages/IndieAuthorDashboardPage.tsx
git commit -m "feat: add AMA sessions tab to indie author dashboard"
```

---

## Phase 4: Cleanup

### Task 16: Drop L30 Local AMA Tables

**Files:**
- Modify: `/opt/l30/backend/app/models/ama_session.py` (delete file)
- Modify: `/opt/l30/backend/app/models/__init__.py` (remove imports)
- Modify: `/opt/l30/backend/app/services/ama_service.py` (delete file)
- Modify: `/opt/l30/backend/app/api/v1/amas.py` (delete file)
- Modify: `/opt/l30/backend/app/schemas/ama.py` (delete file)
- Create: Alembic migration to drop tables

- [ ] **Step 1: Remove L30 local AMA model imports**

Remove from `/opt/l30/backend/app/models/__init__.py`:
- Import of `AmaSession`, `AmaQuestion`, `AmaQuestionUpvote`
- Import of `AmaSessionStatus`, `QuestionModerationStatus`
- Their entries in `__all__`

- [ ] **Step 2: Remove the relationship from Event model**

In `/opt/l30/backend/app/models/event.py`, remove the `ama_session` relationship and the `event_type` column if they reference the local AMA model. Keep the `event_type` field but remove the relationship to the now-deleted `AmaSession`.

Add a new field to store the MetisLib session ID:
```python
metislib_ama_session_id = Column(Integer, nullable=True)
```

- [ ] **Step 3: Remove the relationship from IndieAuthor model**

In `/opt/l30/backend/app/models/indie_author.py`, remove the `ama_sessions` relationship that references the local `AmaSession` model.

- [ ] **Step 4: Delete local AMA files**

Delete these files:
- `/opt/l30/backend/app/models/ama_session.py`
- `/opt/l30/backend/app/services/ama_service.py`
- `/opt/l30/backend/app/api/v1/amas.py`
- `/opt/l30/backend/app/schemas/ama.py`

- [ ] **Step 5: Remove old AMA router registration**

Remove the old AMA router include from L30's router registration (the new `metislib_amas` router from Task 8 replaces it).

- [ ] **Step 6: Generate migration to drop tables**

```bash
cd /opt/l30 && docker compose exec backend alembic revision --autogenerate -m "drop local ama tables, add metislib_ama_session_id to events"
```

Review the migration — it should drop `ama_sessions`, `ama_questions`, `ama_question_upvotes` and add `metislib_ama_session_id` to `events`.

- [ ] **Step 7: Run migration**

```bash
cd /opt/l30 && docker compose exec backend alembic upgrade head
```

Expected: Tables dropped, column added.

- [ ] **Step 8: Verify L30 backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 3 && docker compose logs backend --tail=20
```

Expected: No import errors, server starts.

- [ ] **Step 9: Verify frontend builds**

```bash
cd /opt/l30 && docker compose exec frontend npm run build 2>&1 | tail -20
```

Expected: Build succeeds.

- [ ] **Step 10: Commit**

```bash
cd /opt/l30 && git add -A && git commit -m "refactor: drop local AMA tables, use MetisLib AMA module"
```

---

## Verification Checklist

After all tasks complete, verify end-to-end:

- [ ] **MetisLib AMA tables exist:** `docker compose exec database psql -U metislib -d metislib -c "\dt ama_*"`
- [ ] **MetisLib API responds:** `curl -s http://localhost:8803/api/v1/ama/sessions -H "Authorization: Bearer <api_key>" | jq .`
- [ ] **L30 proxy works:** `curl -s http://localhost:8081/api/v1/amas/sessions | jq .`
- [ ] **L30 frontend builds:** `docker compose exec frontend npm run build`
- [ ] **L30 local AMA tables gone:** `docker compose exec database psql -U l30 -d l30 -c "\dt ama_*"` should return empty
- [ ] **SSE endpoint responds:** `curl -N http://localhost:8081/api/v1/amas/sessions/1/stream` (should hang waiting for events with heartbeats every 30s)
