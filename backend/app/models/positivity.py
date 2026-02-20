"""
Staff Positivity Hub Models
Tracks positive patron interactions and staff celebrations
"""
from enum import Enum
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
from app.models.mixins import TimestampMixin


class PositivityEntryType(str, Enum):
    """Types of positivity entries"""
    FEEDBACK = "feedback"
    WIN = "win"
    PROGRAM = "program"
    THANK_YOU = "thank-you"
    COMPLIMENT = "compliment"
    STORY = "story"
    APPRECIATION = "appreciation"


class PositivityEntry(Base, TimestampMixin):
    """A positivity entry logged by staff for morale tracking"""
    __tablename__ = "positivity_entries"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    entry_type = Column(String(50), nullable=False, index=True)
    text = Column(Text, nullable=False)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])

    # Indexes for common queries
    __table_args__ = (
        Index("ix_positivity_entries_org_created", "organization_id", "created_at"),
        Index("ix_positivity_entries_user_created", "user_id", "created_at"),
    )
