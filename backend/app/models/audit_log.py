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
    CREATE_USER = "CREATE_USER"
    UPDATE_USER = "UPDATE_USER"
    DELETE_USER = "DELETE_USER"
    LOCK_USER = "LOCK_USER"
    UNLOCK_USER = "UNLOCK_USER"
    ACTIVATE_USER = "ACTIVATE_USER"
    DEACTIVATE_USER = "DEACTIVATE_USER"
    RESET_PASSWORD = "RESET_PASSWORD"
    CHANGE_ROLE = "CHANGE_ROLE"
    BULK_LOCK = "BULK_LOCK"
    BULK_UNLOCK = "BULK_UNLOCK"
    BULK_ACTIVATE = "BULK_ACTIVATE"
    BULK_DEACTIVATE = "BULK_DEACTIVATE"
    BULK_DELETE = "BULK_DELETE"
    # GDPR-related deletion actions (anonymized audit entries)
    GDPR_DELETION_REQUESTED = "GDPR_DELETION_REQUESTED"  # User requested account deletion
    GDPR_DELETION_CANCELLED = "GDPR_DELETION_CANCELLED"  # User cancelled deletion request
    GDPR_DELETION_COMPLETED = "GDPR_DELETION_COMPLETED"  # Account was permanently deleted
    GDPR_DATA_EXPORTED = "GDPR_DATA_EXPORTED"  # User exported their data
    STAFF_INITIATED_DELETION = "STAFF_INITIATED_DELETION"  # Staff processed deletion request
    # Age-based automatic transitions
    CHILD_TO_ADULT_TRANSITION = "CHILD_TO_ADULT_TRANSITION"  # Automatic transition from CHILD to PATRON role
    # Patron account merge actions
    PATRON_MERGE = "PATRON_MERGE"  # Two patron accounts were merged
    # Privacy setting changes
    PRIVACY_CHANGE_READING_LIST = "PRIVACY_CHANGE_READING_LIST"  # Reading list privacy setting changed
    PRIVACY_CHANGE_STRAIN_LIST = "PRIVACY_CHANGE_STRAIN_LIST"  # Cannabis strain list privacy changed
    PRIVACY_CHANGE_FAVORITES = "PRIVACY_CHANGE_FAVORITES"  # Favorites visibility setting changed
    PRIVACY_CHANGE_GENERIC = "PRIVACY_CHANGE_GENERIC"  # Generic privacy setting change
    # Audit trail reversal actions
    REVERT_USER_UPDATE = "REVERT_USER_UPDATE"  # Reverted a previous UPDATE_USER action
    REVERT_LOCK_USER = "REVERT_LOCK_USER"  # Reverted a LOCK_USER action (unlocked user)
    REVERT_UNLOCK_USER = "REVERT_UNLOCK_USER"  # Reverted an UNLOCK_USER action (re-locked user)
    REVERT_PRIVACY_CHANGE = "REVERT_PRIVACY_CHANGE"  # Reverted a privacy setting change
    REVERT_PATRON_MERGE = "REVERT_PATRON_MERGE"  # Reverted a patron merge (complex operation)
    # Circulation reversal actions
    CIRCULATION_UNDO_CHECKOUT = "CIRCULATION_UNDO_CHECKOUT"  # Undid an accidental checkout within 5 minutes
    CIRCULATION_REVERSE_RETURN = "CIRCULATION_REVERSE_RETURN"  # Reversed a mistaken return
    CIRCULATION_REVERT_ITEM_STATUS = "CIRCULATION_REVERT_ITEM_STATUS"  # Reverted item status change
    CIRCULATION_UNDO_HOLD = "CIRCULATION_UNDO_HOLD"  # Cancelled a recently placed hold
    CIRCULATION_UNDO_RENEWAL = "CIRCULATION_UNDO_RENEWAL"  # Undid a recent renewal
    FINE_WAIVE = "FINE_WAIVE"  # Fine was waived by staff
    REVERT_FINE_WAIVE = "REVERT_FINE_WAIVE"  # Reverted a fine waiver
    FINE_PAYMENT_REVERSED = "FINE_PAYMENT_REVERSED"  # Reversed a fine payment
    PATRON_SUSPENSION_REVERSED = "PATRON_SUSPENSION_REVERSED"  # Reversed patron suspension
    PATRON_RESTORE = "PATRON_RESTORE"  # Restored a soft-deleted patron
    # Soft delete actions
    SOFT_DELETE = "SOFT_DELETE"  # Soft deleted an entity
    ENTITY_RESTORED = "ENTITY_RESTORED"  # Restored a soft-deleted entity
    # Settings reversions
    SETTINGS_REVERTED = "SETTINGS_REVERTED"  # System setting was reverted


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
        nullable=True,
        index=True
    )

    # Who was affected by the action (target user)
    # Can be null for bulk actions where we store IDs in details
    target_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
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
