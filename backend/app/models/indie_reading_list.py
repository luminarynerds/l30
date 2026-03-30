"""
Indie Reading List Models

Patron-created reading lists specifically for indie ebooks.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, ForeignKey, UniqueConstraint, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.mixins import TimestampMixin

from ..core.database import Base
from .mixins import TimestampMixin


class IndieReadingList(Base, TimestampMixin):
    """
    User-created reading list for indie ebooks.
    Patrons can organize their favorite indie books into themed lists.
    """
    __tablename__ = "indie_reading_lists"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    is_public = Column(Boolean, default=False, nullable=False)

    # Relationships
    user = relationship("User", backref="indie_reading_lists")
    items = relationship(
        "IndieReadingListItem",
        back_populates="reading_list",
        cascade="all, delete-orphan",
        order_by="IndieReadingListItem.display_order"
    )


class IndieReadingListItem(Base):
    """
    Item in an indie reading list with user's personal note.
    """
    __tablename__ = "indie_reading_list_items"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(
        Integer,
        ForeignKey("indie_reading_lists.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    ebook_id = Column(
        Integer,
        ForeignKey("indie_ebooks.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    added_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    notes = Column(Text, nullable=True)
    personal_tags = Column(JSON, default=list, nullable=False, server_default='[]')
    display_order = Column(Integer, default=0, nullable=False)

    __table_args__ = (
        UniqueConstraint("list_id", "ebook_id", name="uq_indie_reading_list_ebook"),
    )

    # Relationships
    reading_list = relationship("IndieReadingList", back_populates="items")
    ebook = relationship("IndieEbook")
