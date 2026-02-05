import sentry_sdk
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from starlette.exceptions import HTTPException as StarletteHTTPException

from .api.v1 import (acquisition, acquisition_external, acquisition_po,
                     acquisition_selection, acquisition_vendors, admin, admin_analytics, ai_settings,
                     ai_tools, announcements, annual_reports, api_status, audit_logs, audit_reversal, auth, bibframe_catalog, board, book_challenges,
                     book_clubs, board_committees, board_motions, board_public_comments, board_reports, branches, cannabis_strains, card_applications, catalog,
<<<<<<< HEAD
                     cipa_compliance, circulation, compliance, consortiums, content_flags, edi, emergency_operations, emergency_routing, end_of_day, faq_chatbot, financial_reports,
                     focus_time, cohorts, community, database_subscriptions, equipment, events, favorites, genealogy, gutenberg,
=======
                     cipa_compliance, circulation, compliance, consortiums, content_flags, edi, emergency_operations, emergency_routing, end_of_day, end_of_shift, faq_chatbot, financial_reports,
                     cohorts, community, database_subscriptions, equipment, events, favorites, genealogy, gutenberg,
>>>>>>> pr-544-rebase
                     homebound_applications, homebound_deliveries, homebound_reports, homebound_volunteers,
                     indie_admin_advanced, indie_authors, indie_author_dashboard, indie_catalog, indie_discovery, indie_ebooks, joy_capture,
                     indie_lending, indie_marc, indie_reading_lists, indie_review, indie_royalties, indie_stripe_connect, inventory, intelligent_scheduling, knowledge_base,
                     lcsh, law_enforcement, learning, learning_certificates,
                     learning_gamification, learning_lessons, learning_paths,
                     learning_quizzes, legal, library_agents, lifecycle, link_health, linked_data, manga_cataloging, marketing, material_cost, meta_tags, monitoring,
<<<<<<< HEAD
                     notifications, organization_features, outreach, partner_collaboration, patron_boundaries, patron_communication,
                     patron_segmentation, permissions, privacy, public_records, publishers, reading, reading_lists_public, reading_minutes,
=======
                     notifications, organization_features, outreach, partner_collaboration, patron_communication,
                     patron_segmentation, perfectionism_antidotes, permissions, privacy, public_records, publishers, reading, reading_lists_public, reading_minutes,
>>>>>>> pr-545-rebase
                     reading_programs, releases, reports, review_responses, rfid, roles, rubrics, school_reading_partnerships, series_management, shift_swap, signage, sip2, sparql, social_sharing, staff,
                     staff_catalog, staff_circulation, staff_collection_alerts, staff_dashboard, staff_error_recovery, staff_fines, staff_medical_emergency_alerts,
staff_outreach, staff_patrons_account, staff_picks, staff_reports, staff_rooms, state_compliance, storytime, strategic, streaming, support, system_status, tech_booking, staff_tech_booking, threat_response, training,

staff_outreach, staff_patrons_account, staff_picks, staff_reports, staff_rooms, state_compliance, storytime, strategic, streaming, support, task_batching, tech_booking, staff_tech_booking, threat_response, training,
                     unified_search, users, walk_in_rooms, z3950_cataloging)
from .core.config import get_settings
from .core.exceptions import APIError
from .core.logging import get_logger, setup_logging
from .core.monitoring import setup_sentry
from .core.rate_limit import limiter
from .middleware.logging_middleware import RequestLoggingMiddleware
from .middleware.memory_profiler import MemoryProfilerMiddleware
from .middleware.security_headers import SecurityHeadersMiddleware
from .middleware.caching_headers import CachingHeadersMiddleware
from .middleware.endpoint_tracker import EndpointTrackerMiddleware
from .services.scheduler_service import init_scheduler, shutdown_scheduler
from .services.sip2.server import init_sip2_server, shutdown_sip2_server
from .services.rfid_websocket import rfid_ws_manager

# Initialize logging and monitoring
setup_logging()
setup_sentry()
logger = get_logger(__name__)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Little Schitt Creek Library System API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# Global exception handlers for consistent error responses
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

