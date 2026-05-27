# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""HTTP cache header helpers for read-heavy GET endpoints.

Adds Cache-Control to safe, idempotent responses so browsers and the
host nginx (with proxy_cache) can short-circuit repeat requests
instead of hitting FastAPI + Postgres for every page view.

Usage:
    from ..core.http_cache import cache_for, CacheTTL

    @router.get(
        "/branches/{branch_id}",
        dependencies=[Depends(cache_for(CacheTTL.MEDIUM))],
    )
    async def get_branch(...): ...

ETag / 304 Not Modified is intentionally out of scope here — that
requires response-body inspection (middleware) and is the natural
follow-up. Cache-Control alone already enables browser caching and
unlocks nginx proxy_cache for these endpoints.
"""

from typing import Callable

from fastapi import Response

from .cache_strategies import CacheTTL

__all__ = ["cache_for", "CacheTTL"]


def cache_for(ttl_seconds: int, *, public: bool = True) -> Callable[[Response], None]:
    scope = "public" if public else "private"
    header = f"{scope}, max-age={int(ttl_seconds)}"

    def _set_headers(response: Response) -> None:
        response.headers["Cache-Control"] = header
        existing_vary = response.headers.get("Vary")
        if existing_vary:
            if "Accept-Encoding" not in existing_vary:
                response.headers["Vary"] = f"{existing_vary}, Accept-Encoding"
        else:
            response.headers["Vary"] = "Accept-Encoding"

    return _set_headers
