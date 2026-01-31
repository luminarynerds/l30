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
