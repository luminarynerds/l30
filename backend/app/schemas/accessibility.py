# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for EPUB accessibility validation."""
from typing import Optional

from pydantic import BaseModel

from app.schemas._base import StrictInputSchema


class AccessibilityViolation(BaseModel):
    rule: str
    severity: str
    message: str
    location: Optional[str] = None


class AccessibilityReportResponse(BaseModel):
    ebook_id: int
    score: Optional[float] = None
    error: Optional[str] = None
    violations: list[AccessibilityViolation] = []
    metadata: Optional[dict] = None
    violation_count: int = 0
    critical_count: int = 0
    serious_count: int = 0
    minor_count: int = 0


class AccessibilitySummaryResponse(BaseModel):
    ebook_id: int
    score: Optional[float] = None
    violation_count: int = 0
    critical_count: int = 0
    reviewed_at: Optional[str] = None


class AccessibilityOverrideRequest(StrictInputSchema):
    score: float
    notes: str
