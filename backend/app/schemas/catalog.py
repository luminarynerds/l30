from datetime import datetime

from pydantic import BaseModel, Field

from ..models.catalog import ItemStatus, ItemType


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


class CatalogItemResponse(CatalogItemBase):
    id: int
    status: ItemStatus
    barcode: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class CatalogSearchParams(BaseModel):
    q: str | None = Field(None, max_length=1000)
    item_type: ItemType | None = None
    status: ItemStatus | None = None
    page: int = 1
    per_page: int = 20
