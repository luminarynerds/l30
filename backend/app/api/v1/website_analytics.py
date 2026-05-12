# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Website Analytics API - Umami proxy endpoints.

Proxies requests to Umami analytics API so the L30 admin dashboard
can display website traffic data without exposing Umami credentials.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from ...core.config import get_settings
from ...models.user import User
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/website-analytics", tags=["website-analytics"])

_token_cache: dict = {"token": None, "expires": 0}


async def _get_umami_token() -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc).timestamp()
    if _token_cache["token"] and _token_cache["expires"] > now:
        return _token_cache["token"]

    if not settings.umami_username or not settings.umami_password:
        raise HTTPException(status_code=503, detail="Umami not configured")

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            f"{settings.umami_url}/api/auth/login",
            json={
                "username": settings.umami_username,
                "password": settings.umami_password,
            },
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Umami auth failed")
        data = resp.json()
        _token_cache["token"] = data["token"]
        _token_cache["expires"] = now + 3600  # cache 1 hour
        return data["token"]


async def _umami_get(path: str, params: Optional[dict] = None) -> dict:
    settings = get_settings()
    token = await _get_umami_token()
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(
            f"{settings.umami_url}/api{path}",
            params=params,
            headers={"Authorization": f"Bearer {token}"},
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Umami request failed")
        return resp.json()


@router.get("/stats")
async def get_website_stats(
    days: int = Query(30, ge=1, le=365),
    staff_user: User = Depends(require_staff),
):
    """Overall website stats: pageviews, visitors, visits, bounce rate."""
    settings = get_settings()
    if not settings.umami_website_id:
        raise HTTPException(status_code=503, detail="Umami website ID not configured")

    now = datetime.now(timezone.utc)
    start = int((now - timedelta(days=days)).timestamp() * 1000)
    end = int(now.timestamp() * 1000)
    return await _umami_get(
        f"/websites/{settings.umami_website_id}/stats",
        {"startAt": start, "endAt": end},
    )


@router.get("/pageviews")
async def get_pageviews(
    days: int = Query(30, ge=1, le=365),
    unit: str = Query("day", pattern="^(hour|day|week|month)$"),
    staff_user: User = Depends(require_staff),
):
    """Pageview and session counts over time."""
    settings = get_settings()
    if not settings.umami_website_id:
        raise HTTPException(status_code=503, detail="Umami website ID not configured")

    now = datetime.now(timezone.utc)
    start = int((now - timedelta(days=days)).timestamp() * 1000)
    end = int(now.timestamp() * 1000)
    return await _umami_get(
        f"/websites/{settings.umami_website_id}/pageviews",
        {"startAt": start, "endAt": end, "unit": unit},
    )


@router.get("/metrics/{metric_type}")
async def get_metrics(
    metric_type: str,
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(10, ge=1, le=100),
    staff_user: User = Depends(require_staff),
):
    """Top pages, referrers, browsers, OS, devices, countries, etc."""
    allowed = {"path", "entry", "exit", "title", "query", "referrer", "channel", "domain", "country", "region", "city", "browser", "os", "device", "language", "screen", "event", "hostname", "tag", "distinctId", "url"}
    if metric_type not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid metric type. Allowed: {', '.join(sorted(allowed))}")

    if metric_type == "url":
        metric_type = "path"

    settings = get_settings()
    if not settings.umami_website_id:
        raise HTTPException(status_code=503, detail="Umami website ID not configured")

    now = datetime.now(timezone.utc)
    start = int((now - timedelta(days=days)).timestamp() * 1000)
    end = int(now.timestamp() * 1000)
    return await _umami_get(
        f"/websites/{settings.umami_website_id}/metrics",
        {"startAt": start, "endAt": end, "type": metric_type, "limit": limit},
    )


@router.get("/active")
async def get_active_visitors(
    staff_user: User = Depends(require_staff),
):
    """Current active visitors on the site."""
    settings = get_settings()
    if not settings.umami_website_id:
        raise HTTPException(status_code=503, detail="Umami website ID not configured")
    return await _umami_get(f"/websites/{settings.umami_website_id}/active")
