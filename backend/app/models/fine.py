from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric, Text, Enum as SQLEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from enum import Enum
from decimal import Decimal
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


class PaymentPlanFrequency(str, Enum):
    weekly = "weekly"
    biweekly = "biweekly"
    monthly = "monthly"
    quarterly = "quarterly"


class PaymentPlanStatus(str, Enum):
    active = "active"
    completed = "completed"
    cancelled = "cancelled"
    paused = "paused"


class PaymentMethod(str, Enum):
    cash = "cash"
    check = "check"
    card = "card"
    online = "online"
    waived = "waived"


class Fine(Base):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    checkout_id = Column(Integer, ForeignKey("checkouts.id"), nullable=True, index=True)
    
    fine_type = Column(SQLEnum(FineType, name="finetype", create_type=False), 
                      default=FineType.overdue, nullable=False)
    status = Column(SQLEnum(FineStatus, name="finestatus", create_type=False), 
                   default=FineStatus.unpaid, nullable=False)
    
    amount = Column(Numeric(10, 2), nullable=False)
    amount_paid = Column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    
    description = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    paid_at = Column(DateTime(timezone=True), nullable=True)
    waived_at = Column(DateTime(timezone=True), nullable=True)
    waived_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="fines")
    checkout = relationship("Checkout", backref="fines")
    waived_by = relationship("User", foreign_keys=[waived_by_id])

    @property
    def balance(self) -> Decimal:
        return self.amount - self.amount_paid


class FinePaymentHistory(Base):
    """Track individual fine payments."""
    __tablename__ = "fine_payment_history"

    id = Column(Integer, primary_key=True, index=True)
    fine_id = Column(Integer, ForeignKey("fines.id"), nullable=False, index=True)
    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(50), nullable=False)
    receipt_number = Column(String(100), unique=True, nullable=True, index=True)
    notes = Column(Text, nullable=True)
    processed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    fine = relationship("Fine", backref="payment_history")
    processed_by = relationship("User", foreign_keys=[processed_by_id])


class PaymentPlan(Base):
    """Payment plan for breaking up fines into smaller installments."""
    __tablename__ = "payment_plans"

    id = Column(Integer, primary_key=True, index=True)
    fine_id = Column(Integer, ForeignKey("fines.id"), nullable=False, index=True)
    frequency = Column(String(30), nullable=False, default="monthly")
    status = Column(String(30), nullable=False, default="active", index=True)
    installment_amount = Column(Numeric(10, 2), nullable=False)
    start_date = Column(DateTime(timezone=True), nullable=False)
    end_date = Column(DateTime(timezone=True), nullable=True)
    next_payment_due = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    fine = relationship("Fine", backref="payment_plans")
    created_by = relationship("User", foreign_keys=[created_by_id])
