"""
OverDrive Integration Database Models.

These models track OverDrive digital content integrated with the library system:
- OverDriveCheckout: Digital loans synced from OverDrive
- OverDriveHold: Holds on digital content
- OverDriveAvailabilityCache: Cached availability data
- OverDrivePatronToken: Cached patron authentication tokens
- OverDriveCirculationStat: Daily circulation statistics
"""
from enum import Enum

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class OverDriveCheckoutStatus(str, Enum):
    """Status of an OverDrive checkout."""
    active = "active"
    returned = "returned"
    expired = "expired"


class OverDriveHoldStatus(str, Enum):
    """Status of an OverDrive hold."""
    pending = "pending"
    ready = "ready"
    suspended = "suspended"
    cancelled = "cancelled"
    fulfilled = "fulfilled"
    expired = "expired"


class OverDriveFormat(str, Enum):
    """Supported OverDrive content formats."""
    ebook_epub = "ebook-epub-adobe"
    ebook_epub_open = "ebook-epub-open"
    ebook_kindle = "ebook-kindle"
    ebook_pdf = "ebook-pdf-adobe"
    ebook_pdf_open = "ebook-pdf-open"
    audiobook_mp3 = "audiobook-mp3"
    audiobook_streaming = "audiobook-overdrive"
    magazine = "magazine-overdrive"
    video = "video-streaming"


class OverDriveCheckout(Base):
    """
    Tracks OverDrive digital checkouts for patrons.

    This model syncs with OverDrive's checkout data and provides
    a unified view of patron loans (physical + digital).
    """
    __tablename__ = "overdrive_checkouts"

    id = Column(Integer, primary_key=True, index=True)

    # Link to local user
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # OverDrive identifiers
    overdrive_checkout_id = Column(String(100), nullable=False, unique=True, index=True)
    overdrive_product_id = Column(String(100), nullable=False, index=True)

    # Content metadata (cached from OverDrive)
    title = Column(String(500), nullable=False)
    author = Column(String(255), nullable=True)
    cover_url = Column(String(500), nullable=True)
    format = Column(
        SQLEnum(OverDriveFormat, name="overdriveformat", create_type=False),
        nullable=False,
    )

    # Loan details
    status = Column(
        SQLEnum(OverDriveCheckoutStatus, name="overdrivecheckoutstatus", create_type=False),
        default=OverDriveCheckoutStatus.active,
        nullable=False,
        index=True,
    )
    checked_out_at = Column(DateTime(timezone=True), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    returned_at = Column(DateTime(timezone=True), nullable=True)

    # Download/streaming info
    download_url = Column(Text, nullable=True)
    fulfillment_id = Column(String(100), nullable=True)

    # Tracking timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    synced_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="overdrive_checkouts")

    __table_args__ = (
        # Index for active checkouts per user
        Index("ix_overdrive_checkouts_user_active", "user_id", "status"),
        # Index for expiration queries
        Index("ix_overdrive_checkouts_expires", "expires_at", "status"),
    )


class OverDriveHold(Base):
    """
    Tracks OverDrive holds for patrons.

    Provides unified view of hold queues across physical and digital content.
    """
    __tablename__ = "overdrive_holds"

    id = Column(Integer, primary_key=True, index=True)

    # Link to local user
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # OverDrive identifiers
    overdrive_hold_id = Column(String(100), nullable=False, unique=True, index=True)
    overdrive_product_id = Column(String(100), nullable=False, index=True)

    # Content metadata (cached from OverDrive)
    title = Column(String(500), nullable=False)
    author = Column(String(255), nullable=True)
    cover_url = Column(String(500), nullable=True)
    format = Column(
        SQLEnum(OverDriveFormat, name="overdriveformat", create_type=False),
        nullable=True,
    )

    # Hold details
    status = Column(
        SQLEnum(OverDriveHoldStatus, name="overdriveholdstatus", create_type=False),
        default=OverDriveHoldStatus.pending,
        nullable=False,
        index=True,
    )
    position = Column(Integer, nullable=True)
    total_holds = Column(Integer, nullable=True)
    estimated_wait_days = Column(Integer, nullable=True)

    # Notification email
    notification_email = Column(String(255), nullable=True)

    # Suspension info
    is_suspended = Column(Boolean, default=False, nullable=False)
    suspended_until = Column(DateTime(timezone=True), nullable=True)

    # When hold becomes ready
    ready_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Tracking timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    synced_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="overdrive_holds")

    __table_args__ = (
        # Index for active holds per user
        Index("ix_overdrive_holds_user_active", "user_id", "status"),
        # Index for position queries
        Index("ix_overdrive_holds_product_position", "overdrive_product_id", "position"),
    )


