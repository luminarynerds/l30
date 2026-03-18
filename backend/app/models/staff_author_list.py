"""
Staff-Curated Author Lists
Allows librarians to create named, ordered lists of indie authors
for display on the Browse Authors page.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
from app.models.mixins import TimestampMixin


class StaffAuthorList(Base, TimestampMixin):
    """A curated list of indie authors created by library staff."""
    __tablename__ = "staff_author_lists"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    slug = Column(String(220), unique=True, nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    items = relationship(
        "StaffAuthorListItem",
        back_populates="author_list",
        cascade="all, delete-orphan",
        order_by="StaffAuthorListItem.display_order",
    )


class StaffAuthorListItem(Base):
    """An author entry in a staff-curated list."""
    __tablename__ = "staff_author_list_items"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(Integer, ForeignKey("staff_author_lists.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)
    staff_note = Column(Text, nullable=True)
    display_order = Column(Integer, default=0, nullable=False)
    added_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    added_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    author_list = relationship("StaffAuthorList", back_populates="items")
    author = relationship("IndieAuthor")
    added_by = relationship("User", foreign_keys=[added_by_id])

    __table_args__ = (
        UniqueConstraint("list_id", "author_id", name="uq_staff_author_list_item"),
    )
