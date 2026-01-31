"""Event Review Model for post-event feedback."""

from sqlalchemy import Column, DateTime, Integer, String, Text, CheckConstraint
from sqlalchemy.sql import func

from ..core.database import Base


class EventReview(Base):
    """
    Stores patron reviews/feedback for events they attended.
    Only allows reviews for past events the user registered for.
    """

    __tablename__ = "event_reviews"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, nullable=False, index=True)
    patron_email = Column(String(255), nullable=False, index=True)
    rating = Column(Integer, nullable=False)  # 1-5 star rating
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="check_rating_range"),
    )
