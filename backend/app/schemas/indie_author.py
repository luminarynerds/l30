"""
Pydantic schemas for the Indie Author Portal API.
"""
# ──────────────────────────────────────────────────────────────────────────────
# Validation-Sync Report
# Frontend files that consume this schema's constraints:
#   - frontend/src/pages/IndieBookFormPage.tsx                    (title, description min/maxLength, isbn regex, publication_year ge/le, totalCopies max, borrowDays min/max)
#   - frontend/src/components/indie/IndieBookRatingModal.tsx      (review_text maxLength)
# ──────────────────────────────────────────────────────────────────────────────
import re
from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator
from datetime import datetime
from typing import Optional
from ..models.indie_author import (
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, ReviewDecision, ReviewType, BorrowStatus,
    AuthorApplicationStatus, ApplicationRejectionType
)


# ============================================================================
# ISBN Validation Utilities
# ============================================================================

def normalize_isbn(isbn: str) -> str:
    """
    Remove hyphens and spaces from ISBN, convert to uppercase.
    Returns the normalized ISBN string (digits only, or digits + X for ISBN-10).
    """
    return re.sub(r'[\s\-]', '', isbn).upper()


def validate_isbn10_check_digit(isbn: str) -> bool:
    """
    Validate ISBN-10 check digit.
    ISBN-10 uses a modulo 11 checksum. The check digit can be 0-9 or X (representing 10).
    Sum of (10-i) * digit[i] for i=0..9 must be divisible by 11.
    """
    if len(isbn) != 10:
        return False

    total = 0
    for i, char in enumerate(isbn):
        if char == 'X':
            if i != 9:  # X is only valid as the last character
                return False
            value = 10
        elif char.isdigit():
            value = int(char)
        else:
            return False
        total += (10 - i) * value

    return total % 11 == 0


def validate_isbn13_check_digit(isbn: str) -> bool:
    """
    Validate ISBN-13 check digit.
    ISBN-13 uses a modulo 10 checksum with alternating weights of 1 and 3.
    Sum of digit[i] * weight[i] for i=0..12 must be divisible by 10.
    """
    if len(isbn) != 13 or not isbn.isdigit():
        return False

    total = 0
    for i, char in enumerate(isbn):
        weight = 1 if i % 2 == 0 else 3
        total += int(char) * weight

    return total % 10 == 0


def validate_isbn(isbn: Optional[str]) -> Optional[str]:
    """
    Validate and normalize an ISBN.

    Accepts ISBN-10 and ISBN-13 formats with or without hyphens/spaces.
    Returns the normalized ISBN (digits only, uppercase X for ISBN-10 if applicable).
    Returns None if input is None or empty string.

    Raises ValueError with a clear message if the ISBN is invalid.
    """
    if isbn is None or isbn.strip() == '':
        return None

    normalized = normalize_isbn(isbn)

    if len(normalized) == 10:
        # Validate ISBN-10 format (9 digits + check digit which can be X)
        if not re.match(r'^[0-9]{9}[0-9X]$', normalized):
            raise ValueError(
                'Invalid ISBN-10 format. ISBN-10 must be 10 characters: '
                '9 digits followed by a digit or X.'
            )
        if not validate_isbn10_check_digit(normalized):
            raise ValueError(
                'Invalid ISBN-10 check digit. Please verify the ISBN is correct.'
            )
        return normalized

    elif len(normalized) == 13:
        # Validate ISBN-13 format (must start with 978 or 979)
        if not normalized.isdigit():
            raise ValueError(
                'Invalid ISBN-13 format. ISBN-13 must contain only digits.'
            )
        if not normalized.startswith(('978', '979')):
            raise ValueError(
                'Invalid ISBN-13 prefix. ISBN-13 must start with 978 or 979.'
            )
        if not validate_isbn13_check_digit(normalized):
            raise ValueError(
                'Invalid ISBN-13 check digit. Please verify the ISBN is correct.'
            )
        return normalized

    else:
        raise ValueError(
            f'Invalid ISBN length ({len(normalized)} characters). '
            'ISBN must be 10 or 13 characters (excluding hyphens and spaces).'
        )


