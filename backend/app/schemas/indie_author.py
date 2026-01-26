"""
Pydantic schemas for the Indie Author Portal API.
"""
from pydantic import BaseModel, Field, HttpUrl, field_validator
from datetime import datetime
from typing import Optional
from ..models.indie_author import (
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, ReviewDecision, ReviewType, BorrowStatus
)


# ============================================================================
# Indie Author Schemas
# ============================================================================

class IndieAuthorBase(BaseModel):
    """Base schema for indie author data"""
    pen_name: str = Field(..., min_length=2, max_length=255)
    bio: Optional[str] = Field(None, max_length=5000)
    website_url: Optional[str] = Field(None, max_length=500)
    goodreads_url: Optional[str] = Field(None, max_length=500)
    amazon_author_url: Optional[str] = Field(None, max_length=500)


class IndieAuthorCreate(IndieAuthorBase):
    """Schema for creating a new indie author profile"""
    agreement_accepted: bool = Field(..., description="Must accept author agreement")

    @field_validator('agreement_accepted')
    @classmethod
    def must_accept_agreement(cls, v: bool) -> bool:
        if not v:
            raise ValueError('You must accept the author agreement to register')
        return v


class IndieAuthorUpdate(BaseModel):
    """Schema for updating indie author profile"""
    pen_name: Optional[str] = Field(None, min_length=2, max_length=255)
    bio: Optional[str] = Field(None, max_length=5000)
    profile_image_url: Optional[str] = Field(None, max_length=500)
    website_url: Optional[str] = Field(None, max_length=500)
    goodreads_url: Optional[str] = Field(None, max_length=500)
    amazon_author_url: Optional[str] = Field(None, max_length=500)


class IndieAuthorResponse(IndieAuthorBase):
    """Schema for author response"""
    id: int
    user_id: int
    profile_image_url: Optional[str] = None
    verification_status: AuthorVerificationStatus
    verification_score: float
    agreement_accepted: bool
    agreement_accepted_at: Optional[datetime] = None
    total_submissions: int
    approved_books: int
    total_borrows: int
    trust_level: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class IndieAuthorPublicResponse(BaseModel):
    """Public-facing author profile (limited info)"""
    id: int
    pen_name: str
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    website_url: Optional[str] = None
    goodreads_url: Optional[str] = None
    approved_books: int
    total_borrows: int
    trust_level: int

    class Config:
        from_attributes = True


class IndieAuthorVerificationRequest(BaseModel):
    """Staff request to verify/reject an author"""
    decision: AuthorVerificationStatus = Field(..., description="Verification decision")
    notes: Optional[str] = Field(None, max_length=2000)

    @field_validator('decision')
    @classmethod
    def valid_decision(cls, v: AuthorVerificationStatus) -> AuthorVerificationStatus:
        if v not in [AuthorVerificationStatus.VERIFIED, AuthorVerificationStatus.REJECTED]:
            raise ValueError('Decision must be either verified or rejected')
        return v


# ============================================================================
# Indie Ebook Schemas
# ============================================================================

class IndieEbookBase(BaseModel):
    """Base schema for indie ebook"""
    title: str = Field(..., min_length=1, max_length=500)
    description: str = Field(..., min_length=50, max_length=10000)
    genre: Optional[str] = Field(None, max_length=100)
    subjects: list[str] = Field(default_factory=list, max_length=10)
    language: str = Field(default="en", max_length=10)
    isbn: Optional[str] = Field(None, max_length=20)
    publication_year: Optional[int] = Field(None, ge=1900, le=2100)
    content_rating: ContentRating = ContentRating.GENERAL
    content_warnings: list[str] = Field(default_factory=list, max_length=20)


class IndieEbookCreate(IndieEbookBase):
    """Schema for creating a new ebook (metadata only, file uploaded separately)"""
    pass


class IndieEbookUpdate(BaseModel):
    """Schema for updating ebook metadata"""
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = Field(None, min_length=50, max_length=10000)
    cover_url: Optional[str] = Field(None, max_length=500)
    genre: Optional[str] = Field(None, max_length=100)
    subjects: Optional[list[str]] = Field(None, max_length=10)
    language: Optional[str] = Field(None, max_length=10)
    isbn: Optional[str] = Field(None, max_length=20)
    publication_year: Optional[int] = Field(None, ge=1900, le=2100)
    content_rating: Optional[ContentRating] = None
    content_warnings: Optional[list[str]] = Field(None, max_length=20)


