# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
CSRF Protection Middleware

Implements CSRF (Cross-Site Request Forgery) protection for state-changing
operations using the Double Submit Cookie pattern with cryptographically
secure tokens.

For panic alert endpoints, this ensures that POST requests are only accepted
from legitimate frontend applications, not from malicious third-party sites.
"""

import hmac
import logging
import secrets
from typing import Optional

from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger(__name__)

# CSRF token configuration
CSRF_TOKEN_LENGTH = 32  # 256 bits
CSRF_HEADER_NAME = "X-CSRF-Token"
CSRF_COOKIE_NAME = "csrf_token"

# HTTP methods that require CSRF protection (state-changing operations)
CSRF_PROTECTED_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})

# Paths exempt from CSRF protection
CSRF_EXEMPT_PATHS = frozenset({
    "/api/v1/auth/login",
    "/api/v1/auth/logout",
    "/api/v1/auth/refresh",
    "/api/v1/auth/register",
    "/api/v1/health",
    "/api/v1/health/db",
    "/docs",
    "/redoc",
    "/openapi.json",
})


def generate_csrf_token() -> str:
    """
    Generate a cryptographically secure CSRF token.

    Returns:
        A URL-safe token string
    """
    return secrets.token_urlsafe(CSRF_TOKEN_LENGTH)


def verify_csrf_token(cookie_token: Optional[str], header_token: Optional[str]) -> bool:
    """
    Verify that the CSRF token from the cookie matches the token from the header.

    Uses constant-time comparison to prevent timing attacks.

    Args:
        cookie_token: Token from the CSRF cookie
        header_token: Token from the X-CSRF-Token header

    Returns:
        True if tokens match, False otherwise
    """
    if not cookie_token or not header_token:
        return False

    # Use constant-time comparison to prevent timing attacks
    return hmac.compare_digest(cookie_token, header_token)


class CSRFProtectionMiddleware(BaseHTTPMiddleware):
    """
    Middleware that enforces CSRF protection using the Double Submit Cookie pattern.

    For each state-changing request (POST, PUT, PATCH, DELETE):
    1. Checks for a CSRF token in both the cookie and the request header
    2. Verifies that both tokens match using constant-time comparison
    3. Rejects the request with 403 Forbidden if tokens don't match

    For GET requests:
    1. Generates a new CSRF token if one doesn't exist
    2. Sets it as a cookie for the client to include in subsequent requests

    Parameters
    ----------
    app:
        The ASGI application.
    enabled:
        Master switch. When ``False`` the middleware is a no-op.
    secret_key:
        Secret key for HMAC token generation (optional, uses secrets if not provided)
    """

    def __init__(self, app, enabled: bool = True, secret_key: Optional[str] = None):
        super().__init__(app)
        self._enabled = enabled
        self._secret_key = secret_key or secrets.token_hex(32)

    async def dispatch(self, request: Request, call_next) -> Response:
        if not self._enabled:
            return await call_next(request)

        path = request.url.path
        method = request.method.upper()

        # Skip exempt paths
        if path in CSRF_EXEMPT_PATHS:
            return await call_next(request)

        # Skip non-API paths
        if not path.startswith("/api"):
            return await call_next(request)

        # For state-changing methods, verify CSRF token
        if method in CSRF_PROTECTED_METHODS:
            cookie_token = request.cookies.get(CSRF_COOKIE_NAME)
            header_token = request.headers.get(CSRF_HEADER_NAME)

            if not verify_csrf_token(cookie_token, header_token):
                logger.warning(
                    "CSRF token verification failed",
                    extra={
                        "path": path,
                        "method": method,
                        "has_cookie_token": bool(cookie_token),
                        "has_header_token": bool(header_token),
                        "client_ip": self._get_client_ip(request),
                    }
                )

                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "error": {
                            "code": "CSRF_VALIDATION_FAILED",
                            "message": (
                                "CSRF token validation failed. This request appears to be "
                                "a potential cross-site request forgery attack. Please refresh "
                                "the page and try again."
                            ),
                        }
                    }
                )

        # Process the request
        response = await call_next(request)

        # For GET requests, set a CSRF token if one doesn't exist
        if method == "GET" and not request.cookies.get(CSRF_COOKIE_NAME):
            csrf_token = generate_csrf_token()
            response.set_cookie(
                key=CSRF_COOKIE_NAME,
                value=csrf_token,
                httponly=False,  # Must be readable by JavaScript
                secure=True,  # Only send over HTTPS in production
                samesite="strict",  # Strict same-site policy
                max_age=86400,  # 24 hours
            )
            # Also set as response header for immediate use
            response.headers[CSRF_HEADER_NAME] = csrf_token

        return response

    @staticmethod
    def _get_client_ip(request: Request) -> str:
        """Extract the client IP, respecting X-Forwarded-For."""
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        if request.client:
            return request.client.host
        return "unknown"


class PanicAlertCSRFValidator:
    """
    CSRF validator specifically for panic alert endpoints.

    Can be used as a dependency in FastAPI routes for explicit CSRF validation.
    """

    @staticmethod
    async def validate(request: Request) -> bool:
        """
        Validate CSRF token for panic alert requests.

        Args:
            request: The FastAPI request object

        Returns:
            True if CSRF token is valid

        Raises:
            HTTPException: If CSRF validation fails
        """
        cookie_token = request.cookies.get(CSRF_COOKIE_NAME)
        header_token = request.headers.get(CSRF_HEADER_NAME)

        if not verify_csrf_token(cookie_token, header_token):
            logger.warning(
                "Panic alert CSRF validation failed",
                extra={
                    "path": request.url.path,
                    "has_cookie_token": bool(cookie_token),
                    "has_header_token": bool(header_token),
                }
            )

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF token validation failed. Please refresh the page and try again."
            )

        return True
