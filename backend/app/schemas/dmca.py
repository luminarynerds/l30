# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for DMCA takedown workflow."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr

from app.schemas._base import StrictInputSchema


# ---- Takedown Notice ----

class DmcaNoticeCreate(StrictInputSchema):
    ebook_id: int
    complainant_name: str
    complainant_email: str
    complainant_address: Optional[str] = None
    complainant_phone: Optional[str] = None
    copyrighted_work_description: str
    infringing_material_description: str
    good_faith_statement: bool
    accuracy_statement: bool
    perjury_statement: bool
    signature: str


class DmcaNoticeResponse(BaseModel):
    id: int
    ebook_id: int
    complainant_name: str
    complainant_email: str
    status: str
    copyrighted_work_description: str
    infringing_material_description: str
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class DmcaReviewRequest(StrictInputSchema):
    decision: str  # "approved" or "rejected"
    notes: Optional[str] = None


# ---- Counter-Notice ----

class DmcaCounterNoticeCreate(StrictInputSchema):
    notice_id: int
    statement: str
    consent_to_jurisdiction: bool
    perjury_statement: bool
    signature: str
    contact_info: str


class DmcaCounterNoticeResponse(BaseModel):
    id: int
    notice_id: int
    author_id: int
    statement: str
    waiting_period_ends_at: Optional[datetime] = None
    resolved: bool
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ---- Audit ----

class DmcaAuditLogResponse(BaseModel):
    id: int
    notice_id: int
    action: str
    actor_type: str
    details: Optional[dict] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ---- Strike ----

class DmcaStrikeResponse(BaseModel):
    id: int
    author_id: int
    notice_id: int
    reason: Optional[str] = None
    created_at: datetime | None = None
    model_config = {"from_attributes": True}
