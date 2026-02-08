"""
Patron Communication Models

Models for staff-patron communication:
- PatronNote: Staff notes on patron accounts (internal use only)
- PatronMessage: History of messages sent to patrons
"""
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class NoteCategory(str, Enum):
    """Categories for staff notes on patron accounts"""

    GENERAL = "general"
    ACCOMMODATION_NEEDS = "accommodation_needs"
    INCIDENT = "incident"
    FOLLOW_UP = "follow_up"
    OTHER = "other"


class MessageType(str, Enum):
    """Types of messages that can be sent to patrons"""

    OVERDUE_NOTICE = "overdue_notice"
    HOLD_READY = "hold_ready"
    FINE_REMINDER = "fine_reminder"
    ACCOUNT_BLOCKED = "account_blocked"
    WELCOME_NEW_PATRON = "welcome_new_patron"
    CUSTOM = "custom"


class MessageChannel(str, Enum):
    """Communication channels for patron messages"""

    EMAIL = "email"
    SMS = "sms"


class PatronNote(Base):
    """
    Staff-only notes on patron accounts.

    These notes are visible only to staff members and are used for
    internal communication about patron accounts, accommodation needs,
    incidents, and follow-ups.
    """

    __tablename__ = "patron_notes"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    category = Column(
        SQLEnum(NoteCategory, name="notecategory", create_type=False),
        default=NoteCategory.GENERAL,
        nullable=False,
        index=True,
    )

    content = Column(Text, nullable=False)

    # Soft delete support
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id], backref="patron_notes")
    author = relationship("User", foreign_keys=[author_id])
    deleted_by = relationship("User", foreign_keys=[deleted_by_id])


class PatronMessage(Base):
    """
    History of messages sent to patrons.

    Tracks all communications (email, SMS) sent to patrons by staff,
    including template-based messages and custom messages.
    """

    __tablename__ = "patron_messages"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    message_type = Column(
        SQLEnum(MessageType, name="messagetype", create_type=False),
        default=MessageType.CUSTOM,
        nullable=False,
        index=True,
    )

    channel = Column(
        SQLEnum(MessageChannel, name="messagechannel", create_type=False),
        default=MessageChannel.EMAIL,
        nullable=False,
    )

    # Message content
    subject = Column(String(500), nullable=False)
    body = Column(Text, nullable=False)

    # Recipient info (stored at send time for historical accuracy)
    recipient_email = Column(String(255), nullable=True)
    recipient_phone = Column(String(20), nullable=True)

    # Status tracking
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    delivered = Column(Boolean, default=True, nullable=False)
    delivery_error = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id], backref="patron_messages")
    sender = relationship("User", foreign_keys=[sender_id])
