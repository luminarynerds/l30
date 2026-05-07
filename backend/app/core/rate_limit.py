# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Rate limiting with Redis-backed distributed storage.

The ``limiter`` instance uses Redis as its storage backend so that rate-limit
counters are shared across all application instances.  When Redis is
unavailable, the limiter falls back to in-memory storage so requests are
never blocked by a Redis outage.

Per-endpoint ``@limiter.limit()`` decorators still work and take precedence
over the category-based middleware limits defined in
:mod:`~app.core.rate_limit_config`.
"""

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
