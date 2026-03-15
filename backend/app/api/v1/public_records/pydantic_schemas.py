"""
Public Records Request API Endpoints.

Handles FOIA and state public records requests.
Access restricted to STAFF, ADMIN, and SUPER_ADMIN roles.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.public_records_request import (
    ExemptionType,
    JurisdictionType,
    PublicRecordsRequestStatus,
    PublicRecordsRequestType,
)
from ....models.user import User, UserRole
from ....services.public_records_service import PublicRecordsService
from ..auth import get_current_user


router = APIRouter()



class PublicRecordsRequestCreate(BaseModel):
    """Schema for creating a new public records request."""
    request_type: PublicRecordsRequestType
    jurisdiction: JurisdictionType
    requester_name: str = Field(..., min_length=1, max_length=200)
    requester_email: Optional[str] = Field(None, max_length=255)
    requester_phone: Optional[str] = Field(None, max_length=50)
    requester_organization: Optional[str] = Field(None, max_length=255)
    requester_address: Optional[str] = None
    is_media: bool = False
    is_commercial: bool = False
    date_received: datetime
    description: str = Field(..., min_length=10)
    records_date_range_start: Optional[date] = None
    records_date_range_end: Optional[date] = None
    preferred_format: Optional[str] = Field(None, max_length=100)


class PublicRecordsRequestUpdate(BaseModel):
    """Schema for updating a public records request."""
    requester_name: Optional[str] = Field(None, max_length=200)
    requester_email: Optional[str] = Field(None, max_length=255)
    requester_phone: Optional[str] = Field(None, max_length=50)
    requester_organization: Optional[str] = Field(None, max_length=255)
    requester_address: Optional[str] = None
    description: Optional[str] = None
    records_date_range_start: Optional[date] = None
    records_date_range_end: Optional[date] = None
    preferred_format: Optional[str] = Field(None, max_length=100)
    internal_notes: Optional[str] = None


class StatusUpdate(BaseModel):
    """Schema for updating status."""
    status: PublicRecordsRequestStatus
    notes: Optional[str] = None


class AssignmentUpdate(BaseModel):
    """Schema for assigning a request."""
    assign_to_id: int


class ExtensionRequest(BaseModel):
    """Schema for requesting an extension."""
    additional_days: int = Field(..., ge=1, le=60)
    reason: str = Field(..., min_length=10)


class FeeEstimate(BaseModel):
    """Schema for fee estimation."""
    pages: int = Field(..., ge=0)
    search_hours: float = Field(..., ge=0)
    review_hours: float = Field(..., ge=0)
    copy_fee_per_page: Optional[Decimal] = None
    search_fee_per_hour: Optional[Decimal] = None
    review_fee_per_hour: Optional[Decimal] = None


class FeeWaiver(BaseModel):
    """Schema for waiving fees."""
    reason: str = Field(..., min_length=10)


class FeePayment(BaseModel):
    """Schema for recording fee payment."""
    amount: Decimal = Field(..., ge=0)


class RedactionCreate(BaseModel):
    """Schema for adding a redaction."""
    document_name: str = Field(..., min_length=1, max_length=255)
    exemption_type: ExemptionType
    page_number: Optional[int] = None
    section_reference: Optional[str] = Field(None, max_length=255)
    exemption_description: Optional[str] = None
    redaction_description: Optional[str] = None


class ResponseRecord(BaseModel):
    """Schema for recording a response."""
    response_method: str = Field(..., max_length=100)
    records_provided_count: int = Field(0, ge=0)
    records_withheld_count: int = Field(0, ge=0)
    response_summary: Optional[str] = None
    denial_reason: Optional[str] = None
    exemptions_cited: Optional[list[str]] = None


class DenialRecord(BaseModel):
    """Schema for denying a request."""
    denial_reason: str = Field(..., min_length=10)
    exemptions_cited: list[str] = Field(..., min_items=1)


class AppealRecord(BaseModel):
    """Schema for recording an appeal."""
    notes: Optional[str] = None


class AppealDecision(BaseModel):
    """Schema for recording appeal decision."""
    decision: str = Field(..., pattern="^(upheld|overturned|partial)$")
    notes: Optional[str] = None


class NoteAdd(BaseModel):
    """Schema for adding a note."""
    note: str = Field(..., min_length=1)


class PublicRecordsRequestResponse(BaseModel):
    """Response schema for a public records request."""
    id: int
    tracking_number: str
    request_type: str
    jurisdiction: str
    requester_name: str
    requester_organization: Optional[str]
    requester_email: Optional[str]
    is_media: bool
    is_commercial: bool
    date_received: datetime
    date_acknowledged: Optional[datetime]
    description: str
    response_deadline: date
    extended_deadline: Optional[date]
    status: str
    assigned_to_id: Optional[int]
    fee_estimate: Optional[float]
    fee_waived: bool
    fee_paid: Optional[float]
    response_date: Optional[datetime]
    records_provided_count: Optional[int]
    records_withheld_count: Optional[int]
    appeal_filed: bool
    is_overdue: bool
    days_until_deadline: int
    created_at: datetime

    class Config:
        from_attributes = True


