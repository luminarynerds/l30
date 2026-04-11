"""
Audit Log Model for tracking admin actions on users and system-wide events.

This module provides comprehensive audit logging for:
- Administrative actions on user accounts
- Privacy setting changes
- Circulation operations
- Board and governance actions
- Legal and compliance events
- Content moderation
"""

from enum import Enum
from typing import Optional

from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class AuditAction(str, Enum):
    """Types of actions that can be logged in the audit trail."""
    # User account management
    CREATE_USER = "CREATE_USER"
    UPDATE_USER = "UPDATE_USER"
    DELETE_USER = "DELETE_USER"
    REVERT_USER_UPDATE = "REVERT_USER_UPDATE"
    LOCK_USER = "LOCK_USER"
    UNLOCK_USER = "UNLOCK_USER"
    ACTIVATE_USER = "ACTIVATE_USER"
    DEACTIVATE_USER = "DEACTIVATE_USER"
    RESET_PASSWORD = "RESET_PASSWORD"
    CHANGE_ROLE = "CHANGE_ROLE"
    LOGOUT = "LOGOUT"

    # Bulk operations
    BULK_LOCK = "BULK_LOCK"
    BULK_UNLOCK = "BULK_UNLOCK"
    BULK_ACTIVATE = "BULK_ACTIVATE"
    BULK_DEACTIVATE = "BULK_DEACTIVATE"
    BULK_DELETE = "BULK_DELETE"

    # Revert operations
    REVERT_LOCK_USER = "REVERT_LOCK_USER"
    REVERT_UNLOCK_USER = "REVERT_UNLOCK_USER"
    REVERT_FINE_WAIVE = "REVERT_FINE_WAIVE"
    REVERT_PRIVACY_CHANGE = "REVERT_PRIVACY_CHANGE"
    REVERT_PATRON_MERGE = "REVERT_PATRON_MERGE"

    # GDPR-related deletion actions
    GDPR_DELETION_REQUESTED = "GDPR_DELETION_REQUESTED"
    GDPR_DELETION_CANCELLED = "GDPR_DELETION_CANCELLED"
    GDPR_DELETION_COMPLETED = "GDPR_DELETION_COMPLETED"
    GDPR_DATA_EXPORTED = "GDPR_DATA_EXPORTED"
    STAFF_INITIATED_DELETION = "STAFF_INITIATED_DELETION"

    # Age-based automatic transitions
    CHILD_TO_ADULT_TRANSITION = "CHILD_TO_ADULT_TRANSITION"

    # Patron account operations
    PATRON_MERGE = "PATRON_MERGE"
    PATRON_RESTORATION = "PATRON_RESTORATION"
    PATRON_RESTORE = "PATRON_RESTORE"
    PATRON_SUSPENSION_REVERSED = "PATRON_SUSPENSION_REVERSED"

    # Circulation operations
    CIRCULATION_UNDO_CHECKOUT = "CIRCULATION_UNDO_CHECKOUT"
    CIRCULATION_UNDO_HOLD = "CIRCULATION_UNDO_HOLD"
    CIRCULATION_UNDO_RENEWAL = "CIRCULATION_UNDO_RENEWAL"
    CIRCULATION_REVERSE_RETURN = "CIRCULATION_REVERSE_RETURN"
    CIRCULATION_REVERT_ITEM_STATUS = "CIRCULATION_REVERT_ITEM_STATUS"

    # Fine operations
    FEE_ESTIMATED = "FEE_ESTIMATED"
    FEE_PAID = "FEE_PAID"
    FEE_WAIVED = "FEE_WAIVED"
    FINE_PAYMENT_REVERSED = "FINE_PAYMENT_REVERSED"
    CHECK_BOUNCED = "CHECK_BOUNCED"
    CHECK_CLEARED = "CHECK_CLEARED"

    # Card operations
    CARD_REPORTED_STOLEN = "CARD_REPORTED_STOLEN"
    CARD_REPLACED = "CARD_REPLACED"

    # Fraud detection alerts
    WAIVER_FREQUENCY_ALERT = "WAIVER_FREQUENCY_ALERT"
    CLAIMS_RETURNED_ESCALATION = "CLAIMS_RETURNED_ESCALATION"

    # Loan operations
    EXTENSION_GRANTED = "EXTENSION_GRANTED"

    # Privacy settings
    PRIVACY_SETTING_CHANGED = "PRIVACY_SETTING_CHANGED"
    PRIVACY_CHANGE_FAVORITES = "PRIVACY_CHANGE_FAVORITES"
    PRIVACY_CHANGE_READING_LIST = "PRIVACY_CHANGE_READING_LIST"
    PRIVACY_CHANGE_STRAIN_LIST = "PRIVACY_CHANGE_STRAIN_LIST"  # legacy: cannabis module removed, kept for historical audit records
    PRIVACY_CHANGE_GENERIC = "PRIVACY_CHANGE_GENERIC"

    # Content management
    CONTENT_FLAGGED = "CONTENT_FLAGGED"
    CONTENT_MODERATED = "CONTENT_MODERATED"
    CONTENT_REMOVED = "CONTENT_REMOVED"

    # Board and governance
    BOARD_MEMBER_CREATED = "BOARD_MEMBER_CREATED"
    COMMITTEE_CREATED = "COMMITTEE_CREATED"
    MEETING_CREATED = "MEETING_CREATED"
    MEETING_UPDATED = "MEETING_UPDATED"
    MEETING_CANCELLED = "MEETING_CANCELLED"
    MOTION_CREATED = "MOTION_CREATED"
    MOTION_SECONDED = "MOTION_SECONDED"
    MINUTES_APPROVED = "MINUTES_APPROVED"
    VOTE_CREATED = "VOTE_CREATED"
    VOTE_OPENED = "VOTE_OPENED"
    VOTE_CAST = "VOTE_CAST"
    VOTE_CLOSED = "VOTE_CLOSED"

    # Records and requests
    ACTION_ITEM_CREATED = "ACTION_ITEM_CREATED"
    ACTION_ITEM_STATUS_CHANGED = "ACTION_ITEM_STATUS_CHANGED"
    REQUEST_RECEIVED = "REQUEST_RECEIVED"
    REQUEST_ACKNOWLEDGED = "REQUEST_ACKNOWLEDGED"
    REQUEST_DENIED = "REQUEST_DENIED"
    RECORDS_RELEASED = "RECORDS_RELEASED"

    # Appeals and decisions
    APPEAL_FILED = "APPEAL_FILED"
    APPEAL_DECIDED = "APPEAL_DECIDED"

    # Document and reporting
    DOCUMENT_PUBLISHED = "DOCUMENT_PUBLISHED"
    STRATEGIC_GOAL_CREATED = "STRATEGIC_GOAL_CREATED"

    # Administrative
    STATUS_CHANGED = "STATUS_CHANGED"
    NOTE_ADDED = "NOTE_ADDED"
    VIEWED = "VIEWED"
    SETTINGS_REVERTED = "SETTINGS_REVERTED"
    REDACTION_STARTED = "REDACTION_STARTED"

    # Account Security
    TWO_FA_ENABLED = "TWO_FA_ENABLED"
    TWO_FA_DISABLED = "TWO_FA_DISABLED"
    TWO_FA_VERIFY_SUCCESS = "TWO_FA_VERIFY_SUCCESS"
    TWO_FA_VERIFY_FAILED = "TWO_FA_VERIFY_FAILED"
    RECOVERY_CODE_USED = "RECOVERY_CODE_USED"
    RECOVERY_CODES_REGENERATED = "RECOVERY_CODES_REGENERATED"
    RECOVERY_EMAIL_ADDED = "RECOVERY_EMAIL_ADDED"
    RECOVERY_EMAIL_VERIFIED = "RECOVERY_EMAIL_VERIFIED"
    RECOVERY_EMAIL_REMOVED = "RECOVERY_EMAIL_REMOVED"
    SECURITY_ALERT_SENT = "SECURITY_ALERT_SENT"
    LOGIN_SUCCESS = "LOGIN_SUCCESS"
    LOGIN_FAILED = "LOGIN_FAILED"
    LOGIN_LOCKED = "LOGIN_LOCKED"
    PASSWORD_CHANGED = "PASSWORD_CHANGED"
    SESSION_REVOKED = "SESSION_REVOKED"
    ALL_SESSIONS_REVOKED = "ALL_SESSIONS_REVOKED"
    NEW_DEVICE_DETECTED = "NEW_DEVICE_DETECTED"

