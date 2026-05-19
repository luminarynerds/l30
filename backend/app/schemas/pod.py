# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for Print-on-Demand."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.schemas._base import StrictInputSchema


# ---- Title Config ----

class PodConfigCreate(StrictInputSchema):
    ebook_id: int
    list_price_cents: int
    binding_type: str = "paperback"
    interior_type: str = "bw"
    trim_size: str = "6x9"
    paper_type: str = "cream"
    currency: str = "USD"


class PodConfigUpdate(StrictInputSchema):
    list_price_cents: Optional[int] = None
    binding_type: Optional[str] = None
    interior_type: Optional[str] = None
    trim_size: Optional[str] = None
    paper_type: Optional[str] = None
    enabled: Optional[bool] = None


class PodConfigResponse(BaseModel):
    id: int
    ebook_id: int
    author_id: int
    enabled: bool
    list_price_cents: int
    binding_type: str
    interior_type: str
    trim_size: str
    paper_type: str
    currency: str
    lulu_printable_id: Optional[str] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ---- Shipping ----

class ShippingAddress(BaseModel):
    name: str
    address_1: str
    address_2: Optional[str] = None
    city: str
    state: Optional[str] = None
    postal_code: str
    country: str = "US"


class ShippingEstimateRequest(StrictInputSchema):
    shipping: ShippingAddress


class ShippingEstimateResponse(BaseModel):
    shipping_cost_cents: int
    estimated_days: int
    currency: str = "USD"


# ---- Orders ----

class PodOrderCreate(StrictInputSchema):
    ebook_id: int
    shipping: ShippingAddress


class PodOrderResponse(BaseModel):
    id: int
    ebook_id: int
    status: str
    list_price_cents: int
    print_cost_cents: Optional[int] = None
    shipping_cost_cents: Optional[int] = None
    author_royalty_cents: Optional[int] = None
    tracking_number: Optional[str] = None
    tracking_url: Optional[str] = None
    created_at: datetime | None = None
    shipped_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PodOrderDetailResponse(PodOrderResponse):
    ebook_title: Optional[str] = None
    author_name: Optional[str] = None
    shipping_address: Optional[dict] = None


# ---- Availability ----

class PodAvailabilityResponse(BaseModel):
    available: bool
    binding_type: Optional[str] = None
    list_price_cents: Optional[int] = None
    currency: Optional[str] = None


# ---- Cost Estimate ----

class CostEstimateResponse(BaseModel):
    print_cost_cents: int
    suggested_price_cents: int
    min_price_cents: int
    currency: str = "USD"


# ---- Revenue ----

class RevenueReportResponse(BaseModel):
    total_orders: int
    total_revenue_cents: int
    total_author_royalties_cents: int
    total_library_share_cents: int
    period_days: int
    currency: str = "USD"
