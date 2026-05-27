# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from slowapi import Limiter
from slowapi.util import get_remote_address

from .config import get_settings

settings = get_settings()

# Use Redis as the shared storage backend for distributed rate limiting.
# The ``redis://`` URI tells the ``limits`` library (used internally by
# slowapi) to use Redis.  Falls back to in-memory if the URI is empty.
_storage_uri = settings.redis_url if settings.redis_url else "memory://"

limiter = Limiter(
    key_func=get_remote_address,
    storage_uri=_storage_uri,
    strategy="fixed-window",
    enabled=settings.rate_limit_enabled,
)
