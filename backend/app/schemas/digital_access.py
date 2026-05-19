# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for the Indie Vault Digital Access Card API.

Covers order creation, card issuance, admin views, and revenue reporting.
"""
from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema
from datetime import datetime
from typing import Optional
from ..models.digital_access import OrderStatus, CardStatus


# ============================================================================
# Order Schemas
# ============================================================================

class OrderCreate(StrictInputSchema):
    """Request to create a new digital access order."""
    ebook_id: int = Field(..., description="ID of the indie ebook to purchase access to")


class CardResponse(BaseModel):
    """Response schema for a digital access card."""
    id: int
    card_number: str
    order_id: int
    user_id: int
    ebook_id: int
    ebook_title: Optional[str] = None
    status: CardStatus
    issued_at: datetime
    expires_at: Optional[datetime] = None
    last_accessed_at: Optional[datetime] = None
    access_count: int
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class OrderResponse(BaseModel):
    """Response schema for a digital access order."""
    id: int
    order_number: str
    user_id: int
    ebook_id: int
    amount: float
    currency: str
    status: OrderStatus
    stripe_payment_intent_id: Optional[str] = None
    stripe_fee: Optional[float] = None
    author_share: Optional[float] = None
    library_share: Optional[float] = None
    approved_by_id: Optional[int] = None
    approved_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    card: Optional[CardResponse] = None

    class Config:
        from_attributes = True


class OrderListResponse(BaseModel):
    """Paginated list of digital access orders."""
    items: list[OrderResponse]
    page: int
    page_size: int
    total: int


class OrderApproveResponse(BaseModel):
    """Response after manually approving an order and issuing a card."""
    order: OrderResponse
    card: CardResponse


# ============================================================================
# Card Schemas
# ============================================================================

class CardListResponse(BaseModel):
    """Paginated list of digital access cards."""
    items: list[CardResponse]
    page: int
    page_size: int
    total: int


# ============================================================================
# Revenue Schemas
# ============================================================================

class RevenueResponse(BaseModel):
    """Revenue summary for admin dashboard."""
    total_revenue: float = Field(..., description="Total revenue from completed orders")
    stripe_fees: float = Field(..., description="Total Stripe fees deducted")
    author_total: float = Field(..., description="Total paid/owed to authors")
    library_total: float = Field(..., description="Total library share")
    completed_orders: int = Field(..., description="Number of completed orders")
    pending_orders: int = Field(..., description="Number of pending orders")
    currency: str = Field(default="USD")
