# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Patron digital resource usage summary.

Returns mock data for now -- will be replaced with real vendor API
integrations (Freegal, Palace, MetisLib) once available.
"""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ...models.user import User
from .dependencies import get_current_user

router = APIRouter(prefix="/patron/digital-activity", tags=["patron-digital-activity"])


class ActiveCheckout(BaseModel):
    service: str
    title: str
    due_date: str


class DownloadQuota(BaseModel):
    service: str
    used: int
    limit: int
    period: str


class RecentService(BaseModel):
    service: str
    last_used: str


class DigitalActivitySummary(BaseModel):
    active_checkouts: list[ActiveCheckout]
    download_quotas: list[DownloadQuota]
    recent_services: list[RecentService]


@router.get("", response_model=DigitalActivitySummary)
async def get_digital_activity(
    current_user: User = Depends(get_current_user),
):
    """Return the current patron's digital resource usage summary."""
    now = datetime.now(timezone.utc)
    return DigitalActivitySummary(
        active_checkouts=[
            ActiveCheckout(
                service="Palace Project",
                title="The House in the Cerulean Sea",
                due_date=(now + timedelta(days=12)).date().isoformat(),
            ),
            ActiveCheckout(
                service="MetisLibrary",
                title="Iron Flame",
                due_date=(now + timedelta(days=5)).date().isoformat(),
            ),
        ],
        download_quotas=[
            DownloadQuota(service="Freegal Music", used=2, limit=5, period="week"),
        ],
        recent_services=[
            RecentService(service="PressReader", last_used=(now - timedelta(days=1)).date().isoformat()),
            RecentService(service="Mango Languages", last_used=(now - timedelta(days=3)).date().isoformat()),
        ],
    )
