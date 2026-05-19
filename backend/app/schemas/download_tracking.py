# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for download tracking."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.schemas._base import StrictInputSchema


class DownloadEventResponse(BaseModel):
    id: int
    borrow_id: int
    user_id: int
    ebook_id: int
    ip_hash: str
    file_format: Optional[str] = None
    is_range_request: bool
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class DownloadAnomalyResponse(BaseModel):
    id: int
    user_id: int
    ebook_id: Optional[int] = None
    anomaly_type: str
    status: str
    severity: float
    details: Optional[str] = None
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class AnomalyReviewRequest(StrictInputSchema):
    decision: str  # dismissed, confirmed
    notes: Optional[str] = None


class DownloadStatsResponse(BaseModel):
    total_downloads: int
    unique_users: int
    unique_ebooks: int
    anomalies_open: int
    period_days: int


class EbookDownloadStats(BaseModel):
    ebook_id: int
    total_downloads: int
    unique_users: int
    period_days: int
