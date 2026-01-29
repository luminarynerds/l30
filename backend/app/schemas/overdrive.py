"""
Pydantic schemas for OverDrive/Libby integration API.

These schemas define request/response models for all OverDrive endpoints.
"""
from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, EmailStr, Field


# =============================================================================
# Enums
# =============================================================================

class OverDriveFormatType(str, Enum):
    """Supported OverDrive content formats."""
    ebook_epub = "ebook-epub-adobe"
    ebook_epub_open = "ebook-epub-open"
    ebook_kindle = "ebook-kindle"
    ebook_pdf = "ebook-pdf-adobe"
    ebook_pdf_open = "ebook-pdf-open"
    audiobook_mp3 = "audiobook-mp3"
    audiobook_streaming = "audiobook-overdrive"
    magazine = "magazine-overdrive"
    video = "video-streaming"


class OverDriveCheckoutStatus(str, Enum):
    """Status of an OverDrive checkout."""
    active = "active"
    returned = "returned"
    expired = "expired"


class OverDriveHoldStatus(str, Enum):
    """Status of an OverDrive hold."""
    pending = "pending"
    ready = "ready"
    suspended = "suspended"
    cancelled = "cancelled"
    fulfilled = "fulfilled"
    expired = "expired"


# =============================================================================
# Authentication Schemas
# =============================================================================

class PatronAuthRequest(BaseModel):
    """Request to authenticate patron with OverDrive."""
    library_card: str = Field(..., description="Library card/barcode number")
    pin: str | None = Field(None, description="PIN if required by library")


class PatronAuthResponse(BaseModel):
    """Response from patron authentication."""
    success: bool
    message: str
    expires_at: datetime | None = None


# =============================================================================
# Catalog Search Schemas
# =============================================================================

class OverDriveFormat(BaseModel):
    """Format information for an OverDrive product."""
    id: str
    name: str
    available: bool = True


class OverDriveSearchResult(BaseModel):
    """A single result from OverDrive catalog search."""
    overdrive_id: str = Field(..., alias="id")
    title: str
    subtitle: str | None = None
    author: str | None = None
    authors: list[str] = []
    cover_url: str | None = None
    description: str | None = None
    publisher: str | None = None
    publication_date: date | None = None
    formats: list[OverDriveFormat] = []
    subjects: list[str] = []

    # Availability info (may be included)
    copies_owned: int | None = None
    copies_available: int | None = None
    number_of_holds: int | None = None
    estimated_wait_days: int | None = None

    # Source identifier
    source: str = "overdrive"

    class Config:
        populate_by_name = True


class OverDriveSearchResponse(BaseModel):
    """Response from OverDrive catalog search."""
    total_items: int
    offset: int
    limit: int
    products: list[OverDriveSearchResult]


class OverDriveAvailability(BaseModel):
    """Availability information for an OverDrive product."""
    overdrive_id: str
    copies_owned: int
    copies_available: int
    number_of_holds: int
    estimated_wait_days: int | None = None
    is_available: bool = False
    availability_status: str = "unavailable"  # available, wait_list, unavailable

    @property
    def computed_status(self) -> str:
        """Compute availability status."""
        if self.copies_available > 0:
            return "available"
        elif self.copies_owned > 0:
            return "wait_list"
        return "unavailable"


# =============================================================================
# Checkout Schemas
# =============================================================================

class OverDriveCheckoutRequest(BaseModel):
    """Request to checkout an OverDrive title."""
    overdrive_id: str = Field(..., description="OverDrive product/reserve ID")
    format_type: OverDriveFormatType = Field(
        default=OverDriveFormatType.ebook_epub,
        description="Desired format for checkout",
    )
    lending_period_days: int | None = Field(
        None,
        ge=7,
        le=21,
        description="Lending period in days (7, 14, or 21)",
    )


class OverDriveCheckoutResponse(BaseModel):
    """Response for an OverDrive checkout."""
    id: int  # Local database ID
    overdrive_checkout_id: str
    overdrive_id: str
    title: str
    author: str | None = None
    cover_url: str | None = None
    format: OverDriveFormatType
    status: OverDriveCheckoutStatus
    checked_out_at: datetime
    expires_at: datetime
    returned_at: datetime | None = None
    download_url: str | None = None

    # Source identifier for unified display
    source: str = "overdrive"

    class Config:
        from_attributes = True


class OverDriveReturnRequest(BaseModel):
    """Request to return an OverDrive checkout early."""
    checkout_id: int = Field(..., description="Local checkout ID")


# =============================================================================
# Hold Schemas
# =============================================================================

class OverDriveHoldRequest(BaseModel):
    """Request to place a hold on an OverDrive title."""
    overdrive_id: str = Field(..., description="OverDrive product/reserve ID")
    email: EmailStr = Field(..., description="Email for hold notification")
    auto_checkout: bool = Field(
        default=True,
        description="Automatically checkout when available",
    )


