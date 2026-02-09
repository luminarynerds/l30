"""End-of-Shift Checklist Models"""
from enum import Enum
from app.models.mixins import TimestampMixin
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import relationship
from ..core.database import Base

class ShiftChecklistItemType(str, Enum):
    WRAP_UP = "wrap_up"
    HAND_OFF = "hand_off"
    MENTAL_TRANSITION = "mental_transition"

class ChecklistItemStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    SKIPPED = "skipped"

class ShiftChecklistSession(Base):
    __tablename__ = "shift_checklist_sessions"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    staff_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    shift_date = Column(DateTime, nullable=False, index=True)
    items_completed = Column(Integer, default=0)
    total_items = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now(), server_default=func.now())
    # Note: organization_id FK exists but no Organization model defined yet
    staff = relationship("User")

class DailyWin(Base):
    __tablename__ = "daily_wins"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    staff_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    win_description = Column(Text, nullable=False)
    win_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    is_public = Column(Boolean, default=False)
    # Note: organization_id FK exists but no Organization model defined yet
    staff = relationship("User")
