from enum import Enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ...core.database import Base


class MinutesStatus(str, Enum):
    NOT_STARTED = "not_started"
    DRAFT = "draft"
    UNDER_REVIEW = "under_review"
    APPROVED = "approved"
    PUBLISHED = "published"


class BoardMinutes(Base):
    __tablename__ = "board_minutes"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(
        Integer,
        ForeignKey("board_meetings.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    status = Column(String(30), nullable=False, default="not_started", index=True)

    # Structured sections as JSON
    sections = Column(
        JSONB, default=list
    )  # [{"title": "Call to Order", "content": "...", "order": 1}]

    meeting_called_to_order_at = Column(DateTime(timezone=True))
    meeting_adjourned_at = Column(DateTime(timezone=True))

    # Attendance in minutes
    members_present = Column(
        JSONB, default=list
    )  # [{"id": 1, "name": "John", "title": "President"}]
    members_absent = Column(JSONB, default=list)
    members_excused = Column(JSONB, default=list)
    guests_present = Column(JSONB, default=list)

    quorum_met = Column(Boolean)
    quorum_count = Column(String(50))  # e.g., "5 of 7 members present"

    # Approval tracking
    approved = Column(Boolean, default=False)
    approved_at = Column(DateTime(timezone=True))
    approved_by_id = Column(Integer, ForeignKey("users.id"))
    approval_vote_result = Column(String(200))  # e.g., "Approved 7-0"

    # Public/redacted publication fields
    public_notes = Column(Text)
    published_at = Column(DateTime(timezone=True))
    published_by_id = Column(Integer, ForeignKey("users.id"))

    # Recording info
    recording_url = Column(String(1000))
    recording_duration_minutes = Column(String(50))

    notes = Column(Text)

    # Metadata
    prepared_by_id = Column(Integer, ForeignKey("users.id"))
    prepared_at = Column(DateTime(timezone=True))

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    meeting = relationship("BoardMeeting", back_populates="minutes")
    approved_by = relationship("User", foreign_keys=[approved_by_id])
    published_by = relationship("User", foreign_keys=[published_by_id])
    prepared_by = relationship("User", foreign_keys=[prepared_by_id])
    created_by = relationship("User", foreign_keys=[created_by_id])
