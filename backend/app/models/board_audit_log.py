"""
Board Audit Log Model for tracking all board governance activities.

This model provides comprehensive audit trails for board operations including:
- Meeting creation, updates, cancellations
- Motion creation and state changes
- Vote creation and casting
- Minutes approval
- Document publication
- Action item tracking
- Committee management
- Strategic planning changes
"""

from enum import Enum

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class BoardAuditAction(str, Enum):
    """Types of board governance actions that can be logged in the audit trail."""

    # Meeting actions
    MEETING_CREATED = "MEETING_CREATED"
    MEETING_UPDATED = "MEETING_UPDATED"
    MEETING_CANCELLED = "MEETING_CANCELLED"
    MEETING_DELETED = "MEETING_DELETED"
    MEETING_NOTICE_GENERATED = "MEETING_NOTICE_GENERATED"
    MEETING_NOTICE_POSTED = "MEETING_NOTICE_POSTED"
    MEETING_NOTICE_PUBLISHED = "MEETING_NOTICE_PUBLISHED"
    MEETING_AGENDA_PUBLISHED = "MEETING_AGENDA_PUBLISHED"

    # Agenda actions
    AGENDA_ITEM_ADDED = "AGENDA_ITEM_ADDED"
    AGENDA_ITEM_UPDATED = "AGENDA_ITEM_UPDATED"
    AGENDA_ITEM_DELETED = "AGENDA_ITEM_DELETED"

    # Minutes actions
    MINUTES_CREATED = "MINUTES_CREATED"
    MINUTES_UPDATED = "MINUTES_UPDATED"
    MINUTES_APPROVED = "MINUTES_APPROVED"
    MINUTES_PUBLISHED = "MINUTES_PUBLISHED"
    MINUTES_VIEWED = "MINUTES_VIEWED"
    MINUTES_DELETED = "MINUTES_DELETED"

    # Voting actions
    VOTE_CREATED = "VOTE_CREATED"
    VOTE_OPENED = "VOTE_OPENED"
    VOTE_CLOSED = "VOTE_CLOSED"
    VOTE_DELETED = "VOTE_DELETED"
    VOTE_CAST = "VOTE_CAST"

    # Motion actions
    MOTION_CREATED = "MOTION_CREATED"
    MOTION_SECONDED = "MOTION_SECONDED"
    MOTION_DISCUSSION_OPENED = "MOTION_DISCUSSION_OPENED"
    MOTION_DISCUSSION_CLOSED = "MOTION_DISCUSSION_CLOSED"
    MOTION_TABLED = "MOTION_TABLED"
    MOTION_WITHDRAWN = "MOTION_WITHDRAWN"
    MOTION_PASSED = "MOTION_PASSED"
    MOTION_FAILED = "MOTION_FAILED"
    MOTION_AMENDED = "MOTION_AMENDED"
    MOTION_DELETED = "MOTION_DELETED"

    # Document actions
    DOCUMENT_CREATED = "DOCUMENT_CREATED"
    DOCUMENT_UPDATED = "DOCUMENT_UPDATED"
    DOCUMENT_PUBLISHED = "DOCUMENT_PUBLISHED"
    DOCUMENT_VIEWED = "DOCUMENT_VIEWED"
    DOCUMENT_ARCHIVED = "DOCUMENT_ARCHIVED"
    DOCUMENT_DELETED = "DOCUMENT_DELETED"

    # Action item actions
    ACTION_ITEM_CREATED = "ACTION_ITEM_CREATED"
    ACTION_ITEM_UPDATED = "ACTION_ITEM_UPDATED"
    ACTION_ITEM_STATUS_CHANGED = "ACTION_ITEM_STATUS_CHANGED"
    ACTION_ITEM_DELETED = "ACTION_ITEM_DELETED"

    # Board member actions
    BOARD_MEMBER_CREATED = "BOARD_MEMBER_CREATED"
    BOARD_MEMBER_UPDATED = "BOARD_MEMBER_UPDATED"
    BOARD_MEMBER_DELETED = "BOARD_MEMBER_DELETED"
    BOARD_MEMBER_TERM_ENDED = "BOARD_MEMBER_TERM_ENDED"

    # Committee actions
    COMMITTEE_CREATED = "COMMITTEE_CREATED"
    COMMITTEE_UPDATED = "COMMITTEE_UPDATED"
    COMMITTEE_DELETED = "COMMITTEE_DELETED"
    COMMITTEE_MEMBER_ADDED = "COMMITTEE_MEMBER_ADDED"
    COMMITTEE_MEMBER_REMOVED = "COMMITTEE_MEMBER_REMOVED"

    # Attendance actions
    ATTENDANCE_RECORDED = "ATTENDANCE_RECORDED"
    ATTENDANCE_CHECKED_IN = "ATTENDANCE_CHECKED_IN"
    ATTENDANCE_CHECKED_OUT = "ATTENDANCE_CHECKED_OUT"
    ATTENDANCE_MARKED_ABSENT = "ATTENDANCE_MARKED_ABSENT"

    # Strategic planning actions
    STRATEGIC_GOAL_CREATED = "STRATEGIC_GOAL_CREATED"
    STRATEGIC_GOAL_UPDATED = "STRATEGIC_GOAL_UPDATED"
    STRATEGIC_GOAL_DELETED = "STRATEGIC_GOAL_DELETED"
    STRATEGIC_MILESTONE_CREATED = "STRATEGIC_MILESTONE_CREATED"
    STRATEGIC_MILESTONE_DELETED = "STRATEGIC_MILESTONE_DELETED"

    # Public comment actions
    PUBLIC_COMMENT_SUBMITTED = "PUBLIC_COMMENT_SUBMITTED"
    PUBLIC_COMMENT_APPROVED = "PUBLIC_COMMENT_APPROVED"
    PUBLIC_COMMENT_REJECTED = "PUBLIC_COMMENT_REJECTED"
    PUBLIC_COMMENT_READ_INTO_RECORD = "PUBLIC_COMMENT_READ_INTO_RECORD"


