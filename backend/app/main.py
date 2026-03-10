from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .core.config import get_settings
from .core.rate_limit import limiter
from .core.logging import setup_logging, get_logger
from .core.monitoring import setup_sentry
from .middleware.logging_middleware import RequestLoggingMiddleware
from .api.v1 import auth, catalog, releases, events, circulation, learning, staff, reading_minutes, cohorts, board, acquisition, inventory, reports, training, ai_settings, strategic
from .api.v1 import reading, favorites, lifecycle, reading_programs
from .api.v1 import ai_tools, knowledge_base, announcements, community, organization_features, learning_paths
from .api.v1 import metislib_ebooks, site_search
from .api.v1 import rooms, system_status, panic_alert, library_agents
from .api.v1.indie import catalog as indie_catalog, lending as indie_lending, authors as indie_authors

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

# Request/response logging middleware (add before CORS for proper execution order)
app.add_middleware(RequestLoggingMiddleware)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(catalog.router, prefix="/api/v1")
app.include_router(events.router, prefix="/api/v1")
app.include_router(circulation.router, prefix="/api/v1")
app.include_router(learning.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(reading_minutes.router, prefix="/api/v1")
app.include_router(cohorts.router, prefix="/api/v1")
app.include_router(board.router, prefix="/api/v1")
app.include_router(acquisition.router, prefix="/api/v1")
app.include_router(inventory.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(training.router, prefix="/api/v1")
app.include_router(ai_settings.router, prefix="/api/v1")
app.include_router(strategic.router, prefix="/api/v1")
app.include_router(reading.router, prefix="/api/v1")
app.include_router(reading_programs.router, prefix="/api/v1")
app.include_router(releases.router, prefix="/api/v1")
app.include_router(favorites.router, prefix="/api/v1")
app.include_router(lifecycle.router, prefix="/api/v1")
app.include_router(ai_tools.router, prefix="/api/v1")
app.include_router(knowledge_base.router, prefix="/api/v1")
app.include_router(announcements.router, prefix="/api/v1")
app.include_router(community.router, prefix="/api/v1")
app.include_router(organization_features.router, prefix="/api/v1")
app.include_router(learning_paths.router, prefix="/api/v1")
app.include_router(metislib_ebooks.router, prefix="/api/v1")
app.include_router(site_search.router, prefix="/api/v1")
app.include_router(rooms.router, prefix="/api/v1")
app.include_router(indie_catalog.router, prefix="/api/v1")
app.include_router(indie_lending.router, prefix="/api/v1")
app.include_router(indie_authors.router, prefix="/api/v1")
app.include_router(system_status.router, prefix="/api/v1")
app.include_router(panic_alert.router, prefix="/api/v1")
app.include_router(library_agents.router, prefix="/api/v1")


@app.on_event("startup")
async def startup_event():
    """Log application startup."""
    logger.info("LSC Library API starting up", extra={
        "version": settings.app_version,
        "environment": settings.environment,
        "debug": settings.debug,
    })


@app.on_event("shutdown")
async def shutdown_event():
    """Log application shutdown."""
    logger.info("LSC Library API shutting down")


@app.get("/health")
async def health_check():
    """Basic health check endpoint (no logging)."""
    return {"status": "healthy", "service": "lsc-library"}


@app.get("/api/v1/health")
async def api_health():
    """Detailed API health check endpoint."""
    return {"status": "ok", "version": settings.app_version, "environment": settings.environment}
