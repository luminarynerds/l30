"""Request/response logging middleware for tracking API calls."""

import json
import logging
import time
from typing import Callable

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger("app")


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log all HTTP requests and responses with performance metrics."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request and log with timing information."""
        # Skip logging for health checks
        if request.url.path in ["/health", "/api/v1/health"]:
            return await call_next(request)

        # Extract request information
        request_id = request.headers.get("x-request-id", "")
        method = request.method
        path = request.url.path
        query_params = dict(request.query_params)

        # Record start time
        start_time = time.time()

        # Get request body if present
        body = None
        if method in ["POST", "PUT", "PATCH"]:
            try:
                body = await request.body()
                # Mask sensitive fields
                if body:
                    try:
                        body_data = json.loads(body)
                        body_data = mask_sensitive_data(body_data)
                        body = json.dumps(body_data).encode()
                    except (json.JSONDecodeError, UnicodeDecodeError):
                        body = b"[binary data]"
            except Exception:
                body = b"[unable to read body]"

            # Re-attach body for actual processing
            async def receive():
                return {"type": "http.request", "body": body}

            request._receive = receive

        # Log request
        logger.info(
            f"request.started",
            extra={
                "request_id": request_id,
                "method": method,
                "path": path,
                "query_params": query_params,
                "client": request.client[0] if request.client else None,
                "user_agent": request.headers.get("user-agent", ""),
            },
        )

        # Process request
        try:
            response = await call_next(request)
        except Exception as exc:
            # Log the exception
            duration = time.time() - start_time
            logger.error(
                f"request.failed",
                exc_info=True,
                extra={
                    "request_id": request_id,
                    "method": method,
                    "path": path,
                    "duration_ms": round(duration * 1000, 2),
                    "error": str(exc),
                },
            )
            raise

        # Record response time
        duration = time.time() - start_time

        # Log response
        logger.info(
            f"request.completed",
            extra={
                "request_id": request_id,
                "method": method,
                "path": path,
                "status_code": response.status_code,
                "duration_ms": round(duration * 1000, 2),
                "content_length": response.headers.get("content-length", 0),
            },
        )

        # Add performance headers
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = str(duration)

        return response


def mask_sensitive_data(data: dict) -> dict:
    """Mask sensitive fields in request/response data."""
    sensitive_fields = {
        "password",
        "secret",
        "token",
        "api_key",
        "authorization",
        "credit_card",
        "ssn",
        "email",
    }

    def mask_dict(obj: dict) -> dict:
        """Recursively mask sensitive values."""
        if not isinstance(obj, dict):
            return obj

        masked = {}
        for key, value in obj.items():
            if key.lower() in sensitive_fields:
                masked[key] = "[REDACTED]"
            elif isinstance(value, dict):
                masked[key] = mask_dict(value)
            elif isinstance(value, list):
                masked[key] = [
                    mask_dict(item) if isinstance(item, dict) else item
                    for item in value
                ]
            else:
                masked[key] = value
        return masked

    return mask_dict(data)
