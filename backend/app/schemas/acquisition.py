"""
Pydantic schemas for acquisition module.
"""

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from ..models.acquisition import (FundStatus, PurchaseOrderStatus,
                                  SelectionPriority, SelectionSource)

# ============ Fund Schemas ============


class FundBase(BaseModel):
    code: str = Field(..., max_length=50)
    name: str = Field(..., max_length=255)
    description: str | None = None
    fiscal_year: int
    allocated_amount: Decimal = Decimal("0.00")


class FundCreate(FundBase):
    pass


class FundUpdate(BaseModel):
    code: str | None = Field(None, max_length=50)
    name: str | None = Field(None, max_length=255)
    description: str | None = None
    fiscal_year: int | None = None
    allocated_amount: Decimal | None = None
    status: FundStatus | None = None


class FundResponse(FundBase):
    id: int
    encumbered_amount: Decimal
    spent_amount: Decimal
    available_amount: Decimal
    status: FundStatus
    created_at: datetime

    class Config:
        from_attributes = True


class FundRolloverRequest(BaseModel):
    source_fiscal_year: int
    target_fiscal_year: int
    carry_forward_unspent: bool = False


# ============ Vendor Schemas ============


class VendorBase(BaseModel):
    name: str = Field(..., max_length=255)
    contact_name: str | None = Field(None, max_length=255)
    email: str | None = Field(None, max_length=255)
    phone: str | None = Field(None, max_length=50)
    address: str | None = None
    account_number: str | None = Field(None, max_length=100)
    notes: str | None = None


class VendorCreate(VendorBase):
    pass


class VendorUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    contact_name: str | None = Field(None, max_length=255)
    email: str | None = Field(None, max_length=255)
    phone: str | None = Field(None, max_length=50)
    address: str | None = None
    account_number: str | None = Field(None, max_length=100)
    notes: str | None = None
    is_active: bool | None = None


class VendorResponse(VendorBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ============ Selection List Schemas ============


class SelectionItemBase(BaseModel):
    title: str = Field(..., max_length=500)
    author: str | None = Field(None, max_length=255)
    isbn: str | None = Field(None, max_length=20)
    cover_url: str | None = None
    estimated_price: Decimal | None = None
    notes: str | None = None
    priority: SelectionPriority = SelectionPriority.MEDIUM


class SelectionItemCreate(SelectionItemBase):
    source: SelectionSource = SelectionSource.MANUAL
    source_id: str | None = None


class SelectionItemResponse(SelectionItemBase):
    id: int
    source: SelectionSource
    source_id: str | None
    requested_by_id: int
    requested_by_name: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConvertToPoRequest(BaseModel):
    selection_item_ids: list[int]
    vendor_id: int | None = None
    fund_id: int | None = None


# ============ Purchase Order Item Schemas ============


class POItemBase(BaseModel):
    title: str = Field(..., max_length=500)
    author: str | None = Field(None, max_length=255)
    isbn: str | None = Field(None, max_length=50)
    quantity: int = Field(1, ge=1)
    unit_price: Decimal = Decimal("0.00")
    notes: str | None = None


class POItemCreate(POItemBase):
    pass


class POItemUpdate(BaseModel):
    title: str | None = Field(None, max_length=500)
    author: str | None = Field(None, max_length=255)
    isbn: str | None = Field(None, max_length=50)
    quantity: int | None = Field(None, ge=1)
    unit_price: Decimal | None = None
    notes: str | None = None


class POItemResponse(POItemBase):
    id: int
    purchase_order_id: int
    received_quantity: int
    line_total: Decimal
    is_fully_received: bool
    catalog_item_id: int | None
    created_at: datetime

    class Config:
        from_attributes = True


# ============ Purchase Order Schemas ============


class PurchaseOrderBase(BaseModel):
    vendor_id: int | None = None
    fund_id: int | None = None
    order_date: date | None = None
    expected_delivery: date | None = None
    notes: str | None = None


class PurchaseOrderCreate(PurchaseOrderBase):
    items: list[POItemCreate] | None = None


class PurchaseOrderUpdate(BaseModel):
    vendor_id: int | None = None
    fund_id: int | None = None
    order_date: date | None = None
    expected_delivery: date | None = None
    notes: str | None = None


class PurchaseOrderResponse(PurchaseOrderBase):
    id: int
    po_number: str
    status: PurchaseOrderStatus
    total_amount: Decimal
    total_items: int
    vendor_name: str | None
    fund_name: str | None
    approved_by_id: int | None
    approved_at: datetime | None
    rejection_notes: str | None
    actual_delivery: date | None
    created_by_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PurchaseOrderDetail(PurchaseOrderResponse):
    items: list[POItemResponse]


class ApprovalRequest(BaseModel):
    pass  # No body needed, uses current user


class RejectionRequest(BaseModel):
    notes: str = Field(..., min_length=1)


class ReceiveItemsRequest(BaseModel):
    items: list[dict]  # [{item_id: int, received_quantity: int}]


# ============ External Search Schemas ============


class ExternalSearchResult(BaseModel):
    source: SelectionSource
    source_id: str
    title: str
    author: str | None = None
    isbn: str | None = None
    cover_url: str | None = None
    publisher: str | None = None
    publication_year: int | None = None
    description: str | None = None


class ExternalSearchResponse(BaseModel):
    query: str
    total_results: int
    results: list[ExternalSearchResult]