# ============================================================================
# ISSN Validation Utilities
# ============================================================================

def normalize_issn(issn: str) -> str:
    """
    Remove hyphens and spaces from ISSN, convert to uppercase.
    Returns the normalized ISSN string (7 digits + check character).
    """
    return re.sub(r'[\s\-]', '', issn).upper()


def validate_issn_check_digit(issn: str) -> bool:
    """
    Validate ISSN check digit using Mod 11 algorithm.

    ISSN format: XXXX-XXXC where C is check digit (0-9 or X)

    The check digit is calculated by:
    1. Multiply each of the first 7 digits by weights 8,7,6,5,4,3,2
    2. Sum the products
    3. Calculate 11 - (sum mod 11)
    4. If result is 10, check digit is 'X'; if 11, check digit is '0'

    Args:
        issn: Normalized 8-character ISSN string

    Returns:
        True if check digit is valid, False otherwise
    """
    if len(issn) != 8:
        return False

    # First 7 characters must be digits
    if not issn[:7].isdigit():
        return False

    # Check digit can be 0-9 or X
    check_char = issn[7]
    if check_char not in '0123456789X':
        return False

    # Calculate check digit
    weights = [8, 7, 6, 5, 4, 3, 2]
    total = sum(int(issn[i]) * weights[i] for i in range(7))
    remainder = total % 11
    expected_check = 11 - remainder

    if expected_check == 10:
        expected_char = 'X'
    elif expected_check == 11:
        expected_char = '0'
    else:
        expected_char = str(expected_check)

    return check_char == expected_char


def calculate_issn_check_digit(issn_without_check: str) -> str:
    """
    Calculate the ISSN check digit for a 7-digit ISSN.

    Args:
        issn_without_check: First 7 digits of ISSN

    Returns:
        Check digit character (0-9 or X)

    Example:
        >>> calculate_issn_check_digit("0317847")
        '8'  # Complete ISSN: 0317-8478
    """
    if len(issn_without_check) != 7 or not issn_without_check.isdigit():
        raise ValueError("ISSN must be exactly 7 digits")

    weights = [8, 7, 6, 5, 4, 3, 2]
    total = sum(int(issn_without_check[i]) * weights[i] for i in range(7))
    remainder = total % 11
    check_value = 11 - remainder

    if check_value == 10:
        return 'X'
    elif check_value == 11:
        return '0'
    else:
        return str(check_value)


def validate_issn(issn: Optional[str]) -> Optional[str]:
    """
    Validate and normalize an ISSN.

    ISSN (International Standard Serial Number) identifies serial publications
    like journals, magazines, and newspapers.

    Format: XXXX-XXXX (8 characters, with optional hyphen after 4th digit)

    Args:
        issn: ISSN string to validate (with or without hyphen)

    Returns:
        Normalized ISSN in format XXXX-XXXX if valid, None if input is empty

    Raises:
        ValueError: If ISSN format or check digit is invalid

    Examples:
        >>> validate_issn("0317-8471")
        '0317-8471'
        >>> validate_issn("03178471")
        '0317-8471'
        >>> validate_issn("0317-847X")
        '0317-847X'
    """
    if issn is None or issn.strip() == '':
        return None

    normalized = normalize_issn(issn)

    # ISSN must be exactly 8 characters after normalization
    if len(normalized) != 8:
        raise ValueError(
            f'Invalid ISSN length ({len(normalized)} characters). '
            'ISSN must be 8 characters (excluding hyphen).'
        )

    # First 7 characters must be digits
    if not normalized[:7].isdigit():
        raise ValueError(
            'Invalid ISSN format. First 7 characters must be digits.'
        )

    # Check digit must be 0-9 or X
    if normalized[7] not in '0123456789X':
        raise ValueError(
            'Invalid ISSN check digit. Must be 0-9 or X.'
        )

    # Validate check digit
    if not validate_issn_check_digit(normalized):
        raise ValueError(
            'Invalid ISSN check digit. Please verify the ISSN is correct.'
        )

    # Return in standard format with hyphen
    return f"{normalized[:4]}-{normalized[4:]}"


