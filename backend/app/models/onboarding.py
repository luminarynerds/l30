"""Staff and Patron Onboarding models for Little Schitt Creek Library.

New staff orientation and patron registration processes.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class OnboardingType(str, enum.Enum):
    """Type of onboarding."""
    STAFF = "staff"
    VOLUNTEER = "volunteer"
    PATRON = "patron"


class OnboardingStatus(str, enum.Enum):
    """Onboarding progress status."""
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    DEFERRED = "deferred"


class OnboardingTask(Base, TimestampMixin):
    """Required onboarding tasks and checklist items."""
    __tablename__ = "onboarding_tasks"

    id = Column(Integer, primary_key=True, index=True)

    # Task definition
    task_name = Column(String(255), nullable=False)
    description = Column(Text)
    task_order = Column(Integer, default=0)
    is_required = Column(Boolean, default=True, nullable=False)

    # Type
    onboarding_type = Column(
        SQLEnum(OnboardingType, name='onboarding_type_enum', native_enum=False),
        nullable=False,
        index=True
    )

    # Duration estimate
    estimated_hours = Column(Integer, default=1)


class OnboardingRecord(Base, TimestampMixin):
    """Individual onboarding progress tracking."""
    __tablename__ = "onboarding_records"

    id = Column(Integer, primary_key=True, index=True)

    # User and type
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    onboarding_type = Column(
        SQLEnum(OnboardingType, name='onboarding_type_enum', native_enum=False),
        nullable=False
    )

    # Progress
    status = Column(
        SQLEnum(OnboardingStatus, name='onboarding_status_enum', native_enum=False),
        default=OnboardingStatus.NOT_STARTED,
        nullable=False
    )
    progress_percentage = Column(Integer, default=0)

    # Timing
    start_date = Column(DateTime(timezone=True), default=func.now())
    target_completion = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Supervisor
    supervisor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    supervisor = relationship("User", foreign_keys=[supervisor_id])
