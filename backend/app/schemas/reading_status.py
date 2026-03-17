"""Pydantic schemas for reading status endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from ..models.reading_status import ShelfStatus
from .favorites import CatalogItemSummary


class ReadingStatusSet(BaseModel):
    status: ShelfStatus
    private_notes: Optional[str] = Field(None, max_length=5000)


class ReadingStatusResponse(BaseModel):
    id: int
    catalog_item_id: int
    catalog_item: CatalogItemSummary
    status: ShelfStatus
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    private_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ReadingStatsResponse(BaseModel):
    want_to_read: int = 0
    currently_reading: int = 0
    on_hold: int = 0
    finished: int = 0
    did_not_finish: int = 0
    finished_this_year: int = 0