def format_issn(issn: str) -> str:
    """
    Format an ISSN with hyphen in standard display format.

    Args:
        issn: Normalized 8-character ISSN

    Returns:
        ISSN in XXXX-XXXX format
    """
    normalized = normalize_issn(issn)
    if len(normalized) == 8:
        return f"{normalized[:4]}-{normalized[4:]}"
    return issn


def issn_to_ean(issn: str, year_code: str = "00") -> str:
    """
    Convert ISSN to EAN-13 barcode number.

    EAN-13 for serials uses prefix 977, followed by 7-digit ISSN (without check),
    2-digit year/issue code, and EAN check digit.

    Format: 977 + ISSN[0:7] + year_code + EAN_check

    Args:
        issn: 8-character ISSN
        year_code: 2-digit year or issue variant code (default "00")

    Returns:
        13-digit EAN barcode number

    Example:
        >>> issn_to_ean("0317-8471", "00")
        '9770317847003'
    """
    normalized = normalize_issn(issn)
    if len(normalized) != 8:
        raise ValueError("Invalid ISSN length")

    # Build EAN without check digit
    ean_base = "977" + normalized[:7] + year_code

    # Calculate EAN-13 check digit (same as ISBN-13)
    total = sum(
        int(ean_base[i]) * (1 if i % 2 == 0 else 3)
        for i in range(12)
    )
    check_digit = (10 - (total % 10)) % 10

    return ean_base + str(check_digit)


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

    @model_validator(mode="after")
    def require_external_profile(self):
        has_profile = any([
            self.website_url,
            self.goodreads_url,
            self.amazon_author_url,
        ])
        if not has_profile:
            raise ValueError(
                "At least one external profile is required "
                "(website, Goodreads, or Amazon author page)."
            )
        return self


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
    application_status: Optional[str] = None
    author_statement: Optional[str] = None
    review_call_status: Optional[str] = None
    review_call_scheduled_at: Optional[datetime] = None
    readiness_checklist: Optional[dict] = None
    deferral_notes: Optional[str] = None
    resubmission_count: int = 0
    resubmission_cooldown_until: Optional[datetime] = None
    marca_data: Optional[dict] = None
    marca_generated_at: Optional[datetime] = None
    last_decline_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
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
# Author Application Gate Schemas
# ============================================================================

READINESS_CHECKLIST_ITEMS = [
    "has_cover_art",
    "has_back_blurb",
    "has_toc",
    "formatting_ok",
    "content_policy_ok",
    "not_plagiarized",
    "is_complete",
]

CHECKLIST_LABELS = {
    "has_cover_art": "Book has cover art",
    "has_back_blurb": "Book has a back page blurb or description",
    "has_toc": "Book has a table of contents or chapter structure",
    "formatting_ok": "Formatting is clean and readable (margins, fonts, chapters)",
    "content_policy_ok": "Content complies with library content policy",
    "not_plagiarized": "Work is original (not plagiarized or public domain repackaging)",
    "is_complete": "Manuscript is complete (not a partial draft)",
}


class AuthorApplicationSubmit(BaseModel):
    """Schema for submitting an author application"""
    pen_name: str = Field(..., min_length=2, max_length=255)
    author_statement: str = Field(..., min_length=300, max_length=5000,
        description="Tell us about yourself and what you write. For librarian review only, not public.")
    manuscript_title: str = Field(..., min_length=1, max_length=500)
    agreement_accepted: bool = Field(..., description="Must accept author agreement")

    @field_validator('agreement_accepted')
    @classmethod
    def must_accept_agreement(cls, v: bool) -> bool:
        if not v:
            raise ValueError('You must accept the author agreement to apply')
        return v


class AuthorApplicationResubmit(BaseModel):
    """Schema for resubmitting after deferral"""
    author_statement: Optional[str] = Field(None, min_length=300, max_length=5000,
        description="Updated statement (optional)")
    manuscript_title: Optional[str] = Field(None, min_length=1, max_length=500)


