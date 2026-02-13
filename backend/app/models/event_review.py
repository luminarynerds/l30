"""Event Review Model for post-event feedback."""

from enum import Enum
from sqlalchemy import Column, DateTime, Integer, String, Text, CheckConstraint, ForeignKey
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ReviewModerationStatus(str, Enum):
    """Status of event review moderation."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class EventReview(Base):
    """
    Stores patron reviews/feedback for events they attended.
    Only allows reviews for past events the user registered for.
    Reviews require moderation before being displayed to other patrons.
    """

    __tablename__ = "event_reviews"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, nullable=False, index=True)
    patron_email = Column(String(255), nullable=False, index=True)
    rating = Column(Integer, nullable=False)  # 1-5 star rating
    comment = Column(Text, nullable=True)

    # Moderation fields
    moderation_status = Column(
        SQLEnum(ReviewModerationStatus, name="reviewmoderationstatus", create_type=False),
        default=ReviewModerationStatus.PENDING,
        nullable=False,
        index=True
    )
    moderated_by = Column(String(255), nullable=True)  # Email of staff member who moderated
    moderated_at = Column(DateTime(timezone=True), nullable=True)  # When moderation action was taken
    moderation_reason = Column(Text, nullable=True)  # Reason for rejection or notes

    # Content reporting/removal
    is_removed = Column(Integer, default=0, nullable=False)  # 1 if removed by staff, 0 otherwise
    removal_reason = Column(Text, nullable=True)  # Reason for removal
    removed_by = Column(String(255), nullable=True)  # Email of staff member who removed it
    removed_at = Column(DateTime(timezone=True), nullable=True)  # When removal action was taken

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    responses = relationship(
        "EventReviewResponse",
        back_populates="review",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="check_rating_range"),
        CheckConstraint("is_removed IN (0, 1)", name="check_is_removed_binary"),
    )