# Routers
app.include_router(admin.router, prefix="/api/v1")
app.include_router(admin_analytics.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(bibframe_catalog.router, prefix="/api/v1")
app.include_router(card_applications.router, prefix="/api/v1")
app.include_router(catalog.router, prefix="/api/v1")
app.include_router(events.router, prefix="/api/v1")
app.include_router(circulation.router, prefix="/api/v1")
app.include_router(emergency_routing.router)
app.include_router(emergency_operations.router, prefix="/api/v1")
app.include_router(learning.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(reading_minutes.router, prefix="/api/v1")
app.include_router(cohorts.router, prefix="/api/v1")
app.include_router(book_clubs.router, prefix="/api/v1")
app.include_router(board.router, prefix="/api/v1")
app.include_router(board_committees.router, prefix="/api/v1")
app.include_router(board_motions.router, prefix="/api/v1")
app.include_router(board_public_comments.router, prefix="/api/v1")
app.include_router(board_reports.router, prefix="/api/v1")
app.include_router(acquisition.router, prefix="/api/v1")
app.include_router(inventory.router, prefix="/api/v1")
app.include_router(equipment.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(financial_reports.router, prefix="/api/v1")
app.include_router(annual_reports.router, prefix="/api/v1")
app.include_router(training.router, prefix="/api/v1")
app.include_router(ai_settings.router, prefix="/api/v1")
app.include_router(strategic.router, prefix="/api/v1")
app.include_router(library_agents.router, prefix="/api/v1")
app.include_router(reading.router, prefix="/api/v1")
app.include_router(reading_lists_public.router, prefix="/api/v1")
app.include_router(reading_programs.router, prefix="/api/v1")
app.include_router(school_reading_partnerships.router, prefix="/api/v1")
app.include_router(releases.router, prefix="/api/v1")
app.include_router(favorites.router, prefix="/api/v1")
app.include_router(series_management.router, prefix="/api/v1")
app.include_router(lifecycle.router, prefix="/api/v1")
app.include_router(material_cost.router, prefix="/api/v1")
app.include_router(ai_tools.router, prefix="/api/v1")
app.include_router(knowledge_base.router, prefix="/api/v1")
app.include_router(faq_chatbot.router, prefix="/api/v1")
app.include_router(announcements.router, prefix="/api/v1")
app.include_router(storytime.router, prefix="/api/v1")
app.include_router(signage.router, prefix="/api/v1")
app.include_router(api_status.router, prefix="/api/v1")
app.include_router(community.router, prefix="/api/v1")
app.include_router(organization_features.router, prefix="/api/v1")
app.include_router(learning_paths.router, prefix="/api/v1")
app.include_router(indie_authors.router, prefix="/api/v1")
app.include_router(indie_ebooks.router, prefix="/api/v1")
app.include_router(indie_review.router, prefix="/api/v1")
app.include_router(indie_catalog.router, prefix="/api/v1")
app.include_router(indie_lending.router, prefix="/api/v1")
app.include_router(indie_marc.router, prefix="/api/v1")
app.include_router(indie_discovery.router, prefix="/api/v1")
app.include_router(indie_reading_lists.router, prefix="/api/v1")
app.include_router(indie_royalties.router, prefix="/api/v1")
app.include_router(indie_stripe_connect.router, prefix="/api/v1")
app.include_router(indie_author_dashboard.router, prefix="/api/v1")
app.include_router(indie_admin_advanced.router, prefix="/api/v1")

# Acquisition modules
app.include_router(acquisition_vendors.router, prefix="/api/v1")
app.include_router(acquisition_selection.router, prefix="/api/v1")
app.include_router(acquisition_po.router, prefix="/api/v1")
app.include_router(acquisition_external.router, prefix="/api/v1")
app.include_router(edi.router, prefix="/api/v1")

# Database subscriptions and proxy management
app.include_router(database_subscriptions.router, prefix="/api/v1")

# Genealogy resources
app.include_router(genealogy.router, prefix="/api/v1")

# Staff modules
app.include_router(staff_circulation.router, prefix="/api/v1")
app.include_router(staff_fines.router, prefix="/api/v1")
app.include_router(staff_catalog.router, prefix="/api/v1")
app.include_router(staff_collection_alerts.router, prefix="/api/v1")
app.include_router(staff_error_recovery.router, prefix="/api/v1")
app.include_router(staff_medical_emergency_alerts.router, prefix="/api/v1")
app.include_router(staff_reports.router, prefix="/api/v1")
app.include_router(staff_dashboard.router, prefix="/api/v1")
app.include_router(staff_patrons_account.router, prefix="/api/v1")
app.include_router(staff_picks.router, prefix="/api/v1")
app.include_router(staff_rooms.router, prefix="/api/v1")
app.include_router(walk_in_rooms.router, prefix="/api/v1")
app.include_router(tech_booking.router, prefix="/api/v1")
app.include_router(staff_tech_booking.router, prefix="/api/v1")
app.include_router(shift_swap.router, prefix="/api/v1")
app.include_router(patron_segmentation.router, prefix="/api/v1")
app.include_router(patron_communication.router, prefix="/api/v1")
app.include_router(social_sharing.router, prefix="/api")

# Learning modules
app.include_router(learning_lessons.router, prefix="/api/v1")
app.include_router(learning_quizzes.router, prefix="/api/v1")
app.include_router(learning_certificates.router, prefix="/api/v1")
app.include_router(learning_gamification.router, prefix="/api/v1")
app.include_router(rubrics.router, prefix="/api/v1")

# Admin user management
app.include_router(users.router, prefix="/api/v1")
app.include_router(roles.router, prefix="/api/v1")
app.include_router(permissions.router, prefix="/api/v1")

# Privacy and compliance (COPPA, GDPR, CIPA)
app.include_router(privacy.router, prefix="/api/v1")
app.include_router(cipa_compliance.router, prefix="/api/v1")
app.include_router(marketing.router, prefix="/api/v1")

# Audit logs (staff access only)
app.include_router(audit_logs.router, prefix="/api/v1")

# Audit reversal (admin access only)
app.include_router(audit_reversal.router, prefix="/api/v1")

# Content flagging (AI moderation - staff access)
app.include_router(content_flags.router, prefix="/api/v1")

# Law enforcement request handling (Director/Legal only)
app.include_router(law_enforcement.router, prefix="/api/v1")

# Active threat response (emergency procedures)
app.include_router(threat_response.router, prefix="/api/v1")

# State-specific compliance configuration
app.include_router(state_compliance.router, prefix="/api/v1")

# Comprehensive compliance tracking (ADA, CIPA, COPPA, PCI, insurance, inspections, certifications)
app.include_router(compliance.router, prefix="/api/v1")

# Public records (FOIA) request handling (Staff/Admin)
app.include_router(public_records.router, prefix="/api/v1")

# Additional features
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(lcsh.router, prefix="/api/v1")
app.include_router(z3950_cataloging.router, prefix="/api/v1")
app.include_router(manga_cataloging.router, prefix="/api/v1")

# Publisher and Manga data management
app.include_router(publishers.router, prefix="/api/v1")

# BIBFRAME and Linked Data
app.include_router(linked_data.router, prefix="/api/v1")
app.include_router(sparql.router, prefix="/api/v1")

# SIP2 self-checkout terminal management
app.include_router(sip2.router, prefix="/api/v1")

# RFID reader and tag management
app.include_router(rfid.router, prefix="/api/v1")

# Streaming services (Hoopla, Kanopy)
app.include_router(streaming.router, prefix="/api/v1")

# Project Gutenberg free ebooks
app.include_router(gutenberg.router, prefix="/api/v1")

# Outreach program tracking (schools, organizations, bulk checkouts)
app.include_router(outreach.router, prefix="/api/v1")
app.include_router(staff_outreach.router, prefix="/api/v1")

# Partner collaboration (shared events, resource sharing, co-sponsored programs, impact reporting)
app.include_router(partner_collaboration.router, prefix="/api/v1")

# Homebound services (volunteer management, deliveries, applications, reports)
app.include_router(homebound_volunteers.router, prefix="/api/v1")
app.include_router(homebound_deliveries.router, prefix="/api/v1")
app.include_router(homebound_applications.router, prefix="/api/v1")
app.include_router(homebound_reports.router, prefix="/api/v1")
app.include_router(intelligent_scheduling.router, prefix="/api/v1")

# Link health monitoring
app.include_router(link_health.router, prefix="/api/v1")

# Unified search across physical and digital collections
app.include_router(unified_search.router, prefix="/api/v1")

# Social sharing meta tags (Open Graph, Twitter Cards)
app.include_router(meta_tags.router, prefix="/api/v1")

# Admin monitoring and alerting for privacy and moderation
app.include_router(monitoring.router, prefix="/api/v1")

# Review responses (author/staff replies to reviews)
app.include_router(review_responses.router, prefix="/api/v1")

# NOTE: Removed orphaned room_reports.py (0% frontend integration)

# Seed library / Cannabis strains (21+ age-verified collection)
app.include_router(cannabis_strains.router, prefix="/api/v1")

# Book challenges and intellectual freedom resources
app.include_router(book_challenges.router, prefix="/api/v1")
app.include_router(book_challenges.resources_router, prefix="/api/v1")

# Legal Resources
app.include_router(legal.router, prefix="/api/v1")

# Support Tickets and Escalations
app.include_router(support.router, prefix="/api/v1")

# End-of-Day Automation
app.include_router(end_of_day.router, prefix="/api/v1")

# End-of-Shift Checklist
app.include_router(end_of_shift.router, prefix="/api/v1")

# Multi-branch and consortium management
app.include_router(branches.router, prefix="/api/v1")
app.include_router(consortiums.router, prefix="/api/v1")

<<<<<<< HEAD
<<<<<<< HEAD
# Focus time management for deep work scheduling
app.include_router(focus_time.router, prefix="/api/v1")

# Patron boundary management for staff protection
app.include_router(patron_boundaries.router, prefix="/api/v1")
=======
# Perfectionism antidotes
app.include_router(perfectionism_antidotes.router, prefix="/api/v1")
>>>>>>> pr-545-rebase
=======
# Joy capture system
app.include_router(joy_capture.router, prefix="/api/v1")
>>>>>>> pr-546-rebase

# Task batching for staff efficiency
app.include_router(task_batching.router, prefix="/api/v1")

staff_outreach, staff_patrons_account, staff_picks, staff_reports, staff_rooms, state_compliance, storytime, strategic, streaming, support, system_status, tech_booking, staff_tech_booking, threat_response, training,

staff_outreach, staff_patrons_account, staff_picks, staff_reports, staff_rooms, state_compliance, storytime, strategic, streaming, support, task_batching, tech_booking, staff_tech_booking, threat_response, training,

@app.on_event("startup")
async def startup_event():
    """Log application startup, warm caches, and initialize background scheduler."""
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

    # Initialize background job scheduler
    init_scheduler()

    # Initialize SIP2 server for self-checkout kiosk integration
    if settings.sip2_enabled:
        await init_sip2_server()
        logger.info(
            "SIP2 server initialized",
            extra={
                "host": settings.sip2_host,
                "port": settings.sip2_port,
            },
        )

    # Start RFID WebSocket session cleanup task
    await rfid_ws_manager.start_cleanup_task()
    logger.info("RFID WebSocket cleanup task started")


@app.on_event("shutdown")
async def shutdown_event():
    """Log application shutdown, stop scheduler, and dispose database connections."""
    # Stop RFID WebSocket cleanup task
    await rfid_ws_manager.stop_cleanup_task()
    logger.info("RFID WebSocket cleanup task stopped")

    # Shutdown SIP2 server
    if settings.sip2_enabled:
        await shutdown_sip2_server()
        logger.info("SIP2 server shutdown complete")

    # Shutdown background job scheduler
    shutdown_scheduler()
    # Dispose database connection pool
    from .core.database import dispose_engine
    await dispose_engine()
    # Close LOC BIBFRAME HTTP client
    from .services.loc_bibframe_service import loc_bibframe_service
    await loc_bibframe_service.close()
    logger.info("LOC BIBFRAME client closed")
    logger.info("LSC Library API shutting down")


@app.get("/health")
async def health_check():
    """Basic health check endpoint (no logging)."""
    return {"status": "healthy", "service": "lsc-library"}


@app.get("/status")
async def status_redirect():
    """Redirect to the API status dashboard."""
    return RedirectResponse(url="/api/v1/api-status/dashboard")


@app.get("/api/v1/health")
async def api_health():
    """Detailed API health check endpoint."""
    return {
        "status": "ok",
        "version": settings.app_version,
        "environment": settings.environment,
    }


@app.get("/api/v1/health/db")
async def database_health():
    """Database health check endpoint with connection pool and query latency metrics.

    Returns connection pool status, query latency, and overall database health.
    Use this for monitoring dashboards and alerting.
    """
    import time
    from sqlalchemy import text
    from .core.database import async_engine, async_session_factory

    health_status = {
        "status": "healthy",
        "database": "unknown",
        "connection_pool": {},
        "query_latency_ms": None,
        "errors": [],
    }

    try:
        # Check connection pool status
        pool = async_engine.pool
        health_status["connection_pool"] = {
            "size": pool.size(),
            "checked_in": pool.checkedin(),
            "checked_out": pool.checkedout(),
            "overflow": pool.overflow(),
            "invalid": pool.invalidatedcount() if hasattr(pool, 'invalidatedcount') else 0,
        }

        # Test query latency with a simple query
        start_time = time.perf_counter()
        async with async_session_factory() as session:
            result = await session.execute(text("SELECT 1"))
            _ = result.scalar()
        end_time = time.perf_counter()

        latency_ms = (end_time - start_time) * 1000
        health_status["query_latency_ms"] = round(latency_ms, 2)
        health_status["database"] = "connected"

        # Warn if latency is high
        if latency_ms > 100:
            health_status["status"] = "degraded"
            health_status["errors"].append(f"High query latency: {latency_ms:.2f}ms")

        # Warn if pool is exhausted
        pool_info = health_status["connection_pool"]
        if pool_info["checked_out"] >= pool_info["size"] + pool_info["overflow"]:
            health_status["status"] = "degraded"
            health_status["errors"].append("Connection pool exhausted")

    except Exception as e:
        health_status["status"] = "unhealthy"
        health_status["database"] = "disconnected"
        health_status["errors"].append(str(e))
        logger.error(f"Database health check failed: {e}")

    # Return appropriate HTTP status code
    if health_status["status"] == "unhealthy":
        return JSONResponse(status_code=503, content=health_status)
    elif health_status["status"] == "degraded":
        return JSONResponse(status_code=200, content=health_status)

    return health_status
