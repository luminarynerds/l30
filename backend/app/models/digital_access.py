"""
Digital Access Card Models for Indie Vault

One-time purchase digital access cards that grant patrons access to specific
indie ebooks. Different from EbookAccessCard (annual subscriptions for
non-residents) - this is a per-book purchase model.

Revenue model: $20 fixed price
  - Stripe fee: 3.5% ($0.70)
  - Author share: 50% of net ($9.65)
  - Library share: 50% of net ($9.65)
"""
from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    ForeignKey, Enum as SQLEnum, Float
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum
from ..core.database import Base


# ============================================================================
# Enums
# ============================================================================

class OrderStatus(str, Enum):
    """Status of a digital access order"""
    PENDING = "pending"
    APPROVED = "approved"        # Manually or via Stripe webhook
    COMPLETED = "completed"      # Card issued
    FAILED = "failed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"


class CardStatus(str, Enum):
    """Status of a digital access card"""
    ACTIVE = "active"
    EXPIRED = "expired"
    REVOKED = "revoked"
    SUSPENDED = "suspended"


# ============================================================================
# Models
# ============================================================================

class DigitalAccessOrder(Base):
    """
    Order for a one-time digital access card purchase.

    Each order is tied to a specific ebook. When approved (manually or via
    Stripe), a DigitalAccessCard is issued to the patron.
    """
    __tablename__ = "digital_access_orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Pricing
    amount = Column(Float, default=20.00, nullable=False)
    currency = Column(String(3), default="USD", nullable=False)

    # Order status
    status = Column(
        SQLEnum(OrderStatus, name="orderstatus", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        default=OrderStatus.PENDING,
        nullable=False,
        index=True
    )

    # Stripe integration (future)
    stripe_payment_intent_id = Column(String(255), nullable=True)

    # Revenue split
    stripe_fee = Column(Float, nullable=True)
    author_share = Column(Float, nullable=True)
    library_share = Column(Float, nullable=True)

    # Approval tracking
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)

    # Notes
    notes = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="digital_access_orders")
    ebook = relationship("IndieEbook", foreign_keys=[ebook_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
    card = relationship("DigitalAccessCard", back_populates="order", uselist=False)


class DigitalAccessCard(Base):
    """
    Digital access card issued after a successful order.

    One card per order, grants the patron access to a specific indie ebook.
    """
    __tablename__ = "digital_access_cards"

    id = Column(Integer, primary_key=True, index=True)
    card_number = Column(String(50), unique=True, nullable=False, index=True)
    order_id = Column(Integer, ForeignKey("digital_access_orders.id", ondelete="CASCADE"), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Card status
    status = Column(
        SQLEnum(CardStatus, name="cardstatus", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        default=CardStatus.ACTIVE,
        nullable=False,
        index=True
    )

    # Access tracking
    issued_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)  # Null = no expiry
    last_accessed_at = Column(DateTime(timezone=True), nullable=True)
    access_count = Column(Integer, default=0, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    order = relationship("DigitalAccessOrder", back_populates="card")
    user = relationship("User", foreign_keys=[user_id], backref="digital_access_cards")
    ebook = relationship("IndieEbook", foreign_keys=[ebook_id])


class IndieEbookCopyLimit(Base):
    """
    Track digital copy limits for indie ebooks sold through the vault.

    Controls how many digital access cards can be issued per ebook
    (artificial scarcity to protect author revenue).
    """
    __tablename__ = "indie_ebook_copy_limits"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)

    # Copy limits
    max_digital_copies = Column(Integer, default=100, nullable=False)
    current_sold = Column(Integer, default=0, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    ebook = relationship("IndieEbook", foreign_keys=[ebook_id])

    @property
    def copies_remaining(self) -> int:
        """Calculate remaining copies available for sale."""
        return max(0, self.max_digital_copies - self.current_sold)

    @property
    def is_sold_out(self) -> bool:
        """Check if all copies have been sold."""
        return self.current_sold >= self.max_digital_copies
