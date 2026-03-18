"""Announcements model for library-wide notifications."""

from app.models.mixins import TimestampMixin
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.sql import func

from ..core.database import Base


class AnnouncementPriority(str, Enum):
    """Priority levels for announcements."""

    NORMAL = "normal"
    IMPORTANT = "important"
    URGENT = "urgent"


class Announcement(Base):
    """
    Library Announcement - scheduled messages for patrons.

    Examples:
    - Snow day closures
    - New program launches
    - Policy changes
    - Holiday hours
    """

    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)

    # Priority and display
    priority = Column(
        SQLEnum(
            AnnouncementPriority,
            values_callable=lambda x: [e.value for e in x]
        ),
        default=AnnouncementPriority.NORMAL,
        nullable=False,
    )
    active = Column(Boolean, default=True, nullable=False)

    # Scheduling
    starts_at = Column(DateTime(timezone=True), nullable=True)
    ends_at = Column(DateTime(timezone=True), nullable=True)

    # Display options
    show_on_homepage = Column(Boolean, default=True, nullable=False)
    show_banner = Column(
        Boolean, default=False, nullable=False
    )  # Top banner for urgent
    dismissible = Column(Boolean, default=True, nullable=False)

    # Targeting (optional)
    target_audience = Column(String(50), nullable=True)  # all, staff, patrons, students

    # Audit fields
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_by_name = Column(String(100), nullable=True)

    def __repr__(self) -> str:
        return f"<Announcement(title='{self.title}', priority='{self.priority}', active={self.active})>"

    def is_currently_active(self) -> bool:
        """Check if announcement should be displayed now."""
        if not self.active:
            return False

        now = datetime.now(timezone.utc)

        # Check start date
        if self.starts_at:
            starts_at_aware = self.starts_at if self.starts_at.tzinfo else self.starts_at.replace(tzinfo=timezone.utc)
            if now < starts_at_aware:
                return False

        # Check end date
        if self.ends_at:
            ends_at_aware = self.ends_at if self.ends_at.tzinfo else self.ends_at.replace(tzinfo=timezone.utc)
            if now > ends_at_aware:
                return False

        return True


# Alias for backward compatibility
AnnouncementBanner = Announcement
