# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for found items management API.

Request/response schemas for:
- Logging found items
- Uploading photos
- Managing storage locations
- Auto-matching to lost reports
- Claiming and verifying found items
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema

from app.models.found_items import (
    FoundItemStatus,
    MatchConfidenceLevel,
    ClaimVerificationStatus,
    DisposalMethod,
)


# ============================================================================
# Storage Location Schemas
# ============================================================================


class StorageLocationCreateRequest(StrictInputSchema):
    """Request to create a new storage location."""

    location_name: str = Field(..., min_length=1, max_length=200)
    location_code: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None
    branch: Optional[str] = None
    max_items: Optional[int] = None
    is_secure_storage: bool = False
    requires_verification: bool = False
    access_restricted: bool = False


class StorageLocationUpdateRequest(StrictInputSchema):
    """Request to update a storage location."""

    location_name: Optional[str] = None
    description: Optional[str] = None
    max_items: Optional[int] = None
    is_secure_storage: Optional[bool] = None
    requires_verification: Optional[bool] = None
    access_restricted: Optional[bool] = None
    is_active: Optional[bool] = None


class StorageLocationResponse(BaseModel):
    """Response for storage location data."""

    id: int
    location_name: str
    location_code: str
    description: Optional[str]
    branch: Optional[str]
    max_items: Optional[int]
    current_item_count: int
    is_secure_storage: bool
    requires_verification: bool
    access_restricted: bool
    is_active: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# ============================================================================
# Found Item Photo Schemas
# ============================================================================


class FoundItemPhotoResponse(BaseModel):
    """Response for found item photo data."""

    id: int
    photo_url: str
    photo_key: str
    is_primary: bool
    photo_notes: Optional[str]
    upload_timestamp: datetime
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ============================================================================
# Found Item Match Schemas
# ============================================================================


class FoundItemMatchResponse(BaseModel):
    """Response for found item match data."""

    id: int
    lost_item_record_id: int
    confidence_level: MatchConfidenceLevel
    match_score: Decimal
    matching_factors: Optional[dict]
    non_matching_factors: Optional[dict]
    is_confirmed: bool
    confirmation_notes: Optional[str]
    patron_notified: bool
    patron_notified_at: Optional[datetime]
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class ConfirmMatchRequest(StrictInputSchema):
    """Request to confirm a found/lost item match."""

    is_confirmed: bool
    confirmation_notes: Optional[str] = None


# ============================================================================
# Found Item Claim Verification Schemas
# ============================================================================


class ClaimVerificationResponse(BaseModel):
    """Response for found item claim verification data."""

    id: int
    found_item_id: int
    patron_id: int
    claim_statement: str
    date_claimed: datetime
    status: ClaimVerificationStatus
    identity_verified: bool
    verification_method: Optional[str]
    item_confirmed: bool
    confirmation_notes: Optional[str]
    distinctive_features_mentioned: Optional[dict]
    approval_decision: Optional[bool]
    picked_up_at: Optional[datetime]
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class FileClaimRequest(StrictInputSchema):
    """Request to file a claim for a found item."""

    claim_statement: str = Field(..., min_length=10, max_length=1000)
    distinctive_features: Optional[dict] = None


class VerifyClaimRequest(StrictInputSchema):
    """Request to verify a claim for a found item."""

    identity_verified: bool
    verification_method: str = Field(..., min_length=1, max_length=100)
    item_confirmed: bool
    confirmation_notes: Optional[str] = None


class ReviewClaimRequest(StrictInputSchema):
    """Request to approve/reject a claim."""

    approval_decision: bool
    rejection_reason: Optional[str] = None


class MarkPickupRequest(StrictInputSchema):
    """Request to mark a claimed item as picked up."""

    picked_up_by_id: int


# ============================================================================
# Found Item Schemas
# ============================================================================


