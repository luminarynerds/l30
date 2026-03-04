import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .api.v1.registry import register_all_routers
from .core.branding import get_branding
from .core.config import get_settings
from .core.exceptions import APIError
from .core.logging import get_logger, setup_logging
from .core.middleware_config import configure_middleware
from .core.monitoring import setup_sentry
from .core.rate_limit import limiter
from .core.tracing import setup_tracing, shutdown_tracing
from .middleware.security_headers import SecurityHeadersMiddleware
from .middleware.tracing_middleware import TracingEnrichmentMiddleware
from .middleware.caching_headers import CachingHeadersMiddleware
from .middleware.endpoint_tracker import EndpointTrackerMiddleware
from .middleware.logging_middleware import RequestLoggingMiddleware
from .middleware.memory_profiler import MemoryProfilerMiddleware
from .middleware.rate_limit_middleware import CategoryRateLimitMiddleware
from .middleware.query_counter import QueryCounterMiddleware, install_query_counter_hook
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.exceptions import RequestValidationError
from .core.errors import APIError as NeuroAPIError

# Lazy imports for heavy services - deferred to startup events
# This avoids importing these heavy modules during app initialization
# _init_scheduler, _shutdown_scheduler, _init_sip2_server, _shutdown_sip2_server
# _rfid_ws_manager, _patron_ws_manager are imported later in startup/shutdown events
_init_scheduler = None
_shutdown_scheduler = None
_init_sip2_server = None
_shutdown_sip2_server = None
_rfid_ws_manager = None
_patron_ws_manager = None

# Initialize logging and monitoring
setup_logging()
setup_sentry()
logger = get_logger(__name__)

settings = get_settings()
branding = get_branding()

app = FastAPI(
    title=branding.API_TITLE,
    description=branding.API_DESCRIPTION,
    version=branding.API_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Initialize OpenTelemetry distributed tracing (must run before middleware setup)
setup_tracing(app)

# Rate limiting via slowapi (per-endpoint @limiter.limit() decorators)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# Global exception handlers for consistent error responses

@app.exception_handler(NeuroAPIError)
async def neuro_api_error_handler(request: Request, exc: NeuroAPIError):
    """Handle NeuroAPIError with dual-message response (neurodivergent-friendly)."""
    request_id = request.headers.get("x-request-id", "")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": f"HTTP_{exc.status_code}",
                "message": exc.detail,
                "staff_detail": exc.staff_detail,
                "next_steps": exc.next_steps,
                "request_id": request_id,
            }
        },
    )
