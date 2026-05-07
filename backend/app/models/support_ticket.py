# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Support Ticket Model
Manages support tickets and escalations from guides and support requests
"""

from enum import Enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, Enum as SQLEnum
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship

from ..core.database import Base


class SupportTicketStatus(str, Enum):
    """Status of a support ticket"""

    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class SupportTicketContactMethod(str, Enum):
    """How the patron prefers to be contacted"""

    EMAIL = "email"
    PHONE = "phone"
    VISIT = "visit"


class SupportTicket(Base):
    """Support ticket from escalation modal or general support requests"""

    __tablename__ = "support_tickets"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)

    # Ticket identification
    ticket_number = Column(String(50), unique=True, index=True, nullable=False)

    # Patron information
    name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(20), nullable=True)

    # Guide/context information
    guide_title = Column(String(255), nullable=True)
    step_number = Column(Integer, nullable=True)
    total_steps = Column(Integer, nullable=True)

    # Issue details
    issue_description = Column(Text, nullable=False)

    # Contact preference
    contact_method = Column(SQLEnum(SupportTicketContactMethod, values_callable=lambda x: [e.value for e in x]), nullable=False)

    # Status tracking
    status = Column(SQLEnum(SupportTicketStatus, values_callable=lambda x: [e.value for e in x]), default=SupportTicketStatus.OPEN, index=True)

    # Timestamps
    submitted_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Optional staff assignment and notes
    assigned_to_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    internal_notes = Column(Text, nullable=True)

    def __repr__(self) -> str:
        return f"<SupportTicket(id={self.id}, ticket_number={self.ticket_number}, status={self.status})>"
