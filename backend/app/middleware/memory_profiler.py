# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Middleware for profiling memory allocations per request.

Uses tracemalloc to capture memory deltas and peak increases per endpoint.
"""

import logging
import random
import tracemalloc
from typing import Callable

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

from ..core.performance_monitoring import get_monitor

logger = logging.getLogger("app")

SKIP_MONITORING_PATHS = {
    "/health",
    "/api/v1/health",
    "/api/v1/health/db",
    "/metrics",
    "/api/v1/metrics",
}


class MemoryProfilerMiddleware(BaseHTTPMiddleware):
    """Track memory allocations per endpoint using tracemalloc."""

    def __init__(self, app, sample_rate: float = 1.0):
        super().__init__(app)
        self.sample_rate = max(0.0, min(sample_rate, 1.0))
        if not tracemalloc.is_tracing():
            tracemalloc.start(25)
            logger.info("Memory profiler initialized with tracemalloc.")

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request and record memory delta."""
        if request.url.path in SKIP_MONITORING_PATHS:
            return await call_next(request)

        if self.sample_rate < 1.0 and random.random() > self.sample_rate:
            return await call_next(request)

        if not tracemalloc.is_tracing():
            tracemalloc.start(25)

        start_current, start_peak = tracemalloc.get_traced_memory()
        endpoint = request.url.path
        method = request.method
        error = False

        try:
            response = await call_next(request)
            return response
        except Exception:
            # Catch all exceptions to mark as error for memory profiling
            # Exception is re-raised immediately - this only sets the error flag
            error = True
            raise
        finally:
            end_current, end_peak = tracemalloc.get_traced_memory()
            delta_bytes = max(0, end_current - start_current)
            peak_bytes = max(0, end_peak - start_peak)
            monitor = get_monitor()
            monitor.record_endpoint_memory(
                endpoint=endpoint,
                method=method,
                delta_bytes=delta_bytes,
                peak_bytes=peak_bytes,
                error=error,
            )