class StaffScheduleCallRequest(BaseModel):
    """Staff schedules a review call with the applicant"""
    scheduled_at: datetime = Field(..., description="When the call is scheduled")
    meeting_url: str = Field(..., min_length=1, max_length=500,
        description="Video/phone call link (Zoom, Meet, etc.)")


class StaffApplicationReviewRequest(BaseModel):
    """Staff submits final decision after reviewing application + call"""
    checklist: dict = Field(..., description="Publish-readiness checklist results")
    decision: str = Field(..., pattern=r"^(approved|deferred|rejected)$")
    notes: Optional[str] = Field(None, max_length=5000,
        description="Notes for author (shown on deferral) or internal (on rejection)")
    rejection_type: Optional[str] = Field(None, pattern=r"^(content_violation|suspected_fraud)$")

    @field_validator('checklist')
    @classmethod
    def validate_checklist(cls, v: dict) -> dict:
        for key in READINESS_CHECKLIST_ITEMS:
            if key not in v:
                raise ValueError(f'Missing checklist item: {key}')
            if not isinstance(v[key], bool):
                raise ValueError(f'Checklist item {key} must be true or false')
        return v

    @field_validator('rejection_type')
    @classmethod
    def rejection_needs_type(cls, v: Optional[str], info) -> Optional[str]:
        if info.data.get('decision') == 'rejected' and not v:
            raise ValueError('Rejection type is required when rejecting')
        return v


class StaffCallNotesRequest(BaseModel):
    """Staff records notes after the review call"""
    notes: str = Field(..., min_length=1, max_length=5000)


class AuthorApplicationResponse(BaseModel):
    """Full application state returned to the author"""
    id: int
    pen_name: str
    application_status: Optional[str] = None
    author_statement: Optional[str] = None
    manuscript_title: Optional[str] = None
    manuscript_page_count: Optional[int] = None
    manuscript_word_count: Optional[int] = None
    review_call_status: Optional[str] = None
    review_call_scheduled_at: Optional[datetime] = None
    review_call_meeting_url: Optional[str] = None
    readiness_checklist: Optional[dict] = None
    deferral_notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class StaffApplicationQueueItem(BaseModel):
    """Application in the staff review queue"""
    author_id: int
    pen_name: str
    patron_name: str  # real name from user record
    author_statement: str
    manuscript_title: Optional[str] = None
    manuscript_page_count: Optional[int] = None
    manuscript_word_count: Optional[int] = None
    manuscript_format: Optional[str] = None
    application_status: str
    review_call_status: Optional[str] = None
    review_call_scheduled_at: Optional[datetime] = None
    review_call_notes: Optional[str] = None
    readiness_checklist: Optional[dict] = None
    submitted_at: Optional[datetime] = None
    days_waiting: int = 0


