# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Umami analytics HTTP client.

Provides a single token-cached client for talking to the Umami v3 API.
Settings come from app.core.config (umami_url / umami_username /
umami_password / umami_website_id). The token is cached for 1 hour to
avoid hammering /api/auth/login on every request.

Callers that need to expose Umami data over an HTTP route should still
guard against missing configuration explicitly. Background jobs (e.g.
annual report generation) should catch UmamiUnavailable and degrade
gracefully rather than failing the parent operation.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

import httpx

from ..core.config import get_settings

logger = logging.getLogger(__name__)

_token_cache: dict = {"token": None, "expires": 0}


class UmamiUnavailable(Exception):
    """Raised when Umami is not configured or is unreachable."""


async def get_umami_token() -> str:
    """Return a cached Umami auth token, fetching a new one if expired."""
    settings = get_settings()
    now = datetime.now(timezone.utc).timestamp()
    if _token_cache["token"] and _token_cache["expires"] > now:
        return _token_cache["token"]

    if not settings.umami_url or not settings.umami_username or not settings.umami_password:
        raise UmamiUnavailable("Umami credentials not configured")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"{settings.umami_url}/api/auth/login",
                json={
                    "username": settings.umami_username,
                    "password": settings.umami_password,
                },
            )
    except httpx.HTTPError as exc:
        raise UmamiUnavailable(f"Umami login transport error: {exc}") from exc

    if resp.status_code != 200:
        raise UmamiUnavailable(f"Umami login returned {resp.status_code}")

    data = resp.json()
    _token_cache["token"] = data["token"]
    _token_cache["expires"] = now + 3600
    return data["token"]


async def umami_get(path: str, params: Optional[dict] = None) -> dict:
    """GET a path under {umami_url}/api/, returning the JSON body."""
    settings = get_settings()
    token = await get_umami_token()
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                f"{settings.umami_url}/api{path}",
                params=params,
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError as exc:
        raise UmamiUnavailable(f"Umami request transport error: {exc}") from exc

    if resp.status_code != 200:
        raise UmamiUnavailable(
            f"Umami GET {path} returned {resp.status_code}"
        )

    return resp.json()
