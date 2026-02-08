"""Fair Scheduling models for Little Schitt Creek Library.

Staff scheduling fairness tracking and analytics.
"""

from datetime import datetime, date
from sqlalchemy import Column, Integer, String, Text, DateTime, Date, Boolean, Float, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class ScheduleFairnessMetric(Base, TimestampMixin):
    """Staff scheduling fairness metrics and tracking."""
    __tablename__ = "schedule_fairness_metrics"

    id = Column(Integer, primary_key=True, index=True)

    # User reference
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    # Time period
    period_start_date = Column(Date, nullable=False)
    period_end_date = Column(Date, nullable=False)

    # Scheduling metrics
    total_hours_assigned = Column(Float, default=0.0)
    average_hours_per_week = Column(Float, default=0.0)
    total_shifts_assigned = Column(Integer, default=0)
    preferred_shifts_granted = Column(Integer, default=0)
    off_requests_granted = Column(Integer, default=0)
    fairness_score = Column(Float, default=0.0)  # 0-100

    # Equality measures
    weekend_shifts = Column(Integer, default=0)
    evening_shifts = Column(Integer, default=0)
    morning_shifts = Column(Integer, default=0)
    consecutive_days_worked = Column(Integer, default=0)

    # Notes
    notes = Column(Text)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
