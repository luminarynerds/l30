# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Panic Alert Rate Limiter

Implements sliding window rate limiting specifically for panic alert endpoints
to prevent abuse while ensuring legitimate alerts are never blocked.

Uses Redis-backed distributed rate limiting with per-user tracking.
"""

import logging
import time
from typing import Optional

from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response, JSONResponse

logger = logging.getLogger(__name__)

# Sliding window size in seconds (1 hour)
WINDOW_SECONDS = 3600

# Maximum panic alerts per user per hour
MAX_ALERTS_PER_HOUR = 10

# Redis key prefix for panic alert rate limiting
_KEY_PREFIX = "rl:panic_alert"


def _redis_key(user_id: int) -> str:
    """Build the Redis key for panic alert rate limiting."""
    return f"{_KEY_PREFIX}:user:{user_id}"


class PanicAlertRateLimiter:
    """
    Rate limiter specifically for panic alert endpoints.

    Enforces a maximum of 10 alerts per user per hour using a sliding window
    algorithm backed by Redis sorted sets.

    Parameters
    ----------
    redis_getter:
        An async callable that returns a ``redis.asyncio.Redis`` instance.
    enabled:
        Master switch. When ``False`` the limiter is a no-op.
    """

    def __init__(self, redis_getter=None, enabled: bool = True):
        self._get_redis = redis_getter
        self._enabled = enabled

    async def check_rate_limit(self, user_id: int) -> tuple[bool, int, int]:
        """
        Check if user has exceeded panic alert rate limit.

        Args:
            user_id: ID of the user triggering the alert

        Returns:
            Tuple of (allowed, current_count, limit)
            - allowed: True if request is allowed, False if rate limited
            - current_count: Current number of alerts in the window
            - limit: Maximum allowed alerts

        Raises:
            Exception: If Redis is unavailable (gracefully degrades by allowing request)
        """
        if not self._enabled or self._get_redis is None:
            return (True, 0, MAX_ALERTS_PER_HOUR)

        key = _redis_key(user_id)
        now_ms = int(time.time() * 1000)
        window_ms = WINDOW_SECONDS * 1000

        try:
            redis = await self._get_redis()

            # Atomic pipeline: trim old entries, count, add new entry, set TTL
            pipe = redis.pipeline(transaction=True)
            pipe.zremrangebyscore(key, 0, now_ms - window_ms)
            pipe.zcard(key)
            pipe.zadd(key, {str(now_ms): now_ms})
            pipe.expire(key, WINDOW_SECONDS + 1)
            results = await pipe.execute()

            current_count = results[1]  # zcard result

            if current_count >= MAX_ALERTS_PER_HOUR:
                # Over limit – remove the entry we just added
                await redis.zrem(key, str(now_ms))

                logger.warning(
                    f"Panic alert rate limit exceeded for user {user_id}",
                    extra={
                        "user_id": user_id,
                        "current_count": current_count,
                        "limit": MAX_ALERTS_PER_HOUR,
                        "window_seconds": WINDOW_SECONDS,
                    }
                )

                return (False, current_count, MAX_ALERTS_PER_HOUR)

            return (True, current_count + 1, MAX_ALERTS_PER_HOUR)

        except Exception as e:
            # Redis failure – degrade gracefully and allow the request
            logger.warning(
                "Panic alert rate limiter Redis error – allowing request",
                exc_info=True,
                extra={"user_id": user_id}
            )
            return (True, 0, MAX_ALERTS_PER_HOUR)


class PanicAlertRateLimitMiddleware(BaseHTTPMiddleware):
    """
    Middleware that enforces per-user rate limits on panic alert creation.

    Only applies to POST /api/v1/panic-alerts endpoint.

    Parameters
    ----------
    app:
        The ASGI application.
    redis_getter:
        An async callable that returns a ``redis.asyncio.Redis`` instance.
    enabled:
        Master switch. When ``False`` the middleware is a no-op.
    """

    def __init__(self, app, redis_getter=None, enabled: bool = True):
        super().__init__(app)
        self.rate_limiter = PanicAlertRateLimiter(redis_getter, enabled)

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        method = request.method.upper()

        # Only apply to panic alert creation endpoint
        if not (path == "/api/v1/panic-alerts" and method == "POST"):
            return await call_next(request)

        # Extract user ID from request state (set by auth middleware)
        user = getattr(request.state, "user", None)
        if not user:
            # If no user, let the request through - auth middleware will handle it
            return await call_next(request)

        user_id = user.id
        allowed, current_count, limit = await self.rate_limiter.check_rate_limit(user_id)

        if not allowed:
            response = JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "error": {
                        "code": "PANIC_ALERT_RATE_LIMIT_EXCEEDED",
                        "message": (
                            f"You have exceeded the maximum number of panic alerts. "
                            f"Limit: {limit} alerts per hour. "
                            f"If you are experiencing a genuine emergency, please call 911 directly."
                        ),
                        "limit": limit,
                        "window_seconds": WINDOW_SECONDS,
                        "current_count": current_count,
                    }
                },
            )
            response.headers["Retry-After"] = str(WINDOW_SECONDS)
            response.headers["X-RateLimit-Limit"] = str(limit)
            response.headers["X-RateLimit-Remaining"] = "0"
            return response

        # Under limit – proceed
        response = await call_next(request)
        remaining = max(0, limit - current_count)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        return response
