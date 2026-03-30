from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from enum import Enum
from ...core.database import Base


class MeetingType(str, Enum):
    REGULAR = "regular"
    SPECIAL = "special"
    EMERGENCY = "emergency"
    COMMITTEE = "committee"
    WORKSHOP = "workshop"
    PUBLIC_HEARING = "public_hearing"


class BoardMeeting(Base):
    __tablename__ = "board_meetings"

    id = Column(Integer, primary_key=True, index=True)
    meeting_type = Column(String(30), nullable=False, default="regular", index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text)

    scheduled_date = Column(DateTime(timezone=True), nullable=False, index=True)
    start_time = Column(DateTime(timezone=True))
    end_time = Column(DateTime(timezone=True))
    location = Column(String(500))
    is_virtual = Column(Boolean, default=False)
    virtual_meeting_url = Column(String(1000))

    # Committee relationship
    committee_id = Column(Integer, ForeignKey("board_committees.id", ondelete="SET NULL"), nullable=True, index=True)

    is_cancelled = Column(Boolean, default=False)
    cancellation_reason = Column(Text)

    notice_status = Column(String(50), default="draft")
    notice_posted_at = Column(DateTime(timezone=True), nullable=True)
    public_comment_enabled = Column(Boolean, default=False)
    public_comment_instructions = Column(Text)
    accessibility_info = Column(Text)

    quorum_met = Column(Boolean)

    minutes_approved = Column(Boolean, default=False)
    minutes_approved_date = Column(DateTime(timezone=True))
    minutes_approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships - specify foreign_keys to avoid ambiguity
    committee = relationship("Committee", back_populates="meetings")
    documents = relationship("BoardDocument", back_populates="meeting", cascade="all, delete-orphan")
    agenda_items = relationship("AgendaItem", back_populates="meeting", cascade="all, delete-orphan")
    minutes = relationship("BoardMinutes", back_populates="meeting", uselist=False, cascade="all, delete-orphan")
    action_items = relationship("MeetingActionItem", foreign_keys="[MeetingActionItem.meeting_id]", back_populates="meeting", cascade="all, delete-orphan")
    attendance_records = relationship("MeetingAttendance", back_populates="meeting", cascade="all, delete-orphan")
    created_by = relationship("User", foreign_keys=[created_by_id])
    minutes_approved_by = relationship("User", foreign_keys=[minutes_approved_by_id])
