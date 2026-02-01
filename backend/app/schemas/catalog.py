from datetime import datetime

from pydantic import BaseModel, Field

from ..models.catalog import CatalogingStatus, ContentRating, ItemStatus, ItemType, MediaFormat


class CatalogItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    author: str | None = Field(None, max_length=255)
    item_type: ItemType = ItemType.book
    isbn: str | None = Field(None, max_length=20)
    publisher: str | None = Field(None, max_length=255)
    publication_year: int | None = None
    description: str | None = Field(None, max_length=10000)
    subjects: str | None = Field(None, max_length=1000)
    cover_url: str | None = Field(None, max_length=2048)
    page_count: int | None = None
    location: str | None = Field(None, max_length=500)

    # Multimedia fields - DVD/Blu-ray/Video
    director: str | None = Field(None, max_length=255)
    actors: str | None = Field(None, max_length=1000)
    runtime_minutes: int | None = None
    media_format: MediaFormat | None = None
    content_rating: ContentRating | None = None
    disc_count: int | None = None
    studio: str | None = Field(None, max_length=255)

    # Multimedia fields - CD/Vinyl/Audio
    artist: str | None = Field(None, max_length=255)
    track_count: int | None = None
    music_genre: str | None = Field(None, max_length=100)

    # Multimedia fields - Games
    platform: str | None = Field(None, max_length=100)
    player_count: str | None = Field(None, max_length=50)
    game_genre: str | None = Field(None, max_length=100)

    # Multimedia fields - Equipment/Kits
    brand: str | None = Field(None, max_length=100)
    model_number: str | None = Field(None, max_length=100)
    dimensions: str | None = Field(None, max_length=100)
    material: str | None = Field(None, max_length=100)
    kit_contents: str | None = Field(None, max_length=5000)


class CatalogItemCreate(CatalogItemBase):
    pass


class CatalogItemUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=500)
    author: str | None = Field(None, max_length=255)
    item_type: ItemType | None = None
    status: ItemStatus | None = None
    isbn: str | None = Field(None, max_length=20)
    publisher: str | None = Field(None, max_length=255)
    publication_year: int | None = None
    description: str | None = Field(None, max_length=10000)
    subjects: str | None = Field(None, max_length=1000)
    cover_url: str | None = Field(None, max_length=2048)
    page_count: int | None = None
    location: str | None = Field(None, max_length=500)

    # Multimedia fields - DVD/Blu-ray/Video
    director: str | None = Field(None, max_length=255)
    actors: str | None = Field(None, max_length=1000)
    runtime_minutes: int | None = None
    media_format: MediaFormat | None = None
    content_rating: ContentRating | None = None
    disc_count: int | None = None
    studio: str | None = Field(None, max_length=255)

    # Multimedia fields - CD/Vinyl/Audio
    artist: str | None = Field(None, max_length=255)
    track_count: int | None = None
    music_genre: str | None = Field(None, max_length=100)

    # Multimedia fields - Games
    platform: str | None = Field(None, max_length=100)
    player_count: str | None = Field(None, max_length=50)
    game_genre: str | None = Field(None, max_length=100)

    # Multimedia fields - Equipment/Kits
    brand: str | None = Field(None, max_length=100)
    model_number: str | None = Field(None, max_length=100)
    dimensions: str | None = Field(None, max_length=100)
    material: str | None = Field(None, max_length=100)
    kit_contents: str | None = Field(None, max_length=5000)


class CatalogItemResponse(CatalogItemBase):
    id: int
    status: ItemStatus
    barcode: str | None
    # Cataloging fields
    call_number: str | None = None
    dewey_decimal: str | None = None
    lc_classification: str | None = None
    cataloging_status: CatalogingStatus | None = None
    cataloged_at: datetime | None = None
    cataloged_by_id: int | None = None
    # Timestamps
    created_at: datetime
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class CatalogSearchParams(BaseModel):
    q: str | None = Field(None, max_length=1000)
    item_type: ItemType | None = None
    status: ItemStatus | None = None
    page: int = 1
    per_page: int = 20


# ============================================================================
# Paginated Response Schemas for Catalog Endpoints
# ============================================================================


