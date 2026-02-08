"""Public Records Request models for Little Schitt Creek Library.

FOIA and public records request handling and compliance tracking.
"""

import enum
from datetime import datetime, timedelta
from sqlalchemy import Column, Integer, String, Text, DateTime, Date, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class RequestStatus(str, enum.Enum):
    """Public records request status."""
    RECEIVED = "received"
    ACKNOWLEDGED = "acknowledged"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    DENIED = "denied"
    APPEALED = "appealed"


class RequestType(str, enum.Enum):
    """Type of records request."""
    FOIA = "foia"
    FINANCIAL = "financial"
    PERSONNEL = "personnel"
    MEETING_MINUTES = "meeting_minutes"
    CONTRACTS = "contracts"
    OTHER = "other"


class PublicRecordsRequest(Base, TimestampMixin):
    """Public records and FOIA request tracking."""
    __tablename__ = "public_records_requests"

    id = Column(Integer, primary_key=True, index=True)

    # Request details
    request_type = Column(
        SQLEnum(RequestType, name='request_type_enum', native_enum=False),
        nullable=False
    )
    status = Column(
        SQLEnum(RequestStatus, name='request_status_enum', native_enum=False),
        default=RequestStatus.RECEIVED,
        nullable=False,
        index=True
    )

    # Requester information
    requester_name = Column(String(255), nullable=False)
    requester_email = Column(String(255), nullable=True)
    requester_phone = Column(String(20), nullable=True)
    organization = Column(String(255), nullable=True)

    # Request details
    description = Column(Text, nullable=False)
    date_received = Column(Date, nullable=False, default=func.now)
    date_due = Column(Date, nullable=False)  # Legal deadline

    # Processing
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    processing_notes = Column(Text)
    denial_reason = Column(Text, nullable=True)

    # Response
    date_completed = Column(Date, nullable=True)
    records_provided = Column(Boolean, default=False)
    appeal_filed = Column(Boolean, default=False)

    # Relationships
    assigned_to = relationship("User", foreign_keys=[assigned_to_id])
