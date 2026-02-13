"""Favorite model for users to favorite catalog items."""

from app.models.mixins import TimestampMixin
from sqlalchemy import Column, DateTime, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class Favorite(Base, TimestampMixin):
    """User favorite on a catalog item."""

    __tablename__ = "favorites"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    catalog_item_id = Column(
        Integer,
        ForeignKey("catalog_items.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ), server_default=func.now()), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("user_id", "catalog_item_id", name="uq_user_catalog_favorite"),
    )

    # Relationships
    user = relationship("User", back_populates="favorites")
    catalog_item = relationship("CatalogItem", back_populates="favorites")
