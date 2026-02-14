"""
Acquisition models for Little Schitt Creek Library.
from app.models.mixins import TimestampMixin
Fund, Vendor, SelectionListItem, PurchaseOrder, PurchaseOrderItem
"""

import enum
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Boolean, Column, Date, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class FundStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    CLOSED = "closed"


class PurchaseOrderStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    REJECTED = "rejected"
    SUBMITTED = "submitted"
    PARTIALLY_RECEIVED = "partially_received"
    RECEIVED = "received"
    CANCELLED = "cancelled"


class SelectionPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class SelectionSource(str, enum.Enum):
    MANUAL = "manual"
    OPEN_LIBRARY = "open_library"
    GOOGLE_BOOKS = "google_books"


class Fund(Base):
    """Budget funds for acquisitions"""

    __tablename__ = "funds"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)

    # Budget
    fiscal_year = Column(Integer, nullable=False, index=True)
    allocated_amount = Column(Numeric(12, 2), nullable=False, default=0.00)
    encumbered_amount = Column(Numeric(12, 2), default=0.00)
    spent_amount = Column(Numeric(12, 2), default=0.00)

    # Settings
    status = Column(
        SQLEnum(FundStatus, name="fund_status_enum", native_enum=False),
        default=FundStatus.ACTIVE,
        nullable=False,
    )

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: purchase_orders = relationship("PurchaseOrder", back_populates="fund")

    @property
    def available_amount(self) -> Decimal:
        """Amount available for new encumbrances"""
        return (
            Decimal(str(self.allocated_amount or 0))
            - Decimal(str(self.encumbered_amount or 0))
            - Decimal(str(self.spent_amount or 0))
        )


class Vendor(Base):
    """Vendors/suppliers for library materials"""

    __tablename__ = "vendors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    contact_name = Column(String(255))
    email = Column(String(255))
    phone = Column(String(50))
    address = Column(Text)
    account_number = Column(String(100))
    notes = Column(Text)
    is_active = Column(Boolean, default=True, nullable=False)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: purchase_orders = relationship("PurchaseOrder", back_populates="vendor")
    # DISABLED: edi_profile = relationship("VendorEDIProfile", back_populates="vendor", uselist=False, cascade="all, delete-orphan")
    # DISABLED: edi_invoices = relationship("EDIInvoice", back_populates="vendor", cascade="all, delete-orphan")
    # DISABLED: edi_shipment_notices = relationship("EDIShipmentNotice", back_populates="vendor", cascade="all, delete-orphan")
    # DISABLED: edi_order_responses = relationship("EDIOrderResponse", back_populates="vendor", cascade="all, delete-orphan")


class SelectionListItem(Base):
    """Wishlist/selection list for potential purchases"""

    __tablename__ = "selection_list_items"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    author = Column(String(255))
    isbn = Column(String(20), index=True)
    cover_url = Column(Text)
    estimated_price = Column(Numeric(10, 2))

    # Source info
    source = Column(
        SQLEnum(SelectionSource, name="selection_source_enum", native_enum=False),
        default=SelectionSource.MANUAL,
    )
    source_id = Column(String(100))  # Open Library key or Google Books ID

    # Priority and tracking
    priority = Column(
        SQLEnum(SelectionPriority, name="selection_priority_enum", native_enum=False),
        default=SelectionPriority.MEDIUM,
    )
    requested_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    notes = Column(Text)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: requested_by = relationship("User")


class PurchaseOrder(Base):
    """Purchase orders for library materials"""

    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    po_number = Column(String(50), unique=True, nullable=False, index=True)

    # References
    vendor_id = Column(Integer, ForeignKey("vendors.id"), nullable=False, index=True)
    fund_id = Column(Integer, ForeignKey("funds.id"), nullable=False, index=True)

    # Order Details
    order_date = Column(Date, nullable=False, default=date.today)
    expected_delivery = Column(Date)
    actual_delivery = Column(Date)

    status = Column(
        SQLEnum(
            PurchaseOrderStatus, name="purchase_order_status_enum", native_enum=False
        ),
        default=PurchaseOrderStatus.DRAFT,
        nullable=False,
        index=True,
    )

    # Financial
    total_amount = Column(Numeric(12, 2), default=0.00)

    # Notes
    notes = Column(Text)

    # Approval Workflow
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    approved_at = Column(DateTime(timezone=True))
    rejection_notes = Column(Text)

    # Metadata
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: vendor = relationship("Vendor", back_populates="purchase_orders")
    # DISABLED: fund = relationship("Fund", back_populates="purchase_orders")
    # DISABLED: items = relationship(
        "PurchaseOrderItem",
        back_populates="purchase_order",
        cascade="all, delete-orphan",
    )
    # DISABLED: created_by = relationship("User", foreign_keys=[created_by_id])
    # DISABLED: approved_by = relationship("User", foreign_keys=[approved_by_id])
    # DISABLED: edi_transactions = relationship("EDITransaction", back_populates="purchase_order", cascade="all, delete-orphan")
    # DISABLED: edi_invoices = relationship("EDIInvoice", back_populates="purchase_order", cascade="all, delete-orphan")
    # DISABLED: edi_shipment_notices = relationship("EDIShipmentNotice", back_populates="purchase_order", cascade="all, delete-orphan")
    # DISABLED: edi_order_responses = relationship("EDIOrderResponse", back_populates="purchase_order", cascade="all, delete-orphan")

    @property
    def vendor_name(self) -> str | None:
        return self.vendor.name if self.vendor else None

    @property
    def fund_name(self) -> str | None:
        return self.fund.name if self.fund else None

    @property
    def total_items(self) -> int:
        if not self.items:
            return 0
        return sum(item.quantity for item in self.items)


class PurchaseOrderItem(Base):
    """Individual items on a purchase order"""

    __tablename__ = "purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_order_id = Column(
        Integer,
        ForeignKey("purchase_orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Item Details
    title = Column(String(500), nullable=False)
    author = Column(String(255))
    isbn = Column(String(50))

    # Quantities & Pricing
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(10, 2), nullable=False, default=0.00)
    received_quantity = Column(Integer, default=0)

    notes = Column(Text)
    # Link to catalog on receipt
    catalog_item_id = Column(Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True, index=True)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: purchase_order = relationship("PurchaseOrder", back_populates="items")
    # DISABLED: catalog_item = relationship("CatalogItem")

    @property
    def line_total(self) -> Decimal:
        return Decimal(str(self.quantity or 0)) * Decimal(str(self.unit_price or 0))

    @property
    def is_fully_received(self) -> bool:
        return (self.received_quantity or 0) >= (self.quantity or 0)


class OrderTemplate(Base):
    """Reusable order templates for quick purchase order creation"""

    __tablename__ = "order_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)

    # Default vendor and fund for orders created from this template
    vendor_id = Column(Integer, ForeignKey("vendors.id", ondelete="SET NULL"), nullable=True, index=True)
    fund_id = Column(Integer, ForeignKey("funds.id", ondelete="SET NULL"), nullable=True, index=True)

    # Creator and sharing
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    is_shared = Column(Boolean, default=False, nullable=False)

    # Template items stored as JSON array
    # Each item: {"title": str, "author": str|null, "isbn": str|null, "quantity": int, "unit_price": Decimal|null, "notes": str|null}
    template_items = Column(Text)  # JSON stored as text for SQLite compatibility

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: vendor = relationship("Vendor")
    # DISABLED: fund = relationship("Fund")
    # DISABLED: created_by = relationship("User")
