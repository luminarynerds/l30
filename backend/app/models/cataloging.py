"""
Cataloging models for Little Schitt Creek Library.
CatalogingQueue
"""

import enum
from datetime import datetime

from sqlalchemy import Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class CatalogingStatus(str, enum.Enum):
    """Status of items in the cataloging queue"""

    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class CatalogingPriority(str, enum.Enum):
    """Priority levels for cataloging queue items"""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class CatalogingQueue(Base):
    """Queue for items waiting to be cataloged after receipt"""

    __tablename__ = "cataloging_queue"

    id = Column(Integer, primary_key=True, index=True)

    # References
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id"), nullable=False, index=True
    )
    purchase_order_item_id = Column(
        Integer, ForeignKey("purchase_order_items.id"), index=True
    )

    # Status and priority
    status = Column(
        SQLEnum(CatalogingStatus, name="cataloging_status_enum", native_enum=False),
        default=CatalogingStatus.PENDING,
        nullable=False,
        index=True,
    )
    priority = Column(
        SQLEnum(CatalogingPriority, name="cataloging_priority_enum", native_enum=False),
        default=CatalogingPriority.MEDIUM,
        nullable=False,
    )

    # Assignment
    assigned_to_id = Column(Integer, ForeignKey("users.id"), index=True)
    assigned_at = Column(DateTime(timezone=True))

    # Notes for cataloger
    notes = Column(Text)

    # Timestamps
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    started_at = Column(DateTime(timezone=True))  # When cataloging started
    completed_at = Column(DateTime(timezone=True))  # When cataloging completed

    # Relationships
    catalog_item = relationship("CatalogItem")
    purchase_order_item = relationship("PurchaseOrderItem")
    assigned_to = relationship("User")