@app.exception_handler(APIError)
async def api_error_handler(request: Request, exc: APIError):
    """Handle domain exceptions (APIError hierarchy) with consistent response format.

    This allows services to raise domain-specific exceptions (BusinessLogicError,
    ResourceNotFoundError, etc.) without importing FastAPI, improving reusability.
    """
    request_id = request.headers.get("x-request-id", "")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.code.value,
                "message": exc.message,
                "request_id": request_id,
                **({"details": exc.details} if exc.details else {}),
            }
        },
        headers={
            "X-Request-ID": request_id,
            **(exc.headers or {}),
        } if request_id or exc.headers else None,
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """Handle HTTP exceptions with consistent response format."""
    request_id = request.headers.get("x-request-id", "")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": f"HTTP_{exc.status_code}",
                "message": exc.detail,
                "request_id": request_id,
            }
        },
        headers={"X-Request-ID": request_id} if request_id else None,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle validation errors with consistent response format."""
    request_id = request.headers.get("x-request-id", "")
    # Extract field errors without exposing internal details
    errors = []
    for error in exc.errors():
        field = ".".join(str(loc) for loc in error.get("loc", []))
        errors.append({
            "field": field,
            "message": error.get("msg", "Invalid value"),
            "type": error.get("type", "validation_error"),
        })

    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request validation failed",
                "details": errors,
                "request_id": request_id,
            }
        },
        headers={"X-Request-ID": request_id} if request_id else None,
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """Handle unhandled exceptions - log and return generic error."""
    request_id = request.headers.get("x-request-id", "")

    # Log the full exception for debugging
    logger.error(
        "Unhandled exception",
        exc_info=True,
        extra={
            "request_id": request_id,
            "path": request.url.path,
            "method": request.method,
            "error_type": type(exc).__name__,
        },
    )

    # Report to Sentry
    sentry_sdk.capture_exception(exc)

    # Return generic error to avoid leaking internal details
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected error occurred",
                "request_id": request_id,
            }
        },
        headers={"X-Request-ID": request_id} if request_id else None,
    )


# Configure all middleware (CORS, security headers, logging, etc.)
configure_middleware(app)

# Category-based rate limiting middleware (Redis-backed distributed tracking).
# Classifies every endpoint into a category and enforces per-category,
# per-IP limits using a sliding window stored in Redis sorted sets.
if settings.rate_limit_enabled:
    from .core.cache import get_redis
    app.add_middleware(
        CategoryRateLimitMiddleware,
        redis_getter=get_redis,
        enabled=True,
    )
    logger.info("Category-based rate limiting middleware enabled (Redis-backed)")

# Caching headers middleware - adds Cache-Control headers for efficient caching
app.add_middleware(CachingHeadersMiddleware)

# Endpoint tracking middleware (if enabled in settings)
if settings.enable_endpoint_tracking:
    app.add_middleware(EndpointTrackerMiddleware)
    logger.info("Endpoint tracking middleware enabled")

# SQL query counter middleware — logs warnings for N+1 regressions and
# exposes X-Query-Count header in debug mode.
app.add_middleware(QueryCounterMiddleware, threshold=10, debug=settings.debug)

# Install the SQLAlchemy engine hook so each SQL statement increments the
# per-request counter.
from .core.database import engine as _db_engine
install_query_counter_hook(_db_engine)
logger.info("SQL query counter middleware installed")

# Request/response logging middleware (add before CORS for proper execution order)
app.add_middleware(RequestLoggingMiddleware)

# OpenTelemetry span enrichment middleware (adds domain tags, request ID to spans)
if settings.otel_enabled:
    app.add_middleware(TracingEnrichmentMiddleware)
    logger.info("OpenTelemetry tracing enrichment middleware enabled")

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

# Flag to track if routers have been registered
_routers_registered = False

@app.on_event("startup")
async def startup_event():
    """Log application startup, warm caches, and initialize background scheduler."""
    global _routers_registered

    # Register all API routers on first startup to defer loading time
    if not _routers_registered:
        register_all_routers(app)
        _routers_registered = True
        logger.info("API routers registered")

    logger.info(
        "LSC Library API starting up",
        extra={
            "version": settings.app_version,
            "environment": settings.environment,
            "debug": settings.debug,
        },
    )

    # Warm caches to reduce cold-start latency for first requests
    # This pre-populates Redis, database pool, and frequently accessed data
    if settings.cache_warming_enabled:
        try:
            from .services.cache_warming_service import warm_caches
            warming_status = await warm_caches(
                include_recommendations=settings.cache_warming_include_recommendations,
                include_catalog=settings.cache_warming_include_catalog,
            )
            logger.info(
                "Cache warming completed",
                extra={
                    "total_duration_ms": warming_status.total_duration_ms,
                    "is_warm": warming_status.is_warm,
                    "caches_warmed": len([r for r in warming_status.results if r.success]),
                },
            )
        except Exception as e:
            # Cache warming failure should not prevent startup
            logger.warning(f"Cache warming failed (non-fatal): {e}")

    # Fix legacy holds with NULL expires_at to prevent indefinite item blocking
    try:
        from .core.database import AsyncSessionLocal
        from .services.hold_service import fix_null_expires_at_holds

        async with AsyncSessionLocal() as db:
            fixed_count = await fix_null_expires_at_holds(db)
            await db.commit()
            if fixed_count > 0:
                logger.info(
                    "Fixed legacy holds with NULL expires_at",
                    extra={"fixed_count": fixed_count},
                )
    except Exception as e:
        logger.warning(f"Hold expires_at cleanup failed (non-fatal): {e}")

    # Import lazily to avoid loading these heavy modules during app initialization
    from .services.schedulers import init_scheduler as _init_scheduler
    from .services.sip2.server import init_sip2_server as _init_sip2_server
    from .services.rfid_websocket import rfid_ws_manager as _rfid_ws_manager
    from .core.websocket import patron_ws_manager as _patron_ws_manager

    # Ensure all SQLAlchemy mappers are fully configured before the scheduler
    # starts executing jobs. Without this, the first scheduled job to fire
    # triggers mapper configuration, which can fail if string-based
    # relationship references haven't been resolved yet.
    try:
        from sqlalchemy.orm import configure_mappers
        from . import models as _  # noqa: F401 — force all model imports
        configure_mappers()
        logger.info("SQLAlchemy mappers configured successfully")
    except Exception as e:
        logger.error(f"SQLAlchemy mapper configuration failed: {e}", exc_info=True)

    # Initialize background job scheduler
    _init_scheduler()

    # Initialize SIP2 server for self-checkout kiosk integration
    if settings.sip2_enabled:
        await _init_sip2_server()
        logger.info(
            "SIP2 server initialized",
            extra={
                "host": settings.sip2_host,
                "port": settings.sip2_port,
            },
        )

    # Start RFID WebSocket session cleanup task
    await _rfid_ws_manager.start_cleanup_task()
    logger.info("RFID WebSocket cleanup task started")

    # Start patron notification WebSocket manager
    await _patron_ws_manager.start()
    logger.info("Patron WebSocket manager started")

    # Register event store notification subscribers for real-time WebSocket delivery
    try:
        from .infrastructure.event_store.store import EventStore
        from .infrastructure.event_store.notification_subscriber import (
            register_notification_subscribers,
        )

        event_store = EventStore()
        register_notification_subscribers(event_store)
        # Store on app state so services can access the same instance
        app.state.event_store = event_store
        logger.info("Event store notification subscribers registered")
    except Exception as e:
        logger.warning(f"Event store notification subscriber setup failed (non-fatal): {e}")


@app.on_event("shutdown")
async def shutdown_event():
    """Log application shutdown, stop scheduler, and dispose database connections."""
    # Import lazily to avoid loading these heavy modules during app initialization
    from .core.websocket import patron_ws_manager as _patron_ws_manager
    from .services.rfid_websocket import rfid_ws_manager as _rfid_ws_manager
    from .services.schedulers import shutdown_scheduler as _shutdown_scheduler

    # Stop patron notification WebSocket manager
    await _patron_ws_manager.stop()
    logger.info("Patron WebSocket manager stopped")

    # Stop RFID WebSocket cleanup task
    await _rfid_ws_manager.stop_cleanup_task()
    logger.info("RFID WebSocket cleanup task stopped")

    # Shutdown SIP2 server
    if settings.sip2_enabled:
        from .services.sip2.server import shutdown_sip2_server as _shutdown_sip2_server
        await _shutdown_sip2_server()
        logger.info("SIP2 server shutdown complete")

    # Shutdown background job scheduler
    _shutdown_scheduler()
    # Dispose database connection pool
    from .core.database import dispose_engine
    await dispose_engine()
    # Close LOC BIBFRAME HTTP client
    from .services.loc_bibframe_service import loc_bibframe_service
    await loc_bibframe_service.close()
    logger.info("LOC BIBFRAME client closed")
    # Flush pending trace spans before exit
    shutdown_tracing()
    logger.info("LSC Library API shutting down")


@app.get("/health")
async def health_check():
    """Basic liveness check – returns 200 if the process is alive.

    Intentionally lightweight: no DB/Redis calls.
    """
    from datetime import datetime, timezone

    return {
        "status": "healthy",
        "service": "lsc-library",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": settings.app_version,
    }


@app.get("/status")
async def status_redirect():
    """Redirect to the API status dashboard."""
    return RedirectResponse(url="/api/v1/api-status/dashboard")


@app.get("/api/v1/health")
async def api_health():
    """Quick API health probe – verifies DB + Redis connectivity."""
    import time as _time
    from datetime import datetime, timezone
    from sqlalchemy import text as _text

    checks = {}
    overall = "ok"

    # Quick DB check
    try:
        from .core.database import AsyncSessionLocal
        _start = _time.perf_counter()
        async with AsyncSessionLocal() as session:
            result = await session.execute(_text("SELECT 1"))
            result.scalar()
        checks["database"] = {
            "status": "healthy",
            "response_time_ms": round((_time.perf_counter() - _start) * 1000, 2),
        }
    except Exception as e:
        checks["database"] = {"status": "unhealthy", "error": str(e)}
        overall = "unhealthy"

    # Quick Redis check
    try:
        import redis.asyncio as _aioredis
        _start = _time.perf_counter()
        _rc = _aioredis.from_url(
            settings.redis_url, socket_connect_timeout=3, socket_timeout=3,
        )
        await _rc.ping()
        checks["redis"] = {
            "status": "healthy",
            "response_time_ms": round((_time.perf_counter() - _start) * 1000, 2),
        }
        await _rc.aclose()
    except Exception as e:
        checks["redis"] = {"status": "unhealthy", "error": str(e)}
        if overall != "unhealthy":
            overall = "degraded"

    response = {
        "status": overall,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": checks,
    }
    if overall == "unhealthy":
        return JSONResponse(status_code=503, content=response)
    return response


@app.get("/api/v1/health/db")
async def database_health():
    """Database health check endpoint with connection pool and query latency metrics.

    Returns connection pool status, query latency, and overall database health.
    Use this for monitoring dashboards and alerting.

    SECURITY: Strips detailed pool metrics. Detailed DB health should be
    exposed via authenticated admin endpoints or monitoring infrastructure only.
    """
    import time
    from sqlalchemy import text
    from .core.database import engine as async_engine, AsyncSessionLocal as async_session_factory

    # SECURITY: Only expose status and connectivity — no pool metrics, no error details
    health_status = {
        "status": "healthy",
        "database": "unknown",
    }

    try:
        # Test query latency with a simple query
        start_time = time.perf_counter()
        async with async_session_factory() as session:
            result = await session.execute(text("SELECT 1"))
            _ = result.scalar()
        end_time = time.perf_counter()

        latency_ms = (end_time - start_time) * 1000
        health_status["database"] = "connected"

        # Warn if latency is high
        if latency_ms > 100:
            health_status["status"] = "degraded"

        # Log pool metrics server-side only (not exposed to unauthenticated callers)
        pool = async_engine.pool
        pool_checked_out = pool.checkedout()
        pool_total = pool.size() + pool.overflow()
        if pool_checked_out >= pool_total:
            health_status["status"] = "degraded"
            logger.warning("Database connection pool exhausted")

    except Exception as e:
        health_status["status"] = "unhealthy"
        health_status["database"] = "disconnected"
        logger.error(f"Database health check failed: {e}")

    # Return appropriate HTTP status code
    if health_status["status"] == "unhealthy":
        return JSONResponse(status_code=503, content=health_status)
    elif health_status["status"] == "degraded":
        return JSONResponse(status_code=200, content=health_status)

    return health_status