class StaffApplicationQueueResponse(BaseModel):
    """Paginated application queue"""
    items: list[StaffApplicationQueueItem]
    total: int
    page: int
    per_page: int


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
    isbn: Optional[str] = Field(None, max_length=20, description="ISBN-10 or ISBN-13")
    publication_year: Optional[int] = Field(None, ge=1900, le=2100)
    content_rating: ContentRating = ContentRating.G
    content_warnings: list[str] = Field(default_factory=list, max_length=20)
    purchase_url: Optional[str] = Field(None, max_length=500, description="External URL where readers can buy the book")

    @field_validator('purchase_url')
    @classmethod
    def validate_purchase_url(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v.strip():
            v = v.strip()
            if not v.startswith(('http://', 'https://')):
                raise ValueError('Purchase URL must start with http:// or https://')
            return v
        return None

    @field_validator('isbn')
    @classmethod
    def validate_isbn_field(cls, v: Optional[str]) -> Optional[str]:
        """Validate and normalize the ISBN field."""
        return validate_isbn(v)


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
    isbn: Optional[str] = Field(None, max_length=20, description="ISBN-10 or ISBN-13")
    publication_year: Optional[int] = Field(None, ge=1900, le=2100)
    content_rating: Optional[ContentRating] = None
    content_warnings: Optional[list[str]] = Field(None, max_length=20)
    purchase_url: Optional[str] = Field(None, max_length=500, description="External URL where readers can buy the book")

    @field_validator('purchase_url')
    @classmethod
    def validate_purchase_url(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v.strip():
            v = v.strip()
            if not v.startswith(('http://', 'https://')):
                raise ValueError('Purchase URL must start with http:// or https://')
            return v
        return None

    @field_validator('isbn')
    @classmethod
    def validate_isbn_field(cls, v: Optional[str]) -> Optional[str]:
        """Validate and normalize the ISBN field."""
        return validate_isbn(v)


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
    purchase_url: Optional[str] = None
    file_format: Optional[EbookFormat] = None
    file_size_bytes: Optional[int] = None
    word_count: Optional[int] = None
    page_count_estimate: Optional[int] = None

    submission_status: EbookSubmissionStatus
    submitted_at: Optional[datetime] = None
    ai_quality_score: Optional[float] = None
    ai_flagged_issues: Optional[list] = Field(default_factory=list)
    staff_review_notes: Optional[str] = None
    rejection_reason: Optional[str] = None

    lending_enabled: bool
    total_copies: int
    borrow_duration_days: int
    total_borrows: int
    current_borrows: int
    average_rating: Optional[float] = None
    rating_count: int

    # Preorder fields
    is_preorder: bool = False
    preorder_release_date: Optional[datetime] = None
    catalog_item_id: Optional[int] = None

    cover_art_origin: Optional[str] = None
    cover_proof_path: Optional[str] = None
    revision_count: int = 0
    license_type: str = "CC-BY-NC-ND-4.0"
    automated_review_results: Optional[dict] = None
    traffic_light: Optional[str] = None
    content_text_hash: Optional[str] = None

    created_at: datetime | None = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class IndieEbookSource(BaseModel):
    """Provenance for a catalog item — where it came from and how to
    act on it. Local L30 items leave most fields empty; items pulled
    from an upstream OPDS feed populate `external_id`, optionally
    `borrow_url`, and a human-readable `label`.
    """
    provider: str = "l30"               # "l30" | "metis" | future providers
    external_id: Optional[str] = None   # upstream id (URN, slug, int-as-string)
    borrow_url: Optional[str] = None    # upstream acquisition URL when available
    label: str = "From our library"     # display label for the source chip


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
    content_warnings: Optional[list[str]] = Field(default_factory=list)
    purchase_url: Optional[str] = None

    author_id: int
    author_pen_name: str

    available_copies: int
    total_copies: int
    borrow_duration_days: int
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int

    # Preorder info
    is_preorder: bool = False
    preorder_release_date: Optional[datetime] = None
    hold_count: int = 0

    # Catalog linkage
    catalog_item_id: Optional[int] = None

    # Demand momentum
    demand_level: str = "none"  # none | growing | high | card_available
    demand_progress: float = 0.0  # 0.0 to 1.0

    # Provenance — nested so consumers have one obvious place to check
    # whether an item is local or from an upstream feed. External items
    # (provider != "l30") should suppress internal borrow/waitlist
    # controls since their numeric `id` is synthesized and will not
    # resolve against L30's indie_ebooks table.
    source: IndieEbookSource = Field(default_factory=IndieEbookSource)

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
    content_rating_override: Optional[ContentRating] = Field(
        None, description="Staff override for the author-assigned content rating"
    )

    @field_validator('rejection_reason')
    @classmethod
    def rejection_needs_reason(cls, v: Optional[str], info) -> Optional[str]:
        if info.data.get('decision') == ReviewDecision.DECLINE and not v:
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
    created_at: datetime | None = None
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
    ai_flagged_issues: Optional[list] = Field(default_factory=list)
    content_rating: ContentRating
    file_format: Optional[EbookFormat] = None
    word_count: Optional[int] = None
    is_preorder: bool = False
    hold_count: int = 0
    traffic_light: Optional[str] = None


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
    """Request to borrow an ebook.  Accepts either ebook_id (indie ebook PK)
    or catalog_item_id (general catalog PK linked to an indie ebook)."""
    ebook_id: int | None = None
    catalog_item_id: int | None = None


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
    access_token: Optional[str] = None
    status: BorrowStatus
    download_count: int
    max_downloads: int

    class Config:
        from_attributes = True


class ReturnRequest(BaseModel):
    """Request to return an ebook"""
    rating: Optional[int] = Field(None, ge=1, le=5, description="Optional 1-5 star rating")
    review_text: Optional[str] = Field(None, max_length=5000, description="Optional review comments")


class ReviewDeleteRequest(BaseModel):
    """Request to delete a review"""
    reason: Optional[str] = Field(None, max_length=500, description="Reason for deletion")


class ReviewRestoreRequest(BaseModel):
    """Request to restore a deleted review (staff only)"""
    restore_reason: Optional[str] = Field(None, max_length=500, description="Reason for restoration")


class BorrowReviewResponse(BaseModel):
    """Borrow with review information"""
    id: int
    ebook_id: int
    ebook_title: str
    user_id: int
    borrowed_at: datetime
    due_at: datetime
    returned_at: Optional[datetime] = None
    rating: Optional[int] = None
    review_text: Optional[str] = None
    review_submitted_at: Optional[datetime] = None
    is_review_deleted: bool = False
    deletion_reason: Optional[str] = None
    status: BorrowStatus

    class Config:
        from_attributes = True


class WaitlistResponse(BaseModel):
    """Waitlist position response"""
    ebook_id: int
    ebook_title: str
    position: int
    estimated_wait_days: Optional[int] = None
    created_at: datetime | None = None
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
    created_at: datetime | None = None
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
# Version History Schemas
# ============================================================================

class IndieEbookVersionResponse(BaseModel):
    """Response schema for a single version history entry"""
    id: int
    ebook_id: int
    version_number: int
    snapshot: dict  # Full state of versioned fields at that version
    changed_fields: list[str]  # List of field names that were modified
    changed_by_id: Optional[int] = None
    changed_at: datetime
    change_reason: Optional[str] = None

    class Config:
        from_attributes = True


class IndieEbookVersionListResponse(BaseModel):
    """Paginated list of version history entries"""
    items: list[IndieEbookVersionResponse]
    total: int
    ebook_id: int
    current_version: int  # Current version number of the ebook


class IndieEbookRevertRequest(BaseModel):
    """Request to revert an ebook to a previous version"""
    version_id: int = Field(..., description="ID of the version to revert to")
    reason: Optional[str] = Field(None, max_length=500, description="Reason for reverting")


class IndieEbookRevertResponse(BaseModel):
    """Response after reverting to a previous version"""
    success: bool
    reverted_to_version: int
    new_version_number: int
    restored_fields: list[str]
    message: str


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


class FieldMetadata(BaseModel):
    """Metadata about a MARC field's origin and protection status"""
    origin: str = Field(..., description="local, imported, or auto_generated")
    protected: bool = Field(False, description="Whether field is protected from overlay")
    created_by: Optional[int] = Field(None, description="User ID who created field")
    created_at: Optional[datetime] = Field(None, description="When field was created")
    last_modified_by: Optional[int] = Field(None, description="User ID who last modified")
    last_modified_at: Optional[datetime] = Field(None, description="When field was last modified")


class BatchMARCFieldUpdateRequest(BaseModel):
    """Request to batch update MARC fields across multiple records"""
    ebook_ids: list[int] = Field(..., min_length=1, max_length=500, description="IDs of ebooks to update")
    operation: str = Field(..., pattern=r"^(add|replace|delete)$", description="add, replace, or delete")
    field_tag: str = Field(..., pattern=r"^[0-9]{3}$", description="MARC field tag (e.g., 650)")
    subfield: Optional[str] = Field(None, description="Subfield code (e.g., 'a')")
    value: Optional[str] = Field(None, max_length=2000, description="Value to add/replace (not for delete)")
    condition: Optional[dict] = Field(None, description="Optional conditions (e.g., {genre: fiction})")
    skip_protected: bool = Field(True, description="Skip records with protected fields")


class BatchMARCFieldUpdateResponse(BaseModel):
    """Response from batch MARC field update"""
    success: bool
    total_attempted: int
    success_count: int
    failure_count: int
    skipped_count: int
    message: str
    updated_records: list[int] = Field(default_factory=list)
    failed_records: list[dict] = Field(default_factory=list)  # [{"id": 1, "error": "..."}]
    skipped_records: list[dict] = Field(default_factory=list)  # [{"id": 1, "reason": "..."}]


class OverlayProtectionSettings(BaseModel):
    """Settings for field protection during Z39.50 overlay"""
    protect_9xx_fields: bool = Field(True, description="Protect local 9XX fields")
    protect_local_notes: bool = Field(True, description="Protect 5xx local notes")
    protect_custom_subjects: bool = Field(True, description="Protect LCSH subjects modified locally")
    merge_strategy: str = Field("preserve_local", pattern=r"^(preserve_local|replace_all|merge)$")
    on_conflict: str = Field("keep_local", pattern=r"^(keep_local|use_imported)$")


class OverlayHistoryEntry(BaseModel):
    """Record of a single overlay operation"""
    overlay_id: str = Field(..., description="Unique overlay operation ID")
    source: str = Field(..., description="Z39.50 source (loc or oclc)")
    timestamp: datetime
    user_id: int = Field(..., description="Staff member who performed overlay")
    fields_updated: dict = Field(..., description="Map of field tags to update status")
    fields_protected: list[str] = Field(default_factory=list, description="Fields protected during overlay")
    fields_merged: dict = Field(default_factory=dict, description="Fields that were merged")
    notes: Optional[str] = None


# ============================================================================
# Preorder / Catalog Shelf Schemas
# ============================================================================

class PreorderCreateRequest(BaseModel):
    """Request to create a preorder catalog entry for an indie ebook"""
    cover_url: Optional[str] = Field(None, max_length=500, description="Cover image URL for the catalog listing")
    release_date: Optional[datetime] = Field(None, description="Expected release/availability date")
    generate_marc: bool = Field(True, description="Generate MARC record for ILS import")


class PreorderResponse(BaseModel):
    """Response after creating a preorder catalog entry"""
    ebook_id: int
    catalog_item_id: int
    title: str
    cover_url: Optional[str] = None
    release_date: Optional[datetime] = None
    hold_count: int = 0
    marc_available: bool = False
    message: str


class PreorderHoldRequest(BaseModel):
    """Request to place a hold on a preorder indie ebook"""
    pickup_location_id: Optional[int] = Field(None, description="Preferred pickup branch ID")


class PreorderHoldResponse(BaseModel):
    """Response after placing a hold on a preorder"""
    hold_id: int
    ebook_id: int
    title: str
    position: int
    release_date: Optional[datetime] = None
    message: str


class PreorderPublicResponse(BaseModel):
    """Public preorder info shown in catalog"""
    ebook_id: int
    title: str
    author_pen_name: str
    cover_url: Optional[str] = None
    description: str
    genre: Optional[str] = None
    release_date: Optional[datetime] = None
    hold_count: int = 0
    content_rating: str = "g"
    is_preorder: bool = True

    class Config:
        from_attributes = True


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


# ============================================================================
# Ebook Delete Schemas
# ============================================================================

class IndieEbookDeleteRequest(BaseModel):
    """Request to delete an ebook"""
    soft_delete: bool = Field(
        default=False,
        description="If true, move files to trash instead of permanent deletion"
    )
    confirm: bool = Field(
        ...,
        description="Must be true to confirm deletion"
    )

    @field_validator('confirm')
    @classmethod
    def must_confirm(cls, v: bool) -> bool:
        if not v:
            raise ValueError('You must confirm the deletion by setting confirm=true')
        return v


class FileCleanupDetail(BaseModel):
    """Details about file cleanup during ebook deletion"""
    ebook_file_deleted: bool = False
    cover_file_deleted: bool = False
    version_files_deleted: int = 0
    files_moved_to_trash: int = 0
    deleted_paths: list[str] = Field(default_factory=list)
    trash_paths: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)


class IndieEbookDeleteResponse(BaseModel):
    """Response after deleting an ebook"""
    success: bool
    ebook_id: int
    title: str
    message: str
    soft_delete: bool = False
    file_cleanup: FileCleanupDetail
