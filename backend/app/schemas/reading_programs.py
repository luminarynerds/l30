# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Reading Programs API Schemas

This module provides Pydantic models for reading program-related entities including
prizes, certificates, leaderboards, and associated response schemas.

It includes:
1. Prize Schemas - For managing reading incentives and rewards
2. Certificate Schemas - For program completion certificates
3. Leaderboard Schemas - For tracking and displaying user rankings
4. Pagination and Error Schemas - Common response wrappers
5. Utility Enums - For status and type classifications

All schemas use `from_attributes = True` for SQLAlchemy ORM compatibility.

Example Usage:
    from schemas.reading_programs import PrizeResponse, CertificateTemplateResponse
    from schemas.reading_programs import LeaderboardEntryResponse

    # Create a prize
    prize_data = PrizeCreate(
        name="Gold Medal",
        description="Awarded for 50 books read",
        prize_type="badge",
        threshold_type="books",
        threshold_value=50,
        program_id=1,
        available_from=date.today(),
        available_until=date(2026, 12, 31)
    )
"""

from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

from ._base import StrictInputSchema


# ============================================================================
# Enums for Status and Type Classifications
# ============================================================================


class PrizeType(str, Enum):
    """Types of prizes available in reading programs."""
    PHYSICAL = "physical"
    DIGITAL = "digital"
    EXPERIENCE = "experience"
    CERTIFICATE = "certificate"
    BADGE = "badge"


class ThresholdType(str, Enum):
    """Metrics used to determine prize eligibility."""
    BOOKS = "books"
    MINUTES = "minutes"
    PAGES = "pages"
    STREAK = "streak"


class RedemptionStatus(str, Enum):
    """Status of a prize redemption."""
    PENDING = "pending"
    APPROVED = "approved"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class LeaderboardType(str, Enum):
    """Types of leaderboards available."""
    PROGRAM = "program"
    REGIONAL = "regional"
    AGE_GROUP = "age_group"
    GLOBAL = "global"
    SCHOOL = "school"


class LeaderboardPeriod(str, Enum):
    """Time periods for leaderboard rankings."""
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"
    ALL_TIME = "all_time"


# ============================================================================
# Prize Schemas
# ============================================================================


class PrizeBase(BaseModel):
    """Base model for prize data."""

    name: str = Field(..., max_length=255, description="Name of the prize")
    description: Optional[str] = Field(
        None, description="Detailed description of the prize"
    )
    prize_type: str = Field(
        ...,
        description="Type of prize: physical, digital, experience, certificate, or badge"
    )
    prize_value: Optional[str] = Field(
        None, max_length=500, description="Monetary or point value of the prize"
    )
    image_url: Optional[str] = Field(
        None, description="URL to prize image or icon"
    )
    threshold_type: str = Field(
        ...,
        description="Metric for earning the prize: books, minutes, pages, or streak"
    )
    threshold_value: int = Field(
        ..., gt=0, description="Number of threshold units required to earn the prize"
    )
    quantity_available: Optional[int] = Field(
        None, ge=1, description="Total quantity of this prize available"
    )
    is_active: bool = Field(
        default=True, description="Whether the prize is currently active"
    )
    available_from: date = Field(
        ..., description="Date when the prize becomes available"
    )
    available_until: date = Field(
        ..., description="Date when the prize is no longer available"
    )


class PrizeCreate(StrictInputSchema, PrizeBase):
    """Schema for creating a new prize."""

    program_id: int = Field(..., description="ID of the reading program")
    sort_order: int = Field(
        default=0, description="Sort order for display purposes"
    )
    notes: Optional[str] = Field(None, description="Internal notes about the prize")

    @field_validator("available_until")
    @classmethod
    def validate_dates(cls, v, info):
        """Ensure available_until is after available_from."""
        if "available_from" in info.data and v < info.data["available_from"]:
            raise ValueError("available_until must be after available_from")
        return v


class PrizeResponse(PrizeBase):
    """Schema for prize response data."""

    id: int = Field(..., description="Unique prize identifier")
    program_id: int = Field(..., description="ID of the reading program")
    quantity_redeemed: int = Field(
        default=0, description="Number of this prize already redeemed"
    )
    remaining_quantity: Optional[int] = Field(
        None, description="Number of this prize still available"
    )
    is_available_now: bool = Field(
        ..., description="Whether the prize is currently available for earning"
    )
    created_at: datetime = Field(..., description="When the prize was created")
    updated_at: datetime = Field(..., description="When the prize was last updated")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "program_id": 1,
                "name": "Gold Medal Badge",
                "description": "Earned for reading 50 books",
                "prize_type": "badge",
                "prize_value": None,
                "image_url": "https://example.com/medals/gold.png",
                "threshold_type": "books",
                "threshold_value": 50,
                "quantity_available": 1000,
                "quantity_redeemed": 45,
                "remaining_quantity": 955,
                "is_active": True,
                "is_available_now": True,
                "available_from": "2026-01-01",
                "available_until": "2026-12-31",
                "created_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-02-20T10:30:45Z"
            }
        }


class RedemptionResponse(BaseModel):
    """Schema for prize redemption response data."""

    id: int = Field(..., description="Unique redemption identifier")
    prize_id: int = Field(..., description="ID of the redeemed prize")
    user_id: int = Field(..., description="ID of the user redeeming the prize")
    verification_code: str = Field(
        ..., description="Unique code for verifying redemption"
    )
    status: RedemptionStatus = Field(
        ..., description="Current status of the redemption"
    )
    claimed_at: datetime = Field(
        ..., description="When the user claimed the prize"
    )
    approved_at: Optional[datetime] = Field(
        None, description="When the redemption was approved"
    )
    delivered_at: Optional[datetime] = Field(
        None, description="When the prize was delivered to the user"
    )
    delivery_method: Optional[str] = Field(
        None, description="How the prize was/will be delivered"
    )
    tracking_info: Optional[str] = Field(
        None, description="Tracking information for physical deliveries"
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "prize_id": 5,
                "user_id": 123,
                "verification_code": "VER-2026-ABC123XYZ",
                "status": "approved",
                "claimed_at": "2026-02-15T14:30:00Z",
                "approved_at": "2026-02-16T09:00:00Z",
                "delivered_at": None,
                "delivery_method": "email",
                "tracking_info": None
            }
        }


# ============================================================================
# Certificate Schemas
# ============================================================================


class CertificateTemplateBase(BaseModel):
    """Base model for certificate template data."""

    name: str = Field(..., max_length=255, description="Name of the certificate template")
    description: Optional[str] = Field(
        None, description="Description of the template"
    )
    title_text: str = Field(
        ..., description="Main title text on the certificate"
    )
    congratulations_text: str = Field(
        ..., description="Congratulations message on the certificate"
    )
    recognition_text: str = Field(
        ..., description="Recognition/achievement text"
    )
    background_color: str = Field(
        default="#FFFFFF", description="Background color in hex format"
    )
    accent_color: str = Field(
        default="#0066CC", description="Accent/primary color in hex format"
    )
    include_logo: bool = Field(
        default=True, description="Whether to include institution logo"
    )
    include_seal: bool = Field(
        default=True, description="Whether to include official seal"
    )


class CertificateTemplateCreate(StrictInputSchema, CertificateTemplateBase):
    """Schema for creating a new certificate template."""

    program_id: Optional[int] = Field(
        None, description="ID of the reading program (None for shared templates)"
    )
    template_file_url: Optional[str] = Field(
        None, description="URL to custom template file"
    )


class CertificateTemplateResponse(CertificateTemplateBase):
    """Schema for certificate template response data."""

    id: int = Field(..., description="Unique template identifier")
    program_id: Optional[int] = Field(
        None, description="ID of the reading program or None for shared templates"
    )
    is_active: bool = Field(
        ..., description="Whether the template is currently active"
    )
    is_default: bool = Field(
        ..., description="Whether this is the default template for the program"
    )
    created_at: datetime = Field(..., description="When the template was created")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "program_id": 1,
                "name": "Standard Completion Certificate",
                "description": "Certificate for program completion",
                "title_text": "Certificate of Completion",
                "congratulations_text": "Congratulations on your achievement!",
                "recognition_text": "This certifies that you have successfully completed the reading program",
                "background_color": "#FFFFFF",
                "accent_color": "#0066CC",
                "include_logo": True,
                "include_seal": True,
                "is_active": True,
                "is_default": True,
                "created_at": "2026-01-01T00:00:00Z"
            }
        }


class CompletionCertificateResponse(BaseModel):
    """Schema for issued completion certificate response data."""

    id: int = Field(..., description="Unique certificate identifier")
    certificate_code: str = Field(
        ..., description="Unique code for certificate verification"
    )
    user_id: int = Field(..., description="ID of the certificate recipient")
    program_id: int = Field(..., description="ID of the reading program")
    completion_date: date = Field(
        ..., description="Date when the program was completed"
    )
    reading_goal_achieved: int = Field(
        ..., description="Number of reading goal units achieved"
    )
    reading_goal_target: int = Field(
        ..., description="Target reading goal for the program"
    )
    issued_at: datetime = Field(
        ..., description="When the certificate was issued"
    )
    certificate_pdf_url: Optional[str] = Field(
        None, description="URL to download the certificate PDF"
    )
    is_verified: bool = Field(
        ..., description="Whether the certificate has been verified"
    )
    verified_at: Optional[datetime] = Field(
        None, description="When the certificate was verified"
    )
    emailed_to: Optional[str] = Field(
        None, description="Email address the certificate was sent to"
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "certificate_code": "CERT-2026-ABC123DEF456",
                "user_id": 123,
                "program_id": 1,
                "completion_date": "2026-02-15",
                "reading_goal_achieved": 52,
                "reading_goal_target": 50,
                "issued_at": "2026-02-16T10:00:00Z",
                "certificate_pdf_url": "https://example.com/certs/cert-123.pdf",
                "is_verified": True,
                "verified_at": "2026-02-16T10:30:00Z",
                "emailed_to": "user@example.com"
            }
        }


# ============================================================================
# Leaderboard Schemas
# ============================================================================


class LeaderboardBase(BaseModel):
    """Base model for leaderboard data."""

    name: str = Field(..., max_length=255, description="Name of the leaderboard")
    description: Optional[str] = Field(
        None, description="Description of the leaderboard"
    )
    leaderboard_type: LeaderboardType = Field(
        ..., description="Type of leaderboard"
    )
    period: LeaderboardPeriod = Field(
        ..., description="Time period for the rankings"
    )
    metric: str = Field(
        ..., description="Metric being ranked: books, minutes, points, or pages"
    )
    period_start: date = Field(
        ..., description="Start date of the leaderboard period"
    )
    period_end: date = Field(
        ..., description="End date of the leaderboard period"
    )
    is_active: bool = Field(
        default=True, description="Whether the leaderboard is active"
    )
    is_public: bool = Field(
        default=True, description="Whether the leaderboard is publicly visible"
    )
    min_entries_to_rank: int = Field(
        default=1, description="Minimum entries required to appear on leaderboard"
    )
    show_top_n: int = Field(
        default=100, description="Number of top entries to display"
    )


class LeaderboardCreate(StrictInputSchema, LeaderboardBase):
    """Schema for creating a new leaderboard."""

    program_id: Optional[int] = Field(
        None, description="ID of the reading program"
    )
    region_id: Optional[int] = Field(
        None, description="ID of the region for regional leaderboard"
    )
    branch_id: Optional[int] = Field(
        None, description="ID of the branch for branch leaderboard"
    )
    age_group: Optional[str] = Field(
        None, description="Age group for age-based leaderboard"
    )
    school_partner_id: Optional[int] = Field(
        None, description="ID of school partner for school leaderboard"
    )

    @field_validator("period_end")
    @classmethod
    def validate_period_dates(cls, v, info):
        """Ensure period_end is after period_start."""
        if "period_start" in info.data and v < info.data["period_start"]:
            raise ValueError("period_end must be after period_start")
        return v


class LeaderboardEntryResponse(BaseModel):
    """Schema for leaderboard entry response data."""

    id: int = Field(..., description="Unique leaderboard entry identifier")
    leaderboard_id: int = Field(..., description="ID of the leaderboard")
    user_id: int = Field(..., description="ID of the ranked user")
    rank: int = Field(..., ge=1, description="Current rank on the leaderboard")
    score: int = Field(..., ge=0, description="User's score/metric value")
    percentile: Optional[int] = Field(
        None, ge=0, le=100, description="User's percentile ranking"
    )
    is_top_10: bool = Field(
        default=False, description="Whether user is in top 10"
    )
    is_top_50: bool = Field(
        default=False, description="Whether user is in top 50"
    )
    is_top_100: bool = Field(
        default=False, description="Whether user is in top 100"
    )
    is_champion: bool = Field(
        default=False, description="Whether user is the champion (rank 1)"
    )
    previous_rank: Optional[int] = Field(
        None, description="User's rank in the previous period"
    )
    rank_change: Optional[int] = Field(
        None, description="Change in rank from previous period (positive = improved)"
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "leaderboard_id": 1,
                "user_id": 123,
                "rank": 5,
                "score": 45,
                "percentile": 95,
                "is_top_10": True,
                "is_top_50": True,
                "is_top_100": True,
                "is_champion": False,
                "previous_rank": 7,
                "rank_change": 2
            }
        }


class LeaderboardResponse(LeaderboardBase):
    """Schema for leaderboard response data with entries."""

    id: int = Field(..., description="Unique leaderboard identifier")
    program_id: Optional[int] = Field(
        None, description="ID of the reading program"
    )
    created_at: datetime = Field(..., description="When the leaderboard was created")
    entries: List[LeaderboardEntryResponse] = Field(
        default=[], description="List of leaderboard entries"
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "name": "February 2026 Books Read",
                "description": "Top readers for February 2026",
                "leaderboard_type": "program",
                "period": "monthly",
                "metric": "books",
                "period_start": "2026-02-01",
                "period_end": "2026-02-28",
                "program_id": 1,
                "is_active": True,
                "is_public": True,
                "min_entries_to_rank": 1,
                "show_top_n": 100,
                "created_at": "2026-02-01T00:00:00Z",
                "entries": []
            }
        }


# ============================================================================
# Pagination and List Schemas
# ============================================================================


class PaginationParams(StrictInputSchema):
    """Parameters for paginated list requests."""

    skip: int = Field(
        default=0, ge=0, description="Number of items to skip"
    )
    limit: int = Field(
        default=50, ge=1, le=1000, description="Maximum items to return"
    )

    @field_validator("limit")
    @classmethod
    def validate_limit(cls, v):
        """Ensure limit does not exceed maximum."""
        if v > 1000:
            raise ValueError("Limit cannot exceed 1000")
        return v


class PrizeListResponse(BaseModel):
    """Schema for list of prizes response."""

    total: int = Field(..., ge=0, description="Total number of prizes")
    items: List[PrizeResponse] = Field(
        default=[], description="List of prize items"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "total": 2,
                "items": [
                    {
                        "id": 1,
                        "program_id": 1,
                        "name": "Gold Medal Badge",
                        "description": "Earned for reading 50 books",
                        "prize_type": "badge",
                        "prize_value": None,
                        "image_url": "https://example.com/medals/gold.png",
                        "threshold_type": "books",
                        "threshold_value": 50,
                        "quantity_available": 1000,
                        "quantity_redeemed": 45,
                        "remaining_quantity": 955,
                        "is_active": True,
                        "is_available_now": True,
                        "available_from": "2026-01-01",
                        "available_until": "2026-12-31",
                        "created_at": "2026-01-01T00:00:00Z",
                        "updated_at": "2026-02-20T10:30:45Z"
                    }
                ]
            }
        }


class CertificateListResponse(BaseModel):
    """Schema for list of certificates response."""

    total: int = Field(..., ge=0, description="Total number of certificates")
    items: List[CompletionCertificateResponse] = Field(
        default=[], description="List of certificate items"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "total": 1,
                "items": [
                    {
                        "id": 1,
                        "certificate_code": "CERT-2026-ABC123DEF456",
                        "user_id": 123,
                        "program_id": 1,
                        "completion_date": "2026-02-15",
                        "reading_goal_achieved": 52,
                        "reading_goal_target": 50,
                        "issued_at": "2026-02-16T10:00:00Z",
                        "certificate_pdf_url": "https://example.com/certs/cert-123.pdf",
                        "is_verified": True,
                        "verified_at": "2026-02-16T10:30:00Z",
                        "emailed_to": "user@example.com"
                    }
                ]
            }
        }


class LeaderboardListResponse(BaseModel):
    """Schema for list of leaderboards response."""

    total: int = Field(..., ge=0, description="Total number of leaderboards")
    items: List[LeaderboardResponse] = Field(
        default=[], description="List of leaderboard items"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "total": 1,
                "items": [
                    {
                        "id": 1,
                        "name": "February 2026 Books Read",
                        "description": "Top readers for February 2026",
                        "leaderboard_type": "program",
                        "period": "monthly",
                        "metric": "books",
                        "period_start": "2026-02-01",
                        "period_end": "2026-02-28",
                        "program_id": 1,
                        "is_active": True,
                        "is_public": True,
                        "min_entries_to_rank": 1,
                        "show_top_n": 100,
                        "created_at": "2026-02-01T00:00:00Z",
                        "entries": []
                    }
                ]
            }
        }


# ============================================================================
# Error Response Schemas
# ============================================================================


class ErrorResponse(BaseModel):
    """Standard error response for API errors."""

    detail: str = Field(..., description="Human-readable error message")
    error_code: Optional[str] = Field(
        None, description="Machine-readable error code"
    )
    timestamp: datetime = Field(
        default_factory=datetime.utcnow,
        description="When the error occurred"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "detail": "Prize not found",
                "error_code": "PRIZE_NOT_FOUND",
                "timestamp": "2026-02-20T10:30:45.123456Z"
            }
        }
