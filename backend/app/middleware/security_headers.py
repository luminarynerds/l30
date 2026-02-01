"""Security headers middleware for protecting against common web vulnerabilities."""

from typing import Callable

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response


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
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request and add security headers to response."""
        response = await call_next(request)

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

        return response
