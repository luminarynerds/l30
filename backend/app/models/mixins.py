"""Reusable model mixins to eliminate column definition duplication."""
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, ForeignKey, event, func
from sqlalchemy.orm import declared_attr, relationship


class TimestampMixin:
    """Adds created_at and updated_at columns with server-side defaults."""
    @declared_attr
    def created_at(cls):
        return Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    @declared_attr
    def updated_at(cls):
        return Column(
            DateTime(timezone=True),
            server_default=func.now(),
            onupdate=func.now(),
            nullable=False,
        )

    @classmethod
    def __declare_last__(cls):
        """Ensure updated_at is refreshed on ORM updates across database engines."""
        event.listen(cls, "before_update", cls._touch_updated_at, propagate=True)

    @staticmethod
    def _touch_updated_at(mapper, connection, target):
        """Provide SQLAlchemy-level fallback when DB lacks native ON UPDATE support."""
        target.updated_at = datetime.now(timezone.utc)


class AuditMixin:
    """Adds created_by_id and created_by relationship for audit tracking."""
    @declared_attr
    def created_by_id(cls):
        return Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    @declared_attr
    def created_by(cls):
        return relationship("User", foreign_keys=[cls.created_by_id])
