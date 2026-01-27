from decimal import Decimal
from enum import Enum

from sqlalchemy import Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class FineStatus(str, Enum):
    unpaid = "unpaid"
    paid = "paid"
    waived = "waived"
    partial = "partial"


class FineType(str, Enum):
    overdue = "overdue"
    lost_item = "lost_item"
    damaged_item = "damaged_item"
    other = "other"


class Fine(Base):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True, index=True)
    # SET NULL on delete to preserve fine records for accounting/audit
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    checkout_id = Column(
        Integer, ForeignKey("checkouts.id", ondelete="SET NULL"), nullable=True, index=True
    )

    fine_type = Column(
        SQLEnum(FineType, name="finetype", create_type=False),
        default=FineType.overdue,
        nullable=False,
    )
    status = Column(
        SQLEnum(FineStatus, name="finestatus", create_type=False),
        default=FineStatus.unpaid,
        nullable=False,
        index=True,
    )

    amount = Column(Numeric(10, 2), nullable=False)
    amount_paid = Column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)

    description = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    paid_at = Column(DateTime(timezone=True), nullable=True)
    waived_at = Column(DateTime(timezone=True), nullable=True)
    waived_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="fines")
    checkout = relationship("Checkout", backref="fines")
    waived_by = relationship("User", foreign_keys=[waived_by_id])

    @property
    def balance(self) -> Decimal:
        return self.amount - self.amount_paid
