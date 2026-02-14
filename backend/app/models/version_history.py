"""
Version History Model for tracking record changes over time.
from app.models.mixins import TimestampMixin

Provides:
- Complete version history for any entity
- Soft delete tracking
- Field-level change tracking
- Restoration capability
"""

from enum import Enum
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Boolean, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class EntityType(str, Enum):
    """Types of entities that can have version history."""
    CHECKOUT = "CHECKOUT"
    HOLD = "HOLD"
    FINE = "FINE"
    CATALOG_ITEM = "CATALOG_ITEM"
    ITEM_COPY = "ITEM_COPY"
    USER = "USER"
    READING_LIST = "READING_LIST"
    LEARNING_PATH = "LEARNING_PATH"
    ROOM_RESERVATION = "ROOM_RESERVATION"
    EQUIPMENT_CHECKOUT = "EQUIPMENT_CHECKOUT"
    EVENT = "EVENT"
    SETTINGS = "SETTINGS"


class ChangeType(str, Enum):
    """Type of change made to an entity."""
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    RESTORE = "RESTORE"
    MERGE = "MERGE"


class VersionHistory(Base):
    """
    Complete version history for entities in the system.

    Stores every change made to important entities, allowing:
    - Complete audit trail
    - Point-in-time restoration
    - Change analysis
    - Soft delete tracking
    """
    __tablename__ = "version_history"

    id = Column(Integer, primary_key=True, index=True)

    # Entity identification
    entity_type = Column(SQLEnum(EntityType), nullable=False, index=True)
    entity_id = Column(Integer, nullable=False, index=True)

    # Change tracking
    change_type = Column(SQLEnum(ChangeType), nullable=False)
    version_number = Column(Integer, nullable=False)  # 1, 2, 3, etc.

    # Who made the change and context
    changed_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # What changed
    # Store full entity state for point-in-time restoration
    entity_state = Column(JSON, nullable=True)  # Complete entity snapshot

    # Field-level changes (only what changed)
    # Format: {"field_name": {"old": value, "new": value, "type": "string|int|bool|datetime"}}
    changes = Column(JSON, nullable=True)

    # Soft delete tracking
    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    deletion_reason = Column(String(500), nullable=True)

    # Additional context
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(500), nullable=True)
    change_reason = Column(String(500), nullable=True)  # Why was this changed?

    # Timestamps, server_default=func.now(), index=True)

    # Relationships
    # DISABLED: changed_by = relationship(
        "User",
        foreign_keys=[changed_by_user_id],
        backref="version_history_created"
    )
    # DISABLED: deleted_by = relationship(
        "User",
        foreign_keys=[deleted_by_user_id],
        backref="version_history_deleted"
    )

    def __repr__(self) -> str:
        return (
            f"<VersionHistory(id={self.id}, entity_type={self.entity_type}, "
            f"entity_id={self.entity_id}, version={self.version_number}, "
            f"change_type={self.change_type})>"
        )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "entity_type": self.entity_type.value if self.entity_type else None,
            "entity_id": self.entity_id,
            "change_type": self.change_type.value if self.change_type else None,
            "version_number": self.version_number,
            "changed_by_user_id": self.changed_by_user_id,
            "entity_state": self.entity_state,
            "changes": self.changes,
            "is_deleted": self.is_deleted,
            "deleted_at": self.deleted_at.isoformat() if self.deleted_at else None,
            "deletion_reason": self.deletion_reason,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class SoftDeleteMixin:
    """Mixin to add soft delete capabilities to any model."""

    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    deletion_reason = Column(String(500), nullable=True)

    def soft_delete(self, user_id: Optional[int] = None, reason: Optional[str] = None) -> None:
        """Mark entity as deleted without removing data."""
        self.is_deleted = True
        self.deleted_at = datetime.now(timezone.utc)
        self.deleted_by_user_id = user_id
        self.deletion_reason = reason

    def restore(self) -> None:
        """Restore a soft-deleted entity."""
        self.is_deleted = False
        self.deleted_at = None
        self.deleted_by_user_id = None
        self.deletion_reason = None

    def is_soft_deleted(self) -> bool:
        """Check if entity is soft deleted."""
        return self.is_deleted is True