class IndieEbookLendingConfig(BaseModel):
    """Schema for updating lending configuration"""
    lending_enabled: Optional[bool] = None
    total_copies: Optional[int] = Field(None, ge=1, le=100)
    borrow_duration_days: Optional[int] = Field(None, ge=1, le=60)


class IndieEbookResponse(IndieEbookBase):
    """Full ebook response for author"""
    id: int
    author_id: int
    cover_url: Optional[str] = None
    file_format: Optional[EbookFormat] = None
    file_size_bytes: Optional[int] = None
    word_count: Optional[int] = None
    page_count_estimate: Optional[int] = None

    submission_status: EbookSubmissionStatus
    submitted_at: Optional[datetime] = None
    ai_quality_score: Optional[float] = None
    ai_flagged_issues: list = Field(default_factory=list)
    staff_review_notes: Optional[str] = None
    rejection_reason: Optional[str] = None

    lending_enabled: bool
    total_copies: int
    borrow_duration_days: int
    total_borrows: int
    current_borrows: int
    average_rating: Optional[float] = None
    rating_count: int

    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class IndieEbookPublicResponse(BaseModel):
    """Public catalog view of an ebook"""
    id: int
    title: str
    description: str
    cover_url: Optional[str] = None
    genre: Optional[str] = None
    subjects: list[str] = Field(default_factory=list)
    language: str
    word_count: Optional[int] = None
    content_rating: ContentRating
    content_warnings: list[str] = Field(default_factory=list)

    author_id: int
    author_pen_name: str

    available_copies: int
    total_copies: int
    borrow_duration_days: int
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int

    class Config:
        from_attributes = True


class IndieEbookListResponse(BaseModel):
    """Paginated list of ebooks"""
    items: list[IndieEbookPublicResponse]
    total: int
    page: int
    per_page: int
    pages: int


# ============================================================================
# Submission Review Schemas
# ============================================================================

class StaffReviewRequest(BaseModel):
    """Staff review decision for an ebook"""
    decision: ReviewDecision
    notes: Optional[str] = Field(None, max_length=5000)
    rejection_reason: Optional[str] = Field(None, max_length=2000)

    @field_validator('rejection_reason')
    @classmethod
    def rejection_needs_reason(cls, v: Optional[str], info) -> Optional[str]:
        if info.data.get('decision') == ReviewDecision.REJECT and not v:
            raise ValueError('Rejection reason is required when rejecting')
        return v


class EbookReviewResponse(BaseModel):
    """Response schema for a review entry"""
    id: int
    ebook_id: int
    review_type: ReviewType
    reviewer_id: Optional[int] = None
    decision: ReviewDecision
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class StaffReviewQueueItem(BaseModel):
    """Item in the staff review queue"""
    ebook_id: int
    title: str
    author_pen_name: str
    author_trust_level: int
    submitted_at: datetime
    ai_quality_score: Optional[float] = None
    ai_flagged_issues: list = Field(default_factory=list)
    content_rating: ContentRating
    file_format: Optional[EbookFormat] = None
    word_count: Optional[int] = None


class StaffReviewQueueResponse(BaseModel):
    """Paginated staff review queue"""
    items: list[StaffReviewQueueItem]
    total: int
    page: int
    per_page: int


# ============================================================================
# Borrow Schemas
# ============================================================================

class BorrowRequest(BaseModel):
    """Request to borrow an ebook"""
    ebook_id: int


class BorrowResponse(BaseModel):
    """Response after borrowing"""
    id: int
    ebook_id: int
    ebook_title: str
    borrowed_at: datetime
    due_at: datetime
    access_token: str
    download_url: str
    status: BorrowStatus

    class Config:
        from_attributes = True


