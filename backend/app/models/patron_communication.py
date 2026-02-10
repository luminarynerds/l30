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


class NotePriority(str, Enum):
    """Priority levels for staff notes"""

    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"
    URGENT = "urgent"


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

    priority = Column(
        SQLEnum(NotePriority, name="notepriority", create_type=False),
        default=NotePriority.NORMAL,
        nullable=False,
    )

    content = Column(Text, nullable=False)

    # Branch sharing
    is_branch_shared = Column(Boolean, default=False, nullable=False)
    visible_to_branch_ids = Column(String(500), nullable=True)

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


class NoteAudit(Base):
    """Audit trail for changes to patron notes."""

    __tablename__ = "note_audits"

    id = Column(Integer, primary_key=True, index=True)
    note_id = Column(
        Integer, ForeignKey("patron_notes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    action = Column(String(50), nullable=False)  # created, updated, deleted
    changed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Change tracking
    previous_content = Column(Text, nullable=True)
    new_content = Column(Text, nullable=True)
    previous_priority = Column(String(50), nullable=True)
    new_priority = Column(String(50), nullable=True)
    previous_category = Column(String(50), nullable=True)
    new_category = Column(String(50), nullable=True)
    change_reason = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    note = relationship("PatronNote", backref="audits")
    changed_by = relationship("User", foreign_keys=[changed_by_id])


class NoteTemplate(Base):
    """Reusable templates for common staff notes."""

    __tablename__ = "note_templates"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    content_template = Column(Text, nullable=False)

    category = Column(
        SQLEnum(NoteCategory, name="notetemplate_notecategory", create_type=False),
        default=NoteCategory.GENERAL,
        nullable=False,
    )
    priority = Column(
        SQLEnum(NotePriority, name="notetemplate_notepriority", create_type=False),
        default=NotePriority.NORMAL,
        nullable=False,
    )

    usage_count = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    last_used_at = Column(DateTime(timezone=True), nullable=True)

    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])


class PatronPreference(Base):
    """Accessibility and handling preferences for patrons."""

    __tablename__ = "patron_preferences"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )

    # Accessibility preferences
    prefers_large_print = Column(Boolean, default=False, nullable=False)
    prefers_audio_format = Column(Boolean, default=False, nullable=False)
    prefers_braille = Column(Boolean, default=False, nullable=False)

    # Handling preferences
    handle_fragile_items_with_care = Column(Boolean, default=False, nullable=False)
    limited_mobility_assistance_needed = Column(Boolean, default=False, nullable=False)
    needs_extra_time_checkout = Column(Boolean, default=False, nullable=False)

    preference_notes = Column(Text, nullable=True)

    set_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id], backref="patron_preferences")
    set_by = relationship("User", foreign_keys=[set_by_id])
