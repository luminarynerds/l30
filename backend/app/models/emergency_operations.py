"""Emergency Operations models for Little Schitt Creek Library.

Handles emergency procedures, facility closures, and crisis management.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class EmergencyType(str, enum.Enum):
    """Types of emergency events."""
    WEATHER = "weather"
    NATURAL_DISASTER = "natural_disaster"
    SECURITY = "security"
    UTILITY_FAILURE = "utility_failure"
    PANDEMIC = "pandemic"
    OTHER = "other"


class EmergencySeverity(str, enum.Enum):
    """Severity levels for emergency events."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class EmergencyOperation(Base, TimestampMixin):
    """Emergency event and facility closure tracking."""
    __tablename__ = "emergency_operations"

    id = Column(Integer, primary_key=True, index=True)

    # Event details
    event_type = Column(
        SQLEnum(EmergencyType, name='emergency_type_enum', native_enum=False),
        nullable=False,
        index=True
    )
    severity = Column(
        SQLEnum(EmergencySeverity, name='emergency_severity_enum', native_enum=False),
        nullable=False
    )
    title = Column(String(255), nullable=False)
    description = Column(Text)

    # Timing
    activated_at = Column(DateTime(timezone=True), nullable=False, default=func.now())
    deactivated_at = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False, index=True)

    # Scope
    affects_all_branches = Column(Boolean, default=False, nullable=False)
    affected_branches = Column(String(500), nullable=True)  # JSON array as string

    # Response
    activation_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    deactivation_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    response_notes = Column(Text)

    # Relationships
    activated_by = relationship("User", foreign_keys=[activation_by_id])
    deactivated_by = relationship("User", foreign_keys=[deactivation_by_id])