class BoardAuditLog(Base):
    """
    Audit log for tracking all board governance activities.

    This model provides a comprehensive audit trail of board operations,
    including who performed the action, what was affected, what changed,
    and when it happened. Maintains immutable records for compliance
    and transparency purposes.
    """
    __tablename__ = "board_audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    # Who performed the action (user who made the change)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # What action was performed
    action = Column(SQLEnum(BoardAuditAction, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)

    # What entity type was affected (e.g., "Meeting", "Motion", "Vote")
    entity_type = Column(String(50), nullable=False, index=True)

    # Which entity was affected (its ID)
    entity_id = Column(Integer, nullable=False, index=True)

    # Related meeting (for cross-referencing)
    meeting_id = Column(
        Integer,
        ForeignKey("board_meetings.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Detailed information about the change
    details = Column(JSON, nullable=True)
    # details should include:
    # - old_values: Previous values for update operations
    # - new_values: New values for update operations
    # - reason: Cancellation reason, approval reason, etc.
    # - result: Success/failure of operation
    # - error_message: If operation failed

    # IP address of the user who performed the action
    ip_address = Column(String(45), nullable=True)

    # User agent string for additional context
    user_agent = Column(String(500), nullable=True)

    # Additional notes
    notes = Column(Text, nullable=True)

    # Timestamp when action was performed
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)

    # Relationships
    user = relationship(
        "User",
        foreign_keys=[user_id],
        backref="board_audit_logs"
    )

    meeting = relationship(
        "BoardMeeting",
        foreign_keys=[meeting_id],
        backref="audit_logs"
    )

    def __repr__(self) -> str:
        return (
            f"<BoardAuditLog(id={self.id}, action={self.action}, "
            f"entity_type={self.entity_type}, entity_id={self.entity_id}, "
            f"user_id={self.user_id})>"
        )

    def to_dict(self) -> dict:
        """Convert audit log to dictionary for logging/serialization."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "action": self.action.value,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "meeting_id": self.meeting_id,
            "details": self.details,
            "ip_address": self.ip_address,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
