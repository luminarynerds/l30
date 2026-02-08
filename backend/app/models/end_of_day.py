"""End of Day models for Little Schitt Creek Library.

Daily close-out procedures, financial reconciliation, and reporting.
"""

import enum
from datetime import datetime, date
from decimal import Decimal
from sqlalchemy import Column, Integer, String, Text, DateTime, Date, Boolean, Numeric, Enum as SQLEnum, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class EODStatus(str, enum.Enum):
    """End of day closure status."""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"


class EndOfDayLog(Base, TimestampMixin):
    """Daily financial and operational close-out."""
    __tablename__ = "end_of_day_logs"

    id = Column(Integer, primary_key=True, index=True)

    # Timing
    business_date = Column(Date, nullable=False, unique=True, index=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(
        SQLEnum(EODStatus, name='eod_status_enum', native_enum=False),
        default=EODStatus.PENDING,
        nullable=False
    )

    # Financial reconciliation
    total_transactions = Column(Integer, default=0)
    total_revenue = Column(Numeric(12, 2), default=Decimal('0.00'))
    total_fines_collected = Column(Numeric(12, 2), default=Decimal('0.00'))
    total_refunds = Column(Numeric(12, 2), default=Decimal('0.00'))
    discrepancies = Column(Numeric(12, 2), default=Decimal('0.00'))

    # Operational counts
    items_checked_out = Column(Integer, default=0)
    items_returned = Column(Integer, default=0)
    holds_placed = Column(Integer, default=0)
    new_patrons = Column(Integer, default=0)

    # Status tracking
    completed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text)
    discrepancy_notes = Column(Text)

    # Relationships
    completed_by = relationship("User", foreign_keys=[completed_by_id])
