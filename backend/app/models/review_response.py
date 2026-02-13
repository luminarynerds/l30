"""Review Response Models for authors and staff to respond to reviews.

Supports responses on:
- Event reviews (EventReviewResponse)
- Cannabis strain reviews (StrainReviewResponse)
- Indie ebook reviews (IndieEbookReviewResponse)

Only the original reviewer's author/creator or library staff can create responses.
Responses are moderated before display.
"""

from enum import Enum
from sqlalchemy import Column, DateTime, Integer, String, Text, Boolean, ForeignKey, CheckConstraint
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ResponseModerationStatus(str, Enum):
    """Status of review response moderation."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class EventReviewResponse(Base):
    """
    Author or staff response to an event review.

    Only the event author or library staff can create responses.
    Responses require moderation before being displayed.
    """

    __tablename__ = "event_review_responses"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("event_reviews.id", ondelete="CASCADE"),
                      nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"),
                      nullable=False, index=True)

    # Response content
    content = Column(Text, nullable=False)

    # Author information (cached for display)
    author_name = Column(String(255), nullable=True)
    author_email = Column(String(255), nullable=True)
    is_staff_response = Column(Boolean, default=False, nullable=False)

    # Moderation fields
    moderation_status = Column(
        SQLEnum(ResponseModerationStatus, name="responsemoderationstatus", create_type=False),
        default=ResponseModerationStatus.PENDING,
        nullable=False,
        index=True
    )
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_reason = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    review = relationship("EventReview", back_populates="responses")
    author = relationship("User", foreign_keys=[author_id])
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])


class StrainReviewResponse(Base):
    """
    Author or staff response to a cannabis strain review.

    Only the strain author (or cannabis education staff) or library staff can create responses.
    Responses require moderation before being displayed.
    """

    __tablename__ = "strain_review_responses"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("strain_reviews.id", ondelete="CASCADE"),
                      nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"),
                      nullable=False, index=True)

    # Response content
    content = Column(Text, nullable=False)

    # Author information (cached for display)
    author_name = Column(String(255), nullable=True)
    author_email = Column(String(255), nullable=True)
    is_staff_response = Column(Boolean, default=False, nullable=False)

    # Moderation fields
    moderation_status = Column(
        SQLEnum(ResponseModerationStatus, name="responsemoderationstatus", create_type=False),
        default=ResponseModerationStatus.PENDING,
        nullable=False,
        index=True
    )
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_reason = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    review = relationship("StrainReview", backref="responses")
    author = relationship("User", foreign_keys=[author_id])
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])


class IndieEbookReviewResponse(Base):
    """
    Author or staff response to an indie ebook review.

    Only the ebook's author or library staff can create responses.
    Responses require moderation before being displayed.
    """

    __tablename__ = "indie_ebook_review_responses"

    id = Column(Integer, primary_key=True, index=True)
    borrow_id = Column(Integer, ForeignKey("indie_ebook_borrows.id", ondelete="CASCADE"),
                      nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"),
                      nullable=False, index=True)

    # Response content
    content = Column(Text, nullable=False)

    # Author information (cached for display)
    author_name = Column(String(255), nullable=True)
    author_email = Column(String(255), nullable=True)
    is_staff_response = Column(Boolean, default=False, nullable=False)

    # Moderation fields
    moderation_status = Column(
        SQLEnum(ResponseModerationStatus, name="responsemoderationstatus", create_type=False),
        default=ResponseModerationStatus.PENDING,
        nullable=False,
        index=True
    )
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_reason = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    borrow = relationship("IndieEbookBorrow", backref="responses")
    author = relationship("User", foreign_keys=[author_id])
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])