class FoundItemCreateRequest(StrictInputSchema):
    """Request to log a new found item."""

    description: str = Field(..., min_length=10, max_length=500)
    category: str = Field(..., min_length=1, max_length=100)
    color: Optional[str] = None
    brand_or_label: Optional[str] = None
    size: Optional[str] = None
    condition: Optional[str] = None
    additional_details: Optional[str] = None
    location_found: str = Field(..., min_length=1, max_length=200)
    location_details: Optional[str] = None
    date_found: datetime
    storage_location_id: Optional[int] = None
    secure_storage_flag: bool = False
    estimated_value: Optional[Decimal] = None
    retention_period_days: int = Field(30, ge=1, le=365)
    staff_notes: Optional[str] = None


class FoundItemUpdateRequest(StrictInputSchema):
    """Request to update a found item."""

    description: Optional[str] = None
    category: Optional[str] = None
    color: Optional[str] = None
    brand_or_label: Optional[str] = None
    size: Optional[str] = None
    condition: Optional[str] = None
    additional_details: Optional[str] = None
    location_found: Optional[str] = None
    location_details: Optional[str] = None
    storage_location_id: Optional[int] = None
    secure_storage_flag: Optional[bool] = None
    estimated_value: Optional[Decimal] = None
    staff_notes: Optional[str] = None


class UpdateStorageLocationRequest(StrictInputSchema):
    """Request to move a found item to a different storage location."""

    storage_location_id: int


class DisposeFoundItemRequest(StrictInputSchema):
    """Request to dispose of a found item after retention period."""

    disposal_method: DisposalMethod
    disposal_notes: Optional[str] = None


class FoundItemResponse(BaseModel):
    """Response for found item data."""

    id: int
    description: str
    category: str
    color: Optional[str]
    brand_or_label: Optional[str]
    size: Optional[str]
    condition: Optional[str]
    additional_details: Optional[str]
    location_found: str
    location_details: Optional[str]
    date_found: datetime
    storage_location_id: Optional[int]
    storage_location: Optional[StorageLocationResponse] = None
    secure_storage_flag: bool
    estimated_value: Optional[Decimal]
    status: FoundItemStatus
    retention_period_days: int
    retention_end_date: datetime
    disposal_method: Optional[DisposalMethod]
    disposed_at: Optional[datetime]
    disposal_notes: Optional[str]
    staff_notes: Optional[str]
    photos: List[FoundItemPhotoResponse] = []
    matches: List[FoundItemMatchResponse] = []
    claim: Optional[ClaimVerificationResponse] = None
    found_by_id: int
    logged_by_id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


class FoundItemListResponse(BaseModel):
    """Response for paginated list of found items."""

    items: List[FoundItemResponse]
    total: int
    limit: int
    offset: int


class FoundItemSearchRequest(StrictInputSchema):
    """Request to search found items."""

    search_query: Optional[str] = None
    category: Optional[str] = None
    status: Optional[FoundItemStatus] = None
    location_found: Optional[str] = None
    date_found_from: Optional[datetime] = None
    date_found_to: Optional[datetime] = None
    secure_storage_only: bool = False
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)


class AutoMatchFoundItemRequest(StrictInputSchema):
    """Request to trigger auto-matching for a found item."""

    found_item_id: int


class AutoMatchResult(BaseModel):
    """Result of auto-matching found item to lost reports."""

    found_item_id: int
    matches: List[FoundItemMatchResponse]
    best_match: Optional[FoundItemMatchResponse]
    total_matches: int


class BulkUpdateStatusRequest(StrictInputSchema):
    """Request to bulk update status of multiple found items."""

    found_item_ids: List[int]
    new_status: FoundItemStatus


# ============================================================================
# Success Response Wrappers
# ============================================================================


class SuccessResponse(BaseModel):
    """Generic success response wrapper."""

    success: bool = True
    message: str
    data: Optional[dict] = None


class StorageLocationListResponse(BaseModel):
    """Response for paginated list of storage locations."""

    items: List[StorageLocationResponse]
    total: int
    limit: int
    offset: int