class ActiveBorrowResponse(BaseModel):
    """User's active borrow"""
    id: int
    ebook_id: int
    ebook_title: str
    ebook_cover_url: Optional[str] = None
    author_pen_name: str
    borrowed_at: datetime
    due_at: datetime
    status: BorrowStatus
    download_count: int
    max_downloads: int

    class Config:
        from_attributes = True


class ReturnRequest(BaseModel):
    """Request to return an ebook"""
    rating: Optional[int] = Field(None, ge=1, le=5, description="Optional 1-5 star rating")


class WaitlistResponse(BaseModel):
    """Waitlist position response"""
    ebook_id: int
    ebook_title: str
    position: int
    estimated_wait_days: Optional[int] = None
    created_at: datetime


# ============================================================================
# AI Review Schemas
# ============================================================================

class AIReviewResult(BaseModel):
    """Result from AI content review"""
    quality_score: float = Field(..., ge=0, le=100)
    plagiarism_detected: bool
    plagiarism_score: float = Field(..., ge=0, le=100)
    public_domain_match: bool
    public_domain_title: Optional[str] = None
    content_appropriate: bool
    content_issues: list[str] = Field(default_factory=list)
    ai_generated_likelihood: float = Field(..., ge=0, le=100)
    recommendation: ReviewDecision
    detailed_analysis: dict = Field(default_factory=dict)


# ============================================================================
# Author Dashboard Schemas
# ============================================================================

class AuthorDashboardStats(BaseModel):
    """Statistics for author dashboard"""
    total_books: int
    published_books: int
    pending_review: int
    total_borrows: int
    current_borrows: int
    average_rating: Optional[float] = None
    total_ratings: int
    trust_level: int
    verification_status: AuthorVerificationStatus


class AuthorEbookSummary(BaseModel):
    """Summary of an ebook for author dashboard"""
    id: int
    title: str
    cover_url: Optional[str] = None
    submission_status: EbookSubmissionStatus
    total_borrows: int
    current_borrows: int
    average_rating: Optional[float] = None
    rating_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# File Upload Schemas
# ============================================================================

class FileUploadResponse(BaseModel):
    """Response after file upload"""
    success: bool
    file_format: EbookFormat
    file_size_bytes: int
    file_hash: str
    word_count: Optional[int] = None
    page_count_estimate: Optional[int] = None
    message: str


class FileValidationError(BaseModel):
    """Error response for file validation"""
    error: str
    details: Optional[dict] = None


# ============================================================================
# MARC Cataloging Schemas
# ============================================================================

class MARCNoteField(BaseModel):
    """A custom MARC note field"""
    field: str = Field(..., pattern=r"^[0-9]{3}$", description="MARC field tag (e.g., 500)")
    value: str = Field(..., min_length=1, max_length=2000)


class MARCEnhancementRequest(BaseModel):
    """Staff request to enhance MARC cataloging data"""
    lcsh_subjects: Optional[list[str]] = Field(None, max_length=20, description="Library of Congress Subject Headings")
    lc_call_number: Optional[str] = Field(None, max_length=50, description="LC Call Number (e.g., PS3557.R3355)")
    dewey_number: Optional[str] = Field(None, max_length=20, description="Dewey Decimal (e.g., 813.54)")
    marc_notes: Optional[list[MARCNoteField]] = Field(None, max_length=10, description="Additional MARC notes")


class MARCDataResponse(BaseModel):
    """MARC cataloging data for an ebook"""
    ebook_id: int
    title: str
    author_pen_name: str
    control_number: str
    leader: str
    field_008: str
    lcsh_subjects: list[str] = Field(default_factory=list)
    lc_call_number: Optional[str] = None
    dewey_number: Optional[str] = None
    marc_notes: list[MARCNoteField] = Field(default_factory=list)
    cataloged_by: Optional[str] = None
    cataloged_at: Optional[datetime] = None
    marc_exported: bool = False
    marc_exported_at: Optional[datetime] = None


class MARCExportRequest(BaseModel):
    """Request for MARC export"""
    ebook_ids: list[int] = Field(..., min_length=1, max_length=100)
    format: str = Field("marc21", pattern=r"^(marc21|marcxml|dublin_core)$")


class MARCExportResponse(BaseModel):
    """Response for MARC export"""
    format: str
    record_count: int
    content_type: str
    filename: str
