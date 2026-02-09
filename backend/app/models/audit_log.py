"""
Audit Log Model for tracking admin actions on users.
"""

from enum import Enum

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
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

    # Loan operations
    EXTENSION_GRANTED = "EXTENSION_GRANTED"

    # Privacy settings
    PRIVACY_SETTING_CHANGED = "PRIVACY_SETTING_CHANGED"
    PRIVACY_CHANGE_FAVORITES = "PRIVACY_CHANGE_FAVORITES"
    PRIVACY_CHANGE_READING_LIST = "PRIVACY_CHANGE_READING_LIST"
    PRIVACY_CHANGE_STRAIN_LIST = "PRIVACY_CHANGE_STRAIN_LIST"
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


class AuditLog(Base):
    """
    Audit log for tracking administrative actions on user accounts.

    This model provides a complete audit trail of all admin actions,
    including who performed the action, who was affected, what changed,
    and when it happened.
    """
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    # Who performed the action (admin user)
    admin_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        index=True
    )

    # Who was affected by the action (target user)
    # Can be null for bulk actions where we store IDs in details
    target_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        index=True
    )

    # What action was performed
    action = Column(SQLEnum(AuditAction), nullable=False, index=True)

    # Additional context about the action (what changed, old/new values, etc.)
    # Stored as JSON for flexibility
    details = Column(JSON, nullable=True)

    # IP address of the admin who performed the action
    ip_address = Column(String(45), nullable=True)

    # User agent string for additional context
    user_agent = Column(String(500), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    admin = relationship(
        "User",
        foreign_keys=[admin_id],
        backref="admin_audit_logs"
    )
    target_user = relationship(
        "User",
        foreign_keys=[target_user_id],
        backref="user_audit_logs"
    )

    def __repr__(self) -> str:
        return f"<AuditLog(id={self.id}, action={self.action}, admin_id={self.admin_id}, target_user_id={self.target_user_id})>"
