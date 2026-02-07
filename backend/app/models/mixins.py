"""Reusable model mixins to eliminate column definition duplication."""
from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, ForeignKey, func
from sqlalchemy.orm import declared_attr, relationship


class TimestampMixin:
    """Adds created_at and updated_at columns with server-side defaults."""
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class AuditMixin:
    """Adds created_by_id and created_by relationship for audit tracking."""
    @declared_attr
    def created_by_id(cls):
        return Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    @declared_attr
    def created_by(cls):
        return relationship("User", foreign_keys=[cls.created_by_id])
