"""
Release Tracker models for Little Schitt Creek Library.
Tracks upcoming book releases and patron author follows.
"""

import enum
import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Column, Date, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import (ForeignKey, Integer, Numeric, String, Text,
                        UniqueConstraint)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.publisher_data import Publisher


class AgeRating(str, enum.Enum):
    """Age rating for books"""

    ADULT = "adult"
    TEEN = "teen"
    CHILD = "child"


class ReleaseStatus(str, enum.Enum):
    """Status of a tracked release"""

    UPCOMING = "upcoming"
    RELEASED = "released"
    DELAYED = "delayed"
    CANCELLED = "cancelled"


class ProfileType(str, enum.Enum):
    """User profile type for filtering content"""

    PARENT = "parent"
    CHILD = "child"


class TrackerAuthor(Base):
    """Authors being tracked for new releases"""

    __tablename__ = "tracker_authors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, index=True)
    google_id = Column(String(100), index=True)
    open_library_id = Column(String(100), index=True)
    bio = Column(Text)
    image_url = Column(Text)

    # Tracking metadata
    last_scanned_at = Column(DateTime(timezone=True))
    scan_frequency_days = Column(Integer, default=7)
    is_active = Column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    books = relationship(
        "TrackerBook", back_populates="author", cascade="all, delete-orphan"
    )
    followers = relationship(
        "UserFollow", back_populates="author", cascade="all, delete-orphan"
    )

    @property
    def follower_count(self) -> int:
        return len(self.followers) if self.followers else 0


class TrackerBook(Base):
    """Upcoming or tracked book releases"""

    __tablename__ = "tracker_books"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id = Column(
        UUID(as_uuid=True),
        ForeignKey("tracker_authors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Book details
    title = Column(String(500), nullable=False)
    normalized_title = Column(String(500), index=True)  # lowercase for deduplication
    subtitle = Column(String(500))
    description = Column(Text)

    # Release info
    release_date = Column(Date, index=True)
    is_date_exact = Column(Boolean, default=True)
    status = Column(
        SQLEnum(ReleaseStatus, name="release_status_enum", native_enum=False),
        default=ReleaseStatus.UPCOMING,
        nullable=False,
        index=True,
    )

    # Identifiers
    isbn_13 = Column(String(13), index=True)  # NOT unique - multiple editions possible
    isbn_10 = Column(String(10))
    google_books_id = Column(String(100))
    open_library_key = Column(String(100))

    # Metadata
    age_rating = Column(
        SQLEnum(AgeRating, name="age_rating_enum", native_enum=False),
        default=AgeRating.ADULT,
    )
    raw_categories = Column(JSONB, server_default="[]")
    publisher = Column(String(255))
    publisher_id = Column(Integer, ForeignKey("publishers.id", ondelete="SET NULL"), nullable=True, index=True)
    page_count = Column(Integer)
    language = Column(String(10), default="en")

    # Out-of-print status for tracked releases
    out_of_print_status = Column(String(50), nullable=True, default="in_print")  # in_print, out_of_print, reprinting
    out_of_print_date = Column(String(50), nullable=True)

    # Pricing
    list_price = Column(Numeric(10, 2))
    currency = Column(String(3), default="USD")

    # Media
    cover_url = Column(Text)
    thumbnail_url = Column(Text)

    # Timestamps
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    author = relationship("TrackerAuthor", back_populates="books")
    publisher = relationship("Publisher", foreign_keys="TrackerBook.publisher_id", lazy="select")

    @property
    def author_name(self) -> str | None:
        return self.author.name if self.author else None

    def set_normalized_title(self):
        """Set normalized title for deduplication"""
        if self.title:
            self.normalized_title = self.title.lower().strip()


class UserFollow(Base):
    """User subscriptions to authors for release notifications"""

    __tablename__ = "user_follows"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_id = Column(
        UUID(as_uuid=True),
        ForeignKey("tracker_authors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Profile type for filtering (parent sees all, child filtered)
    profile_type = Column(
        SQLEnum(ProfileType, name="profile_type_enum", native_enum=False),
        default=ProfileType.PARENT,
    )

    # Notification preferences
    notify_on_release = Column(Boolean, default=True)
    notify_days_before = Column(Integer, default=7)  # Days before release to notify

    # Timestamps
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    user = relationship("User")
    author = relationship("TrackerAuthor", back_populates="followers")

    __table_args__ = (
        UniqueConstraint("user_id", "author_id", name="uq_user_author_follow"),
    )
