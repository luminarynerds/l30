from enum import Enum

from sqlalchemy import Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ItemType(str, Enum):
    book = "book"
    audiobook = "audiobook"
    ebook = "ebook"
    dvd = "dvd"
    cd = "cd"
    magazine = "magazine"
    game = "game"
    equipment = "equipment"
    other = "other"


class ItemStatus(str, Enum):
    available = "available"
    checked_out = "checked_out"
    on_hold = "on_hold"
    in_transit = "in_transit"
    lost = "lost"
    damaged = "damaged"
    # Extended statuses for lost/damaged workflows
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


class CatalogItem(Base):
    __tablename__ = "catalog_items"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False, index=True)
    author = Column(String(255), nullable=True, index=True)

    item_type = Column(
        SQLEnum(ItemType, name="itemtype", create_type=False),
        default=ItemType.book,
        nullable=False,
    )
    status = Column(
        SQLEnum(ItemStatus, name="itemstatus", create_type=False),
        default=ItemStatus.available,
        nullable=False,
    )

    isbn = Column(String(20), nullable=True, index=True)
    publisher = Column(String(255), nullable=True)
    publication_year = Column(Integer, nullable=True)

    description = Column(Text, nullable=True)
    subjects = Column(String(500), nullable=True, index=True)

    cover_url = Column(String(500), nullable=True)
    page_count = Column(Integer, nullable=True)

    location = Column(String(100), nullable=True, index=True)
    barcode = Column(String(50), unique=True, nullable=True)

    # Enhanced cataloging fields
    call_number = Column(String(100), nullable=True)  # e.g., "813.54 SMI" or "F SMI"
    dewey_decimal = Column(String(50), nullable=True)  # DDC classification
    lc_classification = Column(
        String(50), nullable=True
    )  # Library of Congress classification

    cataloging_status = Column(
        SQLEnum(CatalogingStatus, name="catalogingstatus", create_type=False),
        default=CatalogingStatus.UNCATALOGED,
        nullable=False,
        index=True,
    )
    cataloged_at = Column(DateTime(timezone=True), nullable=True)
    cataloged_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships with cascade delete for related records
    favorites = relationship(
        "Favorite", back_populates="catalog_item", cascade="all, delete-orphan"
    )
    list_items = relationship(
        "ListItem", back_populates="catalog_item", cascade="all, delete-orphan"
    )
