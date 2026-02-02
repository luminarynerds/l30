"""Request/response logging middleware for tracking API calls."""

import json
import logging
import time
import uuid
from typing import Any, Callable

import sentry_sdk
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger("app")

# Fields that should never be logged - covers common variations
SENSITIVE_FIELDS = {
    # Authentication & passwords
    "password",
    "new_password",
    "current_password",
    "old_password",
    "password_hash",
    "hashed_password",
    # Tokens
    "token",
    "access_token",
    "refresh_token",
    "reset_token",
    "verification_token",
    "auth_token",
    "bearer",
    "jwt",
    # API keys & secrets
    "secret",
    "secret_key",
    "api_key",
    "apikey",
    "private_key",
    # Headers that may contain auth
    "authorization",
    "x-api-key",
    # Sensitive PII
    "credit_card",
    "card_number",
    "cvv",
    "ssn",
    "social_security",
    # Note: email intentionally excluded - useful for debugging
    # and not as sensitive as passwords/tokens
}

# Query parameter names that might contain sensitive data
SENSITIVE_QUERY_PARAMS = {
    "token",
    "access_token",
    "refresh_token",
    "reset_token",
    "verification_token",
    "key",
    "api_key",
    "apikey",
    "secret",
    "password",
    "code",  # OAuth codes
}


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log all HTTP requests and responses with performance metrics."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request and log with timing information."""
        # Skip logging for health checks
        if request.url.path in ["/health", "/api/v1/health"]:
            return await call_next(request)

        # Extract request information - generate request ID if not provided
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        method = request.method
        path = request.url.path

        # Mask sensitive query parameters
        query_params = mask_query_params(dict(request.query_params))

        # Set Sentry context for correlation
        sentry_sdk.set_tag("request_id", request_id)
        sentry_sdk.set_context("request", {
            "request_id": request_id,
            "method": method,
            "path": path,
        })

        # Record start time
        start_time = time.time()

        # Get request body if present
        body = None
        original_body = None
        # Skip body reading for auth endpoints to avoid middleware conflicts
        if method in ["POST", "PUT", "PATCH"] and "/auth/login" not in path and "/auth/register" not in path:
            try:
                original_body = await request.body()
                body = original_body
                # Mask sensitive fields for logging only
                if body:
                    try:
                        body_data = json.loads(body)
                        body_data = mask_sensitive_data(body_data)
                        body = json.dumps(body_data).encode()
                    except (json.JSONDecodeError, UnicodeDecodeError):
                        body = b"[binary data]"
            except Exception as e:
                logger.warning(f"Failed to read request body: {e}")
                body = b"[unable to read body]"

            # Re-attach original body for actual processing
            body_sent = False
            async def receive():
                nonlocal body_sent
                if not body_sent:
                    body_sent = True
                    return {"type": "http.request", "body": original_body or b""}
                return {"type": "http.disconnect"}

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


def mask_sensitive_data(data: Any) -> Any:
    """Mask sensitive fields in request/response data.

    Recursively processes dicts and lists to redact sensitive values
    based on field names defined in SENSITIVE_FIELDS.
    """
    if isinstance(data, dict):
        masked = {}
        for key, value in data.items():
            # Check if key matches any sensitive field (case-insensitive)
            key_lower = key.lower().replace("-", "_").replace(" ", "_")
            if key_lower in SENSITIVE_FIELDS:
                masked[key] = "[REDACTED]"
            else:
                masked[key] = mask_sensitive_data(value)
        return masked
    elif isinstance(data, list):
        return [mask_sensitive_data(item) for item in data]
    else:
        return data


def mask_query_params(params: dict[str, Any]) -> dict[str, Any]:
    """Mask sensitive query parameters.

    Query params often contain tokens, verification codes, etc.
    that should not be logged.
    """
    masked = {}
    for key, value in params.items():
        key_lower = key.lower().replace("-", "_").replace(" ", "_")
        if key_lower in SENSITIVE_QUERY_PARAMS:
            masked[key] = "[REDACTED]"
        else:
            masked[key] = value
    return masked
