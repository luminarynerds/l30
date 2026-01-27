"""
Patron Notification Models

Manages patron notification preferences, templates, queue, and history.
Supports email notifications for circulation events.
"""
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, JSON
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class NotificationType(str, Enum):
    """Types of notifications sent to patrons"""

    CHECKOUT_RECEIPT = "checkout_receipt"
    DUE_DATE_REMINDER = "due_date_reminder"
    OVERDUE_NOTICE = "overdue_notice"
    HOLD_READY = "hold_ready"
    HOLD_EXPIRING = "hold_expiring"
    HOLD_CANCELLED = "hold_cancelled"
    FINE_NOTICE = "fine_notice"
    ACCOUNT_LOCKED = "account_locked"


class NotificationStatus(str, Enum):
    """Status of a notification in the queue"""

    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"
    CANCELLED = "cancelled"


class NotificationPreferences(Base):
    """Patron notification preferences"""

    __tablename__ = "notification_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )

    # Email notification preferences (default all enabled)
    email_checkout_receipt = Column(Boolean, default=True, nullable=False)
    email_due_date_reminder = Column(Boolean, default=True, nullable=False)
    email_overdue_notice = Column(Boolean, default=True, nullable=False)
    email_hold_ready = Column(Boolean, default=True, nullable=False)
    email_hold_expiring = Column(Boolean, default=True, nullable=False)
    email_hold_cancelled = Column(Boolean, default=False, nullable=False)
    email_fine_notice = Column(Boolean, default=True, nullable=False)

    # Reminder timing (days before due date)
    due_date_reminder_days = Column(Integer, default=2, nullable=False)
    hold_expiring_reminder_days = Column(Integer, default=2, nullable=False)

    # Overdue notice escalation (send notices at these day intervals)
    overdue_notice_intervals = Column(
        JSON, default=[1, 7, 14], nullable=False
    )  # Days after due date

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User")


class NotificationQueue(Base):
    """Queue of notifications to be sent"""

    __tablename__ = "notification_queue"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    notification_type = Column(
        SQLEnum(NotificationType, name="notificationtype", create_type=False),
        nullable=False,
        index=True,
    )

    status = Column(
        SQLEnum(NotificationStatus, name="notificationstatus", create_type=False),
        default=NotificationStatus.PENDING,
        nullable=False,
        index=True,
    )

    # Email details
    recipient_email = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    html_body = Column(Text, nullable=False)

    # Context data (JSON for flexibility)
    context_data = Column(JSON, nullable=True)

    # Tracking
    scheduled_for = Column(
        DateTime(timezone=True), nullable=False, index=True
    )  # When to send
    sent_at = Column(DateTime(timezone=True), nullable=True)
    failed_at = Column(DateTime(timezone=True), nullable=True)
    failure_reason = Column(Text, nullable=True)
    retry_count = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User")


class NotificationHistory(Base):
    """Historical record of sent notifications"""

    __tablename__ = "notification_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    notification_type = Column(
        SQLEnum(NotificationType, name="notificationtype", create_type=False),
        nullable=False,
        index=True,
    )

    recipient_email = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    context_data = Column(JSON, nullable=True)

    sent_at = Column(DateTime(timezone=True), nullable=False, index=True)
    success = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User")
