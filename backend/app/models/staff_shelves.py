# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Staff Shelves Model

Lightweight readers'-advisory shelves surfaced on /discover as a chip row.
Item membership is stored as an ordered JSON array of catalog_items.id (no
per-item editorial fields). For richer per-item curation use StaffPicksList.
"""
import enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON

from app.core.database import Base
from app.models.mixins import TimestampMixin


class ShelfAudience(str, enum.Enum):
    """Audience the shelf is curated for. Values are lowercase per the L30
    enum-case discipline (3-layer defense)."""

    kids = "kids"
    teens = "teens"
    adults = "adults"
    all = "all"


class StaffShelf(Base, TimestampMixin):
    """A curated readers'-advisory shelf shown on /discover and as a banner
    when /catalog?shelf=<slug> is opened."""

    __tablename__ = "staff_shelves"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    item_ids = Column(JSON, nullable=False, default=list)
    audience = Column(
        Enum(ShelfAudience, name="shelfaudience"),
        nullable=True,
    )
    is_active = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    created_by = relationship("User", foreign_keys=[created_by_id])
