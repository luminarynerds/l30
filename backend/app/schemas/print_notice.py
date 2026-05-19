# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Print Notice Schemas

Pydantic schemas for print notice API requests and responses.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema

from ..models.print_notice import (
    PrintNoticeBatchStatus, PrintNoticeStatus, PrintNoticeType
)
from ..models.user import AddressStatus, NoticePreference


# ============================================================================
# Address Schemas
# ============================================================================

class AddressBase(BaseModel):
    """Base address schema"""
    address_line1: str = Field(..., max_length=100, description="Street address")
    address_line2: Optional[str] = Field(None, max_length=100, description="Apt, Suite, etc.")
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=2, description="2-letter state code")
    zip_code: str = Field(..., max_length=10, description="ZIP or ZIP+4")
    country: str = Field(default="USA", max_length=50)


class AddressValidationRequest(StrictInputSchema, AddressBase):
    """Request to validate an address"""
    pass


class AddressValidationResponse(BaseModel):
    """Response from address validation"""
    is_valid: bool
    errors: list[str]
    warnings: list[str]
    normalized_address: Optional[AddressBase] = None


class PatronAddressUpdate(StrictInputSchema, AddressBase):
    """Update patron's mailing address"""
    notice_preference: Optional[NoticePreference] = None


# ============================================================================
# Print Notice Schemas
# ============================================================================

class PrintNoticeBase(BaseModel):
    """Base print notice schema"""
    notice_type: PrintNoticeType
    subject: str = Field(..., max_length=255)
    body_html: Optional[str] = None
    context_data: Optional[dict] = None
    scheduled_for: Optional[datetime] = None


class PrintNoticeCreate(StrictInputSchema):
    """Create a new print notice"""
    patron_id: int
    notice_type: PrintNoticeType
    subject: str = Field(..., max_length=255)
    body_html: Optional[str] = ""
    context_data: Optional[dict] = None
    checkout_id: Optional[int] = None
    hold_id: Optional[int] = None
    fine_id: Optional[int] = None
    scheduled_for: Optional[datetime] = None


class PrintNoticeOverdueCreate(StrictInputSchema):
    """Create an overdue notice"""
    patron_id: int
    checkout_ids: list[int] = Field(..., min_length=1)


class PrintNoticeFineCreate(StrictInputSchema):
    """Create a fine notice"""
    patron_id: int
    fine_ids: list[int] = Field(..., min_length=1)


class PrintNoticeHoldReadyCreate(StrictInputSchema):
    """Create a hold ready notice"""
    patron_id: int
    hold_id: int


class PrintNoticeAccountExpiringCreate(StrictInputSchema):
    """Create an account expiring notice"""
    patron_id: int
    expiration_date: datetime


