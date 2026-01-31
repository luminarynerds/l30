from enum import Enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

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

    is_cancelled = Column(Boolean, default=False)
    cancellation_reason = Column(Text)

    quorum_met = Column(Boolean)

    minutes_approved = Column(Boolean, default=False)
    minutes_approved_date = Column(DateTime(timezone=True))
    minutes_approved_by_id = Column(Integer, ForeignKey("users.id"))

    agenda_published_at = Column(DateTime(timezone=True))
    agenda_published_by_id = Column(Integer, ForeignKey("users.id"))

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships - specify foreign_keys to avoid ambiguity
    documents = relationship(
        "BoardDocument", back_populates="meeting", cascade="all, delete-orphan"
    )
    agenda_items = relationship(
        "AgendaItem", back_populates="meeting", cascade="all, delete-orphan"
    )
    minutes = relationship(
        "BoardMinutes",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan",
    )
    action_items = relationship(
        "MeetingActionItem",
        foreign_keys="[MeetingActionItem.meeting_id]",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
    attendance_records = relationship(
        "MeetingAttendance", back_populates="meeting", cascade="all, delete-orphan"
    )
    created_by = relationship("User", foreign_keys=[created_by_id])
    minutes_approved_by = relationship("User", foreign_keys=[minutes_approved_by_id])
    agenda_published_by = relationship("User", foreign_keys=[agenda_published_by_id])
