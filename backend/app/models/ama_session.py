"""Author AMA (Ask Me Anything) session models."""

from enum import Enum
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, Enum as SQLEnum, UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..core.database import Base
from .mixins import TimestampMixin


class AmaSessionStatus(str, Enum):
    UPCOMING = "upcoming"
    LIVE = "live"
    GRACE_PERIOD = "grace_period"
    ARCHIVED = "archived"


class QuestionModerationStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class AmaSession(Base, TimestampMixin):
    __tablename__ = "ama_sessions"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, unique=True)
    status = Column(
        SQLEnum(
            AmaSessionStatus,
            name="amasessionstatus",
            create_type=False,
            values_callable=lambda e: [member.value for member in e],
        ),
        nullable=False,
        default=AmaSessionStatus.UPCOMING,
    )

    # Author — either an indie author or a guest
    indie_author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True)
    guest_author_name = Column(String(255), nullable=True)
    guest_author_bio = Column(Text, nullable=True)
    guest_author_photo_url = Column(String(500), nullable=True)

    # Guest author token-based access
    guest_author_token = Column(String(255), nullable=True, unique=True)
    guest_author_token_expires_at = Column(DateTime(timezone=True), nullable=True)

    # Grace period config
    grace_period_hours = Column(Integer, nullable=False, default=48)
    grace_period_ends_at = Column(DateTime(timezone=True), nullable=True)

    # Staff who created this AMA
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Denormalized counts
    total_questions = Column(Integer, nullable=False, default=0)
    total_answered = Column(Integer, nullable=False, default=0)

    # Relationships
    event = relationship("Event", back_populates="ama_session", lazy="selectin")
    indie_author = relationship("IndieAuthor", back_populates="ama_sessions", lazy="selectin")
    created_by = relationship("User", foreign_keys=[created_by_id], lazy="selectin")
    questions = relationship("AmaQuestion", back_populates="ama_session", cascade="all, delete-orphan", lazy="selectin")


class AmaQuestion(Base, TimestampMixin):
    __tablename__ = "ama_questions"

    id = Column(Integer, primary_key=True, index=True)
    ama_session_id = Column(Integer, ForeignKey("ama_sessions.id", ondelete="CASCADE"), nullable=False)
    asked_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    question_text = Column(Text, nullable=False)

    # Moderation
    moderation_status = Column(
        SQLEnum(
            QuestionModerationStatus,
            name="questionmoderationstatus",
            create_type=False,
            values_callable=lambda e: [member.value for member in e],
        ),
        nullable=False,
        default=QuestionModerationStatus.PENDING,
    )
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_reason = Column(String(500), nullable=True)

    # Author's answer
    answer_text = Column(Text, nullable=True)
    answered_at = Column(DateTime(timezone=True), nullable=True)

    # Display
    upvote_count = Column(Integer, nullable=False, default=0)
    display_order = Column(Integer, nullable=True)
    is_featured = Column(Boolean, nullable=False, default=False)

    # Relationships
    ama_session = relationship("AmaSession", back_populates="questions")
    asked_by = relationship("User", foreign_keys=[asked_by_id], lazy="selectin")
    moderated_by = relationship("User", foreign_keys=[moderated_by_id], lazy="selectin")
    upvotes = relationship("AmaQuestionUpvote", back_populates="question", cascade="all, delete-orphan")


class AmaQuestionUpvote(Base):
    __tablename__ = "ama_question_upvotes"
    __table_args__ = (
        UniqueConstraint("question_id", "user_id", name="uq_ama_question_upvote"),
    )

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("ama_questions.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    question = relationship("AmaQuestion", back_populates="upvotes")
    user = relationship("User", lazy="selectin")
