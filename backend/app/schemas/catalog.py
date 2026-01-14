from pydantic import BaseModel
from datetime import datetime
from ..models.catalog import ItemType, ItemStatus


class CatalogItemBase(BaseModel):
    title: str
    author: str | None = None
    item_type: ItemType = ItemType.book
    isbn: str | None = None
    publisher: str | None = None
    publication_year: int | None = None
    description: str | None = None
    subjects: str | None = None
    cover_url: str | None = None
    page_count: int | None = None
    location: str | None = None


class CatalogItemCreate(CatalogItemBase):
    pass


class CatalogItemUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    item_type: ItemType | None = None
    status: ItemStatus | None = None
    isbn: str | None = None
    publisher: str | None = None
    publication_year: int | None = None
    description: str | None = None
    subjects: str | None = None
    cover_url: str | None = None
    page_count: int | None = None
    location: str | None = None


class CatalogItemResponse(CatalogItemBase):
    id: int
    status: ItemStatus
    barcode: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class CatalogSearchParams(BaseModel):
    q: str | None = None
    item_type: ItemType | None = None
    status: ItemStatus | None = None
    page: int = 1
    per_page: int = 20