class PrintNoticeResponse(BaseModel):
    """Print notice response"""
    id: int
    patron_id: int
    notice_type: PrintNoticeType
    status: PrintNoticeStatus
    batch_id: Optional[int] = None
    merge_key: Optional[str] = None
    recipient_name: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    zip_code: str
    country: str
    subject: str
    context_data: Optional[dict] = None
    checkout_id: Optional[int] = None
    hold_id: Optional[int] = None
    fine_id: Optional[int] = None
    pdf_file_path: Optional[str] = None
    pdf_generated_at: Optional[datetime] = None
    print_cost: Decimal
    postage_cost: Decimal
    total_cost: Decimal
    pages: int
    scheduled_for: Optional[datetime] = None
    printed_at: Optional[datetime] = None
    mailed_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    returned_at: Optional[datetime] = None
    return_reason: Optional[str] = None
    created_at: datetime | None = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PrintNoticeListResponse(BaseModel):
    """List of print notices"""
    items: list[PrintNoticeResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Print Notice Batch Schemas
# ============================================================================

class PrintNoticeBatchCreate(StrictInputSchema):
    """Create a new batch"""
    name: Optional[str] = Field(None, max_length=200)
    notice_types: Optional[list[PrintNoticeType]] = None
    auto_close_hours: Optional[int] = Field(None, ge=1, le=168)


class PrintNoticeBatchAddNotices(BaseModel):
    """Add notices to a batch"""
    notice_ids: list[int] = Field(..., min_length=1)


class PrintNoticeBatchResponse(BaseModel):
    """Batch response"""
    id: int
    batch_number: str
    name: Optional[str] = None
    status: PrintNoticeBatchStatus
    notice_types: Optional[list[str]] = None
    auto_close_at: Optional[datetime] = None
    notice_count: int
    page_count: int
    total_print_cost: Decimal
    total_postage_cost: Decimal
    total_cost: Decimal
    merged_pdf_path: Optional[str] = None
    manifest_pdf_path: Optional[str] = None
    opened_at: datetime
    closed_at: Optional[datetime] = None
    printed_at: Optional[datetime] = None
    mailed_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime | None = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PrintNoticeBatchDetailResponse(PrintNoticeBatchResponse):
    """Batch detail with notices"""
    notices: list[PrintNoticeResponse] = []


class PrintNoticeBatchListResponse(BaseModel):
    """List of batches"""
    items: list[PrintNoticeBatchResponse]
    total: int
    limit: int
    offset: int


class BatchMergeResult(BaseModel):
    """Result of merging notices in a batch"""
    merged_count: int
    total_savings: float


class BatchPDFGenerationResult(BaseModel):
    """Result of generating PDFs for a batch"""
    generated_count: int
    total_pages: int
    manifest_path: str


# ============================================================================
# Returned Mail Schemas
# ============================================================================

class ReturnedMailRequest(StrictInputSchema):
    """Mark a notice as returned mail"""
    return_reason: str = Field(..., max_length=255)
    update_patron_address: bool = True


class ReturnedMailBulkRequest(StrictInputSchema):
    """Mark multiple notices as returned mail"""
    notice_ids: list[int] = Field(..., min_length=1)
    return_reason: str = Field(..., max_length=255)
    update_patron_addresses: bool = True


# ============================================================================
# Cost Configuration Schemas
# ============================================================================

class CostConfigUpdate(StrictInputSchema):
    """Update cost configuration"""
    cost_per_page: Optional[Decimal] = Field(None, ge=0)
    first_class_letter: Optional[Decimal] = Field(None, ge=0)
    first_class_large_envelope: Optional[Decimal] = Field(None, ge=0)
    presort_standard: Optional[Decimal] = Field(None, ge=0)
    large_envelope_page_threshold: Optional[int] = Field(None, ge=1)
    notes: Optional[str] = None


class CostConfigResponse(BaseModel):
    """Cost configuration response"""
    id: int
    cost_per_page: Decimal
    first_class_letter: Decimal
    first_class_large_envelope: Decimal
    presort_standard: Decimal
    large_envelope_page_threshold: int
    is_active: bool
    effective_from: datetime
    effective_to: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime | None = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============================================================================
# Notice History Schemas
# ============================================================================

class PrintNoticeHistoryResponse(BaseModel):
    """Notice history response"""
    id: int
    notice_id: Optional[int] = None
    batch_id: Optional[int] = None
    patron_id: Optional[int] = None
    patron_name: str
    patron_library_card: Optional[str] = None
    notice_type: PrintNoticeType
    subject: str
    mailing_address: str
    final_status: str
    mailed_at: Optional[datetime] = None
    returned: bool
    return_reason: Optional[str] = None
    total_cost: Decimal
    context_summary: Optional[str] = None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class PrintNoticeHistoryListResponse(BaseModel):
    """List of notice history"""
    items: list[PrintNoticeHistoryResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Cost Summary Schemas
# ============================================================================

class CostSummaryRequest(StrictInputSchema):
    """Request for cost summary"""
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class CostSummaryResponse(BaseModel):
    """Cost summary response"""
    total_notices: int
    total_cost: float
    returned_count: int
    return_rate: float
    period_start: Optional[datetime] = None
    period_end: Optional[datetime] = None


# ============================================================================
# Patron Notice Preference Schemas
# ============================================================================

class PatronNoticePreferenceUpdate(StrictInputSchema):
    """Update patron's notice preference"""
    notice_preference: NoticePreference
    address_line1: Optional[str] = Field(None, max_length=100)
    address_line2: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)


class PatronAddressStatusUpdate(StrictInputSchema):
    """Update patron's address status"""
    address_status: AddressStatus
    notes: Optional[str] = None
