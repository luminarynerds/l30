# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for author identity verification."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.schemas._base import StrictInputSchema


class EvidenceSubmitRequest(StrictInputSchema):
    evidence_type: str  # government_id, social_profile, publication_link
    url: Optional[str] = None  # for social_profile / publication_link


class EvidenceResponse(BaseModel):
    id: int
    author_id: int
    evidence_type: str
    status: str
    url: Optional[str] = None
    file_name: Optional[str] = None
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class EvidenceReviewRequest(StrictInputSchema):
    decision: str  # approved, rejected, additional_needed
    notes: Optional[str] = None


class VerificationLevelResponse(BaseModel):
    author_id: int
    verification_level: int
    level_name: str
    requirements_met: dict
    next_level_requirements: Optional[dict] = None


class VerificationQueueItem(BaseModel):
    evidence_id: int
    author_id: int
    author_pen_name: str
    evidence_type: str
    submitted_at: datetime

    model_config = {"from_attributes": True}


class StaffQueueItemResponse(BaseModel):
    id: int
    author_id: int
    author_pen_name: str
    evidence_type: str
    status: str
    url: Optional[str] = None
    has_file: bool = False
    notes: Optional[str] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}
