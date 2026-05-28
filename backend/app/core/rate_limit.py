# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from .config import get_settings

settings = get_settings()


def _client_identity(request: Request) -> str:
    # Behind Cloudflare, request.client.host is the CF edge IP, which rotates
    # across requests and defeats per-client rate limiting. CF-Connecting-IP
    # carries the real client IP. X-Forwarded-For is a fallback for other
    # proxies. Trust them ONLY because the nginx allowlist already restricts
    # ingress to Cloudflare IPs; without that allowlist, spoofing
    # CF-Connecting-IP would bypass throttling.
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        return cf_ip
    xff = request.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",", 1)[0].strip()
    return get_remote_address(request)


# Use Redis as the shared storage backend for distributed rate limiting.
# The ``redis://`` URI tells the ``limits`` library (used internally by
# slowapi) to use Redis. Falls back to in-memory if the URI is empty.
_storage_uri = settings.redis_url if settings.redis_url else "memory://"

limiter = Limiter(
    key_func=_client_identity,
    storage_uri=_storage_uri,
    strategy="fixed-window",
    enabled=settings.rate_limit_enabled,
)
