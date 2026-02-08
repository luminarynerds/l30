"""Threat Response models for Little Schitt Creek Library.

Security threat reporting and incident response management.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class ThreatLevel(str, enum.Enum):
    """Severity level of threat."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ThreatType(str, enum.Enum):
    """Category of security threat."""
    VERBAL_THREAT = "verbal_threat"
    PHYSICAL_THREAT = "physical_threat"
    WEAPON = "weapon"
    HARASSMENT = "harassment"
    SUSPICIOUS_ACTIVITY = "suspicious_activity"
    CYBER_THREAT = "cyber_threat"
    OTHER = "other"


class ThreatIncident(Base, TimestampMixin):
    """Security threat incidents and responses."""
    __tablename__ = "threat_incidents"

    id = Column(Integer, primary_key=True, index=True)

    # Incident classification
    threat_type = Column(
        SQLEnum(ThreatType, name='threat_type_enum', native_enum=False),
        nullable=False
    )
    threat_level = Column(
        SQLEnum(ThreatLevel, name='threat_level_enum', native_enum=False),
        nullable=False,
        index=True
    )

    # Incident details
    description = Column(Text, nullable=False)
    location = Column(String(255), nullable=False)
    reported_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    incident_date = Column(DateTime(timezone=True), nullable=False, default=func.now())

    # Involved parties
    person_name = Column(String(255), nullable=True)
    person_description = Column(Text, nullable=True)
    patron_involved = Column(Boolean, default=False)

    # Response
    responded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    response_notes = Column(Text)
    police_notified = Column(Boolean, default=False)
    police_report_number = Column(String(50), nullable=True)

    # Resolution
    is_resolved = Column(Boolean, default=False, index=True)
    resolution_date = Column(DateTime(timezone=True), nullable=True)
    resolution_notes = Column(Text)

    # Follow-up
    follow_up_required = Column(Boolean, default=False)
    follow_up_date = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    reported_by = relationship("User", foreign_keys=[reported_by_id])
    responded_by = relationship("User", foreign_keys=[responded_by_id])
