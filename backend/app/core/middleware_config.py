"""Middleware configuration for FastAPI application."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .logging import get_logger
from ..middleware.caching_headers import CachingHeadersMiddleware
from ..middleware.endpoint_tracker import EndpointTrackerMiddleware
from ..middleware.logging_middleware import RequestLoggingMiddleware
from ..middleware.memory_profiler import MemoryProfilerMiddleware
from ..middleware.security_headers import SecurityHeadersMiddleware

logger = get_logger(__name__)


def configure_middleware(app: FastAPI) -> None:
    """Configure all middleware for the FastAPI application.

    Middleware is added in reverse order of execution due to how FastAPI
    processes middleware (last added, first executed).

    Order of execution (first to last):
    1. CORS
    2. MemoryProfilerMiddleware (if enabled)
    3. RequestLoggingMiddleware
    4. EndpointTrackerMiddleware (if enabled)
    5. CachingHeadersMiddleware
    6. SecurityHeadersMiddleware
    """
    settings = get_settings()

    # Security headers middleware (runs last, added first)
    app.add_middleware(SecurityHeadersMiddleware)

    # Caching headers middleware - adds Cache-Control headers for efficient caching
    app.add_middleware(CachingHeadersMiddleware)

    # Endpoint tracking middleware (if enabled in settings)
    if settings.enable_endpoint_tracking:
        app.add_middleware(EndpointTrackerMiddleware)
        logger.info("Endpoint tracking middleware enabled")

    # Request/response logging middleware (add before CORS for proper execution order)
    app.add_middleware(RequestLoggingMiddleware)

    # Memory profiling middleware (if enabled in settings)
    if settings.enable_memory_profiling:
        app.add_middleware(
            MemoryProfilerMiddleware,
            sample_rate=settings.memory_profile_sample_rate,
        )
        logger.info("Memory profiling middleware enabled")

    # CORS - restricted to specific methods and headers for security
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "Accept",
            "Origin",
            "X-Requested-With",
            "X-Request-ID",
        ],
        expose_headers=["Content-Length", "Content-Type"],
        max_age=600,  # Cache preflight requests for 10 minutes
    )