# Indie Author Platform    INDIE_AUTHOR_VERIFIED = "INDIE_AUTHOR_VERIFIED"    INDIE_AUTHOR_SUSPENDED = "INDIE_AUTHOR_SUSPENDED"    INDIE_AUTHOR_REINSTATED = "INDIE_AUTHOR_REINSTATED"    INDIE_CONTENT_APPROVED = "INDIE_CONTENT_APPROVED"    INDIE_CONTENT_DECLINED = "INDIE_CONTENT_DECLINED"    INDIE_CONTENT_RETURNED = "INDIE_CONTENT_RETURNED"    INDIE_SETTINGS_UPDATED = "INDIE_SETTINGS_UPDATED"    INDIE_PAYOUT_INITIATED = "INDIE_PAYOUT_INITIATED"


class AuditLog(Base):
    """
    Comprehensive audit log for tracking administrative and system actions.

    This model provides a complete audit trail of all significant actions in the system,
    including:
    - Who performed the action (admin_id)
    - Who/what was affected (target_user_id)
    - What action was performed (action)
    - What changed (details JSON field)
    - When it happened (created_at)
    - Where it came from (ip_address, user_agent)

    The details field is a flexible JSON structure that can contain:
    - old_values: State before the action
    - new_values: State after the action
    - resource_type: Type of resource affected (reading_list, favorites, etc.)
    - resource_id: ID of the affected resource
    - bulk_ids: Array of IDs for bulk operations
    - notes: Additional context or reasoning

    Indexes:
    - admin_id: For querying actions by staff member
    - target_user_id: For querying actions affecting a specific user
    - action: For filtering by action type
    - created_at: For time-based queries and reporting
    - Composite (admin_id, created_at): For staff activity reports
    - Composite (target_user_id, created_at): For user history reports
    """
    __tablename__ = "audit_logs"

    # Table arguments for composite indexes
    __table_args__ = (
        # Composite index for staff activity queries
        Index('ix_audit_logs_admin_created', 'admin_id', 'created_at'),
        # Composite index for user history queries
        Index('ix_audit_logs_target_created', 'target_user_id', 'created_at'),
        # Composite index for action type filtering with time
        Index('ix_audit_logs_action_created', 'action', 'created_at'),
    )

    id = Column(Integer, primary_key=True, index=True)

    # Who performed the action (admin/staff user)
    # SET NULL on delete to preserve audit trail even if admin account is deleted
    admin_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        comment="ID of the admin/staff user who performed the action"
    )

    # Who was affected by the action (target user)
    # Can be null for system actions or bulk operations
    # SET NULL on delete to preserve audit trail
    target_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        comment="ID of the user who was affected by the action"
    )

    # What action was performed
    action = Column(
        SQLEnum(AuditAction, name="auditaction", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        index=True,
        comment="Type of action performed"
    )

    # Additional context about the action
    # Flexible JSON structure for storing action-specific data
    details = Column(
        JSON,
        nullable=True,
        comment="JSON object containing old/new values, resource info, and other context"
    )

    # IP address of the admin who performed the action
    # Supports both IPv4 (15 chars) and IPv6 (45 chars)
    ip_address = Column(
        String(45),
        nullable=True,
        comment="IP address from which the action was performed"
    )

    # User agent string for additional context
    user_agent = Column(
        String(500),
        nullable=True,
        comment="Browser/client user agent string"
    )

    # Timestamp - when the action occurred
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
        comment="Timestamp when the action was performed"
    )

    # Relationships
    admin = relationship(
        "User",
        foreign_keys=[admin_id],
        backref="admin_audit_logs",
        doc="The admin/staff user who performed the action"
    )
    target_user = relationship(
        "User",
        foreign_keys=[target_user_id],
        backref="user_audit_logs",
        doc="The user who was affected by the action"
    )

    def __repr__(self) -> str:
        """String representation of the audit log entry."""
        return (
            f"<AuditLog(id={self.id}, "
            f"action={self.action.value if self.action else None}, "
            f"admin_id={self.admin_id}, "
            f"target_user_id={self.target_user_id}, "
            f"created_at={self.created_at})>"
        )

    def to_dict(self) -> dict:
        """
        Convert audit log entry to dictionary format.

        Returns:
            dict: Dictionary representation including related user emails
        """
        return {
            "id": self.id,
            "admin_id": self.admin_id,
            "admin_email": self.admin.email if self.admin else None,
            "target_user_id": self.target_user_id,
            "target_user_email": self.target_user.email if self.target_user else None,
            "action": self.action.value if self.action else None,
            "details": self.details,
            "ip_address": self.ip_address,
            "user_agent": self.user_agent,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
