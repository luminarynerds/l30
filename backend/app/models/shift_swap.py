"""Shift Swap models for Little Schitt Creek Library.

Staff shift exchange and swap requests management.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Date, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class ShiftSwapStatus(str, enum.Enum):
    """Status of shift swap request."""
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


class ShiftSwapRequest(Base, TimestampMixin):
    """Staff shift swap and exchange requests."""
    __tablename__ = "shift_swap_requests"

    id = Column(Integer, primary_key=True, index=True)

    # Employees involved
    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    target_employee_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Shift details
    shift_date = Column(Date, nullable=False)
    shift_start_time = Column(String(10), nullable=False)  # HH:MM format
    shift_end_time = Column(String(10), nullable=False)    # HH:MM format

    # Swap details
    swap_with_date = Column(Date, nullable=True)
    swap_shift_start = Column(String(10), nullable=True)
    swap_shift_end = Column(String(10), nullable=True)

    # Status and approval
    status = Column(
        SQLEnum(ShiftSwapStatus, name='shift_swap_status_enum', native_enum=False),
        default=ShiftSwapStatus.PENDING,
        nullable=False,
        index=True
    )
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approval_date = Column(DateTime(timezone=True), nullable=True)

    # Notes
    reason = Column(Text)
    admin_notes = Column(Text)

    # Relationships
    requester = relationship("User", foreign_keys=[requester_id])
    target_employee = relationship("User", foreign_keys=[target_employee_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