class OverDriveHoldResponse(BaseModel):
    """Response for an OverDrive hold."""
    id: int  # Local database ID
    overdrive_hold_id: str
    overdrive_id: str
    title: str
    author: str | None = None
    cover_url: str | None = None
    format: OverDriveFormatType | None = None
    status: OverDriveHoldStatus
    position: int | None = None
    total_holds: int | None = None
    estimated_wait_days: int | None = None
    notification_email: str | None = None
    is_suspended: bool = False
    suspended_until: datetime | None = None
    ready_at: datetime | None = None
    expires_at: datetime | None = None
    created_at: datetime

    # Source identifier for unified display
    source: str = "overdrive"

    class Config:
        from_attributes = True


class OverDriveCancelHoldRequest(BaseModel):
    """Request to cancel an OverDrive hold."""
    hold_id: int = Field(..., description="Local hold ID")


class OverDriveSuspendHoldRequest(BaseModel):
    """Request to suspend an OverDrive hold."""
    hold_id: int = Field(..., description="Local hold ID")
    suspend_until: datetime = Field(..., description="Date to reactivate hold")


# =============================================================================
# Unified Patron Account Schemas
# =============================================================================

class UnifiedCheckout(BaseModel):
    """Unified checkout record (physical or digital)."""
    id: int
    source: str = "local"  # "local" or "overdrive"
    title: str
    author: str | None = None
    cover_url: str | None = None
    item_type: str  # book, ebook, audiobook, etc.
    format: str | None = None  # For digital items
    status: str
    checked_out_at: datetime
    due_date: datetime
    returned_at: datetime | None = None
    renewal_count: int = 0
    can_renew: bool = True

    # OverDrive-specific
    overdrive_id: str | None = None
    download_url: str | None = None


class UnifiedHold(BaseModel):
    """Unified hold record (physical or digital)."""
    id: int
    source: str = "local"  # "local" or "overdrive"
    title: str
    author: str | None = None
    cover_url: str | None = None
    item_type: str  # book, ebook, audiobook, etc.
    status: str
    position: int | None = None
    estimated_wait_days: int | None = None
    created_at: datetime
    expires_at: datetime | None = None
    ready_at: datetime | None = None

    # OverDrive-specific
    overdrive_id: str | None = None
    is_suspended: bool = False


class PatronAccountSummary(BaseModel):
    """Summary of patron's unified account."""
    # Physical items
    physical_checkouts: int = 0
    physical_holds: int = 0

    # Digital items
    digital_checkouts: int = 0
    digital_holds: int = 0

    # Limits
    max_checkouts: int
    max_holds: int
    max_digital_checkouts: int
    max_digital_holds: int


# =============================================================================
# Unified Catalog Search Schemas
# =============================================================================

class UnifiedCatalogItem(BaseModel):
    """Unified catalog item from local or OverDrive."""
    id: str  # Could be local ID or OverDrive ID prefixed
    source: str = "local"  # "local" or "overdrive"
    title: str
    author: str | None = None
    cover_url: str | None = None
    description: str | None = None
    isbn: str | None = None
    item_type: str
    formats: list[str] = []

    # Local availability (for physical items)
    local_copies_available: int | None = None
    local_total_copies: int | None = None

    # OverDrive availability (for digital items)
    overdrive_available: bool | None = None
    overdrive_copies_available: int | None = None
    overdrive_wait_days: int | None = None

    # Combined availability status
    availability_status: str = "unknown"  # available, limited, wait_list, unavailable


class UnifiedSearchResponse(BaseModel):
    """Response from unified catalog search."""
    total_items: int
    local_items: int
    overdrive_items: int
    offset: int
    limit: int
    items: list[UnifiedCatalogItem]


# =============================================================================
# Staff/Admin Schemas
# =============================================================================

class OverDriveCollectionStats(BaseModel):
    """Statistics about the OverDrive collection."""
    total_titles: int
    total_copies: int
    available_copies: int
    active_checkouts: int
    active_holds: int
    formats_breakdown: dict[str, int] = {}


class OverDriveCirculationReport(BaseModel):
    """Circulation report for OverDrive content."""
    report_date: date
    total_checkouts: int
    unique_users: int
    total_holds_placed: int
    total_holds_filled: int
    checkouts_by_format: dict[str, int] = {}
    top_titles: list[dict] = []


class OverDriveSyncStatus(BaseModel):
    """Status of OverDrive data synchronization."""
    enabled: bool
    last_sync: datetime | None = None
    checkouts_synced: int = 0
    holds_synced: int = 0
    catalog_items_synced: int = 0
    errors: list[str] = []


# =============================================================================
# Integration Status
# =============================================================================

class OverDriveIntegrationStatus(BaseModel):
    """Status of OverDrive integration."""
    enabled: bool
    configured: bool
    library_name: str | None = None
    library_id: str | None = None
    supported_formats: list[str] = []
    last_health_check: datetime | None = None
    health_status: str = "unknown"  # healthy, degraded, unhealthy
