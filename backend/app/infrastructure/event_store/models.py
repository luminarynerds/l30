"""
SQLAlchemy model for persisted domain events.
This is the append-only event log that backs event sourcing.
"""

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class StoredEvent(Base):
    """
    Append-only event log table.
    Each row is an immutable record of a domain event.

    The (aggregate_type, aggregate_id, version) tuple is unique - this provides
    optimistic concurrency control for event sourcing.
    """

    __tablename__ = "domain_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    aggregate_type = Column(String(100), nullable=False, index=True)
    aggregate_id = Column(String(100), nullable=False, index=True)
    event_type = Column(String(100), nullable=False, index=True)
    version = Column(Integer, nullable=False)
    data = Column(JSONB, nullable=False)
    event_metadata = Column("metadata", JSONB, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        Index("ix_domain_events_aggregate", "aggregate_type", "aggregate_id"),
        Index(
            "uq_domain_events_aggregate_version",
            "aggregate_type",
            "aggregate_id",
            "version",
            unique=True,
        ),
    )

    def __repr__(self) -> str:
        return (
            f"<StoredEvent(aggregate={self.aggregate_type}:{self.aggregate_id}, "
            f"type={self.event_type}, version={self.version})>"
        )
