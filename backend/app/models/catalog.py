from sqlalchemy import Boolean, Column, Integer, String, Text, Enum as SQLEnum, DateTime, ForeignKey
from sqlalchemy.sql import func
from enum import Enum
from ..core.database import Base


class ItemType(str, Enum):
    book = "book"
    audiobook = "audiobook"
    ebook = "ebook"
    dvd = "dvd"
    bluray = "bluray"
    cd = "cd"
    vinyl = "vinyl"
    magazine = "magazine"
    game = "game"
    equipment = "equipment"
    kit = "kit"
    other = "other"


class ItemStatus(str, Enum):
    available = "available"
    checked_out = "checked_out"
    on_hold = "on_hold"
    in_transit = "in_transit"
    lost = "lost"
    damaged = "damaged"
    lost_by_patron = "lost_by_patron"
    lost_in_transit = "lost_in_transit"
    claims_returned = "claims_returned"
    damaged_repairable = "damaged_repairable"
    damaged_withdrawn = "damaged_withdrawn"
    in_mending = "in_mending"


class CatalogingStatus(str, Enum):
    """Status of the cataloging process for an item"""
    UNCATALOGED = "uncataloged"
    IN_PROGRESS = "in_progress"
    CATALOGED = "cataloged"


class SensitivityLevel(str, Enum):
    """Sensitivity level of catalog items"""
    PUBLIC = "public"
    SENSITIVE = "sensitive"
    CONFIDENTIAL = "confidential"


class ContentRating(str, Enum):
    """Content rating of catalog items - MPAA, ESRB, and other ratings"""
    # MPAA Ratings
    g = "g"
    pg = "pg"
    pg13 = "pg13"
    r = "r"
    nc17 = "nc17"
    unrated = "unrated"
    not_rated = "not_rated"
    # ESRB Ratings (Video games)
    e = "e"
    e10 = "e10"
    t = "t"
    m = "m"
    ao = "ao"
    # Music ratings
    explicit = "explicit"
    clean = "clean"


class CatalogItem(Base):
    __tablename__ = "catalog_items"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False, index=True)
    author = Column(String(255), nullable=True, index=True)

    # Additional contributors for media items
    artist = Column(String(255), nullable=True, index=True)  # For music/audio items
    director = Column(String(255), nullable=True, index=True)  # For video items
    brand = Column(String(255), nullable=True)  # For equipment/kit items

    item_type = Column(SQLEnum(ItemType, name="itemtype", create_type=False), default=ItemType.book, nullable=False)
    status = Column(SQLEnum(ItemStatus, name="itemstatus", create_type=False), default=ItemStatus.available, nullable=False)

    isbn = Column(String(20), nullable=True, index=True)
    publisher = Column(String(255), nullable=True)
    publication_year = Column(Integer, nullable=True)

    description = Column(Text, nullable=True)
    subjects = Column(String(500), nullable=True)

    cover_url = Column(String(500), nullable=True)
    page_count = Column(Integer, nullable=True)

    location = Column(String(100), nullable=True)
    barcode = Column(String(50), unique=True, nullable=True)

    # Enhanced cataloging fields
    call_number = Column(String(100), nullable=True)  # e.g., "813.54 SMI" or "F SMI"
    dewey_decimal = Column(String(50), nullable=True)  # DDC classification
    lc_classification = Column(String(50), nullable=True)  # Library of Congress classification

    cataloging_status = Column(
        SQLEnum(CatalogingStatus, name="catalogingstatus", create_type=False),
        default=CatalogingStatus.UNCATALOGED,
        nullable=False,
        index=True
    )
    cataloged_at = Column(DateTime(timezone=True), nullable=True)
    cataloged_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Large print edition flag
    is_large_print = Column(Boolean, default=False, nullable=False, server_default="false", index=True)

    # Access control
    sensitivity_level = Column(
        SQLEnum(SensitivityLevel, name="sensitivitylevel", create_type=False),
        default=SensitivityLevel.PUBLIC,
        nullable=False,
        index=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

# Alias for backward compatibility
CatalogRecord = CatalogItem