class CatalogPaginatedResponse(BaseModel):
    """
    Paginated response for catalog item list endpoints.

    Uses flat structure for API consistency with existing clients.
    """
    items: list[CatalogItemResponse] = Field(..., description="List of catalog items")
    total: int = Field(..., ge=0, description="Total number of items")
    page: int = Field(..., ge=1, description="Current page number")
    per_page: int = Field(..., ge=1, description="Items per page")
    pages: int = Field(..., ge=0, description="Total number of pages")

    model_config = {
        "json_schema_extra": {
            "example": {
                "items": [{"id": 1, "title": "Example Book", "status": "available"}],
                "total": 100,
                "page": 1,
                "per_page": 20,
                "pages": 5,
            }
        }
    }


class CatalogAdvancedSearchResponse(CatalogPaginatedResponse):
    """
    Response for advanced catalog search endpoint.

    Extends paginated response with the search parameters used.
    """
    search_params: dict = Field(..., description="Search parameters used for the query")

    model_config = {
        "json_schema_extra": {
            "example": {
                "items": [{"id": 1, "title": "Python Programming", "status": "available"}],
                "total": 50,
                "page": 1,
                "per_page": 20,
                "pages": 3,
                "search_params": {
                    "queries": [{"field": "title", "value": "python", "operator": "AND"}],
                    "filters": {"item_type": "book"},
                },
            }
        }
    }


class CatalogSimpleSearchResponse(BaseModel):
    """
    Response for simple advanced search endpoint.

    Uses 'results' key instead of 'items' for search results.
    """
    results: list[CatalogItemResponse] = Field(..., description="Search results")
    total: int = Field(..., ge=0, description="Total number of results")
    page: int = Field(..., ge=1, description="Current page number")
    per_page: int = Field(..., ge=1, description="Items per page")
    pages: int = Field(..., ge=0, description="Total number of pages")

    model_config = {
        "json_schema_extra": {
            "example": {
                "results": [{"id": 1, "title": "Python Guide", "status": "available"}],
                "total": 25,
                "page": 1,
                "per_page": 20,
                "pages": 2,
            }
        }
    }


class CatalogNewArrivalsResponse(CatalogPaginatedResponse):
    """
    Response for new arrivals endpoint.

    Extends paginated response with the days parameter used.
    """
    days: int = Field(..., ge=1, description="Days back to look for new arrivals")

    model_config = {
        "json_schema_extra": {
            "example": {
                "items": [{"id": 1, "title": "New Book", "status": "available"}],
                "total": 15,
                "page": 1,
                "per_page": 20,
                "pages": 1,
                "days": 30,
            }
        }
    }


# ============================================================================
# Cover Management Response Schemas
# ============================================================================


class CoverPopulateResultItem(BaseModel):
    """Individual result item from cover populate job."""
    id: int = Field(..., description="Catalog item ID")
    title: str = Field(..., description="Catalog item title")
    status: str = Field(..., description="Result status (updated, no_cover_found, error)")
    cover_url: str | None = Field(None, description="Cover URL if found")
    error: str | None = Field(None, description="Error message if failed")


class CoverPopulateResponse(BaseModel):
    """
    Response for cover populate batch job.

    Returns summary counts and detailed results for each processed item.
    """
    processed: int = Field(..., ge=0, description="Total items processed")
    updated: int = Field(..., ge=0, description="Items with covers updated")
    skipped: int = Field(..., ge=0, description="Items skipped (no cover found)")
    failed: int = Field(..., ge=0, description="Items that failed")
    results: list[CoverPopulateResultItem] = Field(..., description="Detailed results per item")

    model_config = {
        "json_schema_extra": {
            "example": {
                "processed": 50,
                "updated": 35,
                "skipped": 12,
                "failed": 3,
                "results": [
                    {"id": 1, "title": "Book A", "status": "updated", "cover_url": "https://..."},
                    {"id": 2, "title": "Book B", "status": "no_cover_found"},
                    {"id": 3, "title": "Book C", "status": "error", "error": "API timeout"},
                ],
            }
        }
    }


class CoverStatsResponse(BaseModel):
    """
    Response for cover statistics endpoint.

    Provides statistics about catalog cover image coverage.
    """
    total_items: int = Field(..., ge=0, description="Total catalog items")
    with_covers: int = Field(..., ge=0, description="Items with cover images")
    without_covers: int = Field(..., ge=0, description="Items without cover images")
    with_isbn_no_cover: int = Field(..., ge=0, description="Items with ISBN but no cover")
    coverage_percent: float = Field(..., ge=0, le=100, description="Percentage of items with covers")

    model_config = {
        "json_schema_extra": {
            "example": {
                "total_items": 1000,
                "with_covers": 750,
                "without_covers": 250,
                "with_isbn_no_cover": 180,
                "coverage_percent": 75.0,
            }
        }
    }
