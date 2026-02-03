"""Security headers middleware for protecting against common web vulnerabilities."""

import re
from typing import Callable, List, Pattern

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response


# Patterns for endpoints that contain sensitive data and must NEVER be cached
# These patterns match API endpoints that return PII, session data, or financial info
SENSITIVE_ENDPOINT_PATTERNS: List[Pattern] = [
    # Authentication and session endpoints
    re.compile(r"^/api/v\d+/auth/"),
    # User profile endpoints (contains PII)
    re.compile(r"^/api/v\d+/me$"),
    re.compile(r"^/api/v\d+/users/\d+$"),
    # Patron data endpoints (contains PII: email, address, phone, etc.)
    re.compile(r"^/api/v\d+/staff/patrons"),
    re.compile(r"^/api/v\d+/patrons"),
    # Checkout/circulation endpoints (contains patron activity)
    re.compile(r"^/api/v\d+/staff/checkout"),
    re.compile(r"^/api/v\d+/staff/checkin"),
    re.compile(r"^/api/v\d+/circulation"),
    re.compile(r"^/api/v\d+/checkouts"),
    # Financial and payment endpoints
    re.compile(r"^/api/v\d+/fines"),
    re.compile(r"^/api/v\d+/payments"),
    re.compile(r"^/api/v\d+/financial"),
    re.compile(r"^/api/v\d+/billing"),
    # Session management
    re.compile(r"^/api/v\d+/sessions"),
    # Privacy-related endpoints
    re.compile(r"^/api/v\d+/privacy"),
    # Account settings
    re.compile(r"^/api/v\d+/account"),
    # Dashboard with potentially sensitive stats
    re.compile(r"^/api/v\d+/staff/dashboard"),
    # Holds and reservations (tied to patron identity)
    re.compile(r"^/api/v\d+/holds"),
    re.compile(r"^/api/v\d+/reservations"),
    # Reading history (sensitive patron activity)
    re.compile(r"^/api/v\d+/reading-history"),
    # Favorites/reading lists when authenticated
    re.compile(r"^/api/v\d+/favorites"),
    re.compile(r"^/api/v\d+/reading-lists"),
]


def _is_sensitive_endpoint(path: str) -> bool:
    """Check if the request path matches a sensitive endpoint pattern.

    Args:
        path: The request URL path

    Returns:
        True if the endpoint handles sensitive data, False otherwise
    """
    for pattern in SENSITIVE_ENDPOINT_PATTERNS:
        if pattern.match(path):
            return True
    return False


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all HTTP responses.

    Headers included:
    - Strict-Transport-Security (HSTS): Forces HTTPS connections for 1 year
    - X-Content-Type-Options: Prevents MIME-type sniffing
    - X-Frame-Options: Prevents clickjacking attacks
    - X-XSS-Protection: Legacy XSS protection for older browsers
    - Referrer-Policy: Controls referrer information sent with requests
    - Permissions-Policy: Restricts browser features
    - Content-Security-Policy: Restricts resource loading (enforcing mode)
    - Cache-Control: Prevents caching of sensitive data (for authenticated endpoints)
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request and add security headers to response."""
        response = await call_next(request)
        path = request.url.path

        # HSTS: Force all future connections to use HTTPS for 1 year
        # includeSubDomains: Apply policy to all subdomains
        # preload: Allow inclusion in HSTS preload lists (optional but recommended)
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"

        # Prevent MIME-type sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"

        # Prevent clickjacking - allow framing only from same origin
        response.headers["X-Frame-Options"] = "SAMEORIGIN"

        # Legacy XSS protection for older browsers
        response.headers["X-XSS-Protection"] = "1; mode=block"

        # Control referrer information
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # Restrict browser features
        # Note: geolocation=(self) is enabled for bookmobile tracking and branch finder features
        response.headers["Permissions-Policy"] = (
            "geolocation=(self), microphone=(), camera=(), payment=()"
        )

        # Content Security Policy - enforcing mode
        # SECURITY: CSP helps prevent XSS attacks by controlling resource loading
        #
        # UNSAFE-INLINE SCRIPT ACCEPTANCE (H2):
        # This CSP allows 'unsafe-inline' for scripts to support the existing frontend framework.
        # This is an ACCEPTED RISK for the following reasons:
        # 1. The frontend is tightly integrated with Tailwind CSS which requires inline styles
        # 2. Refactoring to use nonces would require substantial frontend changes across all components
        # 3. The risk is mitigated by:
        #    - No user-generated content is rendered as script (content is sanitized at the API layer)
        #    - X-XSS-Protection header provides legacy browser protection
        #    - Frame-ancestors set to 'self' prevents clickjacking-based XSS delivery
        #    - HTTPOnly cookies prevent JavaScript access to sensitive tokens
        #    - CSRF tokens required for state-changing operations
        #
        # FUTURE REMEDIATION (H7):
        # To eliminate unsafe-inline for scripts:
        # 1. Migrate frontend to use Content Security Policy nonces on inline <script> tags
        # 2. Generate unique nonces on each request and pass via template context
        # 3. Update all inline script blocks to include nonce attribute
        # 4. Set script-src to 'self' and remove 'unsafe-inline'
        # This work is tracked for future implementation.
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://static.cloudflareinsights.com; "  # See documentation above - accepted risk
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; "
            "img-src 'self' data: https:; "
            "font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com; "
            "connect-src 'self' https:; "
            "frame-ancestors 'self'; "
            "base-uri 'self'; "
            "form-action 'self'"
        )

        # Cache-Control headers for sensitive endpoints
        # SECURITY: Prevent browsers and proxies from caching sensitive data like:
        # - Patron PII (names, addresses, phone numbers, emails)
        # - Session tokens and authentication data
        # - Financial/payment information
        # - Reading history and patron activity
        #
        # For sensitive endpoints, we use strict no-cache directives:
        # - no-store: Don't store in any cache (browser, proxy, CDN)
        # - no-cache: Must revalidate before using cached response
        # - must-revalidate: Cache must obey freshness info
        # - private: Only browser can cache, not shared caches/proxies
        # - max-age=0: Treat as immediately stale
        #
        # For non-sensitive API endpoints, we allow private caching with short TTL
        # For static assets, we don't set Cache-Control (let default behavior apply)
        if _is_sensitive_endpoint(path):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private, max-age=0"
            response.headers["Pragma"] = "no-cache"  # HTTP/1.0 backwards compatibility
            response.headers["Expires"] = "0"  # HTTP/1.0 backwards compatibility
        elif path.startswith("/api/"):
            # Non-sensitive API endpoints: allow private caching with short TTL
            # This helps with performance while still protecting shared caches
            response.headers["Cache-Control"] = "private, max-age=60"

        return response
