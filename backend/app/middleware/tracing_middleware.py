# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""OpenTelemetry tracing middleware for request span enrichment.

Enriches the auto-instrumented FastAPI span with domain-specific attributes
such as request ID, authenticated user, and business domain category.
This provides richer context when diagnosing performance in tools like
Jaeger, Grafana Tempo, or Honeycomb.
"""

import logging
from typing import Callable

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger(__name__)


class TracingEnrichmentMiddleware(BaseHTTPMiddleware):
    """Enrich OpenTelemetry spans with domain-specific request context."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip health checks
        if request.url.path in ("/health", "/api/v1/health"):
            return await call_next(request)

        try:
            from opentelemetry import trace

            span = trace.get_current_span()
            if span and span.is_recording():
                # Propagate request ID into the span for log correlation
                request_id = request.headers.get("x-request-id", "")
                if request_id:
                    span.set_attribute("http.request_id", request_id)

                # Tag the business domain for filtering in trace UIs
                domain = _categorize_request(request.url.path)
                span.set_attribute("lsc.domain", domain)

                # Client info
                if request.client:
                    span.set_attribute("net.peer.ip", request.client[0])
        except ImportError:
            logger.debug("OpenTelemetry not installed, skipping request tracing enrichment")
            pass
        except Exception as e:
            logger.debug("Tracing enrichment error: %s", e)

        response = await call_next(request)

        try:
            from opentelemetry import trace

            span = trace.get_current_span()
            if span and span.is_recording():
                # Record response size for payload analysis
                content_length = response.headers.get("content-length")
                if content_length:
                    span.set_attribute("http.response_content_length", int(content_length))
        except ImportError:
            logger.debug("OpenTelemetry not installed, skipping response tracing enrichment")
            pass
        except Exception as e:
            logger.debug("Response tracing enrichment error: %s", e)
            pass

        return response


def _categorize_request(path: str) -> str:
    """Map a URL path to a business domain for span tagging."""
    p = path.lower()
    if "/auth/" in p or "/login" in p or "/register" in p:
        return "auth"
    if "/catalog" in p or "/search" in p:
        return "catalog"
    if "/checkout" in p or "/circulation" in p or "/hold" in p:
        return "circulation"
    if "/fine" in p or "/payment" in p:
        return "finance"
    if "/user" in p or "/patron" in p or "/staff" in p:
        return "users"
    if "/room" in p:
        return "rooms"
    if "/indie" in p:
        return "indie"
    return "other"