class OverDriveAvailabilityCache(Base):
    """
    Cached availability data for OverDrive products.

    Reduces API calls by caching availability for a short period.
    """
    __tablename__ = "overdrive_availability_cache"

    id = Column(Integer, primary_key=True, index=True)

    overdrive_product_id = Column(String(100), nullable=False, unique=True, index=True)

    # Availability data
    copies_owned = Column(Integer, default=0, nullable=False)
    copies_available = Column(Integer, default=0, nullable=False)
    number_of_holds = Column(Integer, default=0, nullable=False)
    estimated_wait_days = Column(Integer, nullable=True)

    # Cache metadata
    cached_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)


class OverDrivePatronToken(Base):
    """
    Cached patron authentication tokens.

    Stores patron tokens to avoid repeated authentication calls.
    Tokens should be encrypted in production.
    """
    __tablename__ = "overdrive_patron_tokens"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True
    )

    # Encrypted token (use PII encryption key)
    access_token = Column(Text, nullable=False)
    token_type = Column(String(50), default="bearer", nullable=False)

    # Expiration
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)

    # Tracking
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    refreshed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="overdrive_token")


class OverDriveCirculationStat(Base):
    """
    Daily circulation statistics from OverDrive.

    Used for reporting and analytics on digital content usage.
    """
    __tablename__ = "overdrive_circulation_stats"

    id = Column(Integer, primary_key=True, index=True)

    # Date of statistics
    stat_date = Column(Date, nullable=False, index=True)

    # Circulation metrics
    total_checkouts = Column(Integer, default=0, nullable=False)
    unique_users = Column(Integer, default=0, nullable=False)
    total_holds_placed = Column(Integer, default=0, nullable=False)
    total_holds_filled = Column(Integer, default=0, nullable=False)

    # Format breakdown (stored as JSON)
    checkouts_by_format = Column(JSONB, nullable=True)
    holds_by_format = Column(JSONB, nullable=True)

    # Popular titles (stored as JSON array)
    top_checkouts = Column(JSONB, nullable=True)
    top_holds = Column(JSONB, nullable=True)

    # Collection metrics
    total_titles = Column(Integer, nullable=True)
    total_copies = Column(Integer, nullable=True)

    # Tracking
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("stat_date", name="uq_overdrive_stats_date"),
    )


class OverDriveCatalogLink(Base):
    """
    Links local catalog items to OverDrive products.

    Enables unified search results showing both physical and digital availability.
    """
    __tablename__ = "overdrive_catalog_links"

    id = Column(Integer, primary_key=True, index=True)

    # Link to local catalog item (optional - may be OverDrive-only titles)
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="CASCADE"), nullable=True, index=True
    )

    # OverDrive identifiers
    overdrive_product_id = Column(String(100), nullable=False, unique=True, index=True)

    # ISBN for matching
    isbn = Column(String(20), nullable=True, index=True)

    # Cached metadata from OverDrive
    title = Column(String(500), nullable=False)
    author = Column(String(255), nullable=True)
    cover_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)

    # Available formats (stored as JSON array)
    formats = Column(JSONB, nullable=True)

    # Additional metadata
    publisher = Column(String(255), nullable=True)
    publication_date = Column(Date, nullable=True)
    subjects = Column(JSONB, nullable=True)

    # Tracking
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    synced_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    catalog_item = relationship("CatalogItem", backref="overdrive_link")

    __table_args__ = (
        # Index for ISBN matching
        Index("ix_overdrive_catalog_links_isbn", "isbn"),
    )
