# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Middleware that counts SQL queries per request.

Uses SQLAlchemy engine events to count how many SQL statements are executed
during each HTTP request.  When a configurable threshold is exceeded, a
WARNING is logged.  In debug mode the count is also exposed via the
``X-Query-Count`` response header so developers can spot N+1 regressions
during local testing.

Usage — register in ``main.py``::

    from .middleware.query_counter import QueryCounterMiddleware
    app.add_middleware(QueryCounterMiddleware, threshold=10, debug=settings.debug)
"""

import contextvars
import logging
import time
from typing import Callable, Optional

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger(__name__)

# ContextVar holds the per-request counter.  It is automatically
# scoped to each asyncio task, which maps 1-to-1 to a Starlette
# request in production (using the standard ASGI lifecycle).
_query_count: contextvars.ContextVar[int] = contextvars.ContextVar(
    "sql_query_count", default=0
)

# Expose the ContextVar for use by the event listener
query_count_var = _query_count


def increment_query_count() -> None:
    """Increment the SQL query counter for the current request context."""
    _query_count.set(_query_count.get(0) + 1)


def get_query_count() -> int:
    """Return the current request's SQL query count."""
    return _query_count.get(0)


def install_query_counter_hook(engine) -> None:
    """Attach a ``before_cursor_execute`` listener to *engine*.

    This is the bridge between SQLAlchemy and the per-request counter.
    Must be called once at startup (after the engine is created).

    For async engines, we listen on the underlying sync engine because
    SQLAlchemy dispatches cursor-level events on the sync side.
    """
    from sqlalchemy import event

    target = engine.sync_engine if hasattr(engine, "sync_engine") else engine

    @event.listens_for(target, "before_cursor_execute")
    def _on_execute(conn, cursor, statement, parameters, context, executemany):
        increment_query_count()


class QueryCounterMiddleware(BaseHTTPMiddleware):
    """Count SQL queries per HTTP request and warn on excessive counts.

    Parameters
    ----------
    threshold : int
        Maximum number of queries before a WARNING is logged (default 10).
    debug : bool
        When ``True``, the ``X-Query-Count`` header is added to every
        response so developers can observe query counts without reading
        server logs.
    """

    def __init__(self, app, threshold: int = 10, debug: bool = False):
        super().__init__(app)
        self.threshold = threshold
        self.debug = debug

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Reset counter for this request
        token = _query_count.set(0)
        try:
            response = await call_next(request)

            count = _query_count.get(0)

            if count > self.threshold:
                logger.warning(
                    "High SQL query count detected",
                    extra={
                        "query_count": count,
                        "threshold": self.threshold,
                        "path": request.url.path,
                        "method": request.method,
                    },
                )

            if self.debug:
                response.headers["X-Query-Count"] = str(count)

            return response
        finally:
            _query_count.reset(token)
