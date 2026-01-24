from enum import Enum

from sqlalchemy import Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class CheckoutStatus(str, Enum):
    active = "active"
    returned = "returned"
    overdue = "overdue"
    lost = "lost"


class HoldStatus(str, Enum):
    pending = "pending"
    ready = "ready"
    fulfilled = "fulfilled"
    cancelled = "cancelled"
    expired = "expired"


class Checkout(Base):
    __tablename__ = "checkouts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    # Changed from item_id to item_copy_id for individual copy tracking
    # Legacy item_id kept nullable for backwards compatibility during migration
    item_id = Column(Integer, ForeignKey("catalog_items.id"), nullable=True, index=True)
    item_copy_id = Column(
        Integer, ForeignKey("item_copies.id"), nullable=True, index=True
    )

    status = Column(
        SQLEnum(CheckoutStatus, name="checkoutstatus", create_type=False),
        default=CheckoutStatus.active,
        nullable=False,
    )

    checked_out_at = Column(DateTime(timezone=True), server_default=func.now())
    due_date = Column(DateTime(timezone=True), nullable=False)
    returned_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="checkouts")
    item = relationship(
        "CatalogItem", backref="checkouts"
    )  # Legacy, kept for migration
    item_copy = relationship("ItemCopy", backref="checkouts")


class Hold(Base):
    __tablename__ = "holds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    item_id = Column(
        Integer, ForeignKey("catalog_items.id"), nullable=False, index=True
    )

    status = Column(
        SQLEnum(HoldStatus, name="holdstatus", create_type=False),
        default=HoldStatus.pending,
        nullable=False,
    )

    position = Column(Integer, default=1)  # Position in hold queue

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    notified_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="holds")
    item = relationship("CatalogItem", backref="holds")

    # Prevent duplicate active holds
    __table_args__ = (UniqueConstraint("user_id", "item_id", name="uq_user_item_hold"),)
