"""
Health check endpoints for Little Schitt Creek Library
Provides comprehensive health and readiness checks for monitoring systems.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from typing import Dict, Any
import redis.asyncio as aioredis
from datetime import datetime, timezone
import logging

from app.core.database import get_db
from app.core.config import get_settings
from app.models.user import User
from .auth import get_current_user

settings = get_settings()

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health", tags=["health"], summary="Basic liveness check")
async def health_check() -> Dict[str, Any]:
    """
    Basic liveness check - returns 200 if the service is running.
    This endpoint should respond quickly and indicates the process is alive.

    Use for:
    - Docker/Kubernetes liveness probes
    - Load balancer health checks
    - Quick service availability verification
    """
    return {
        "status": "ok",
        "service": "lsc-library",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "1.0.0"
    }


@router.get("/health/live", tags=["health"], summary="Liveness probe")
async def liveness_check() -> Dict[str, Any]:
    """
    Kubernetes-style liveness probe.
    Returns 200 if the application process is alive and not deadlocked.

    Use for:
    - Kubernetes liveness probes
    - Determining if a container should be restarted
    """
    return {
        "status": "alive",
        "service": "lsc-library",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@router.get("/health/ready", tags=["health"], summary="Readiness check with dependencies")
async def readiness_check(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """
    Comprehensive readiness check that verifies all critical dependencies.
    Returns 200 only if the service can handle requests successfully.

    Checks:
    - Database connectivity and query execution
    - Redis cache connectivity
    - Overall service readiness

    Use for:
    - Kubernetes readiness probes
    - Load balancer health checks
    - Deployment verification
    - Smoke testing after deployments

    Raises:
        HTTPException: 503 Service Unavailable if any dependency is unhealthy
    """
    health_status = {
        "status": "ready",
        "service": "lsc-library",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": {}
    }

    overall_healthy = True

    # Check database connectivity
    try:
        result = await db.execute(text("SELECT 1"))
        result.scalar()
        health_status["checks"]["database"] = {
            "status": "healthy",
            "response_time_ms": None  # Could add timing if needed
        }
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status["checks"]["database"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        overall_healthy = False

    # Check Redis connectivity
    redis_client = None
    try:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=5,
            socket_timeout=5
        )
        await redis_client.ping()
        health_status["checks"]["redis"] = {
            "status": "healthy"
        }
    except Exception as e:
        logger.error(f"Redis health check failed: {e}")
        health_status["checks"]["redis"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        overall_healthy = False
    finally:
        if redis_client:
            await redis_client.close()

    # Return appropriate status code
    if not overall_healthy:
        health_status["status"] = "unhealthy"
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=health_status
        )

    return health_status


@router.get("/health/startup", tags=["health"], summary="Startup probe")
async def startup_check(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """
    Kubernetes-style startup probe.
    Used during container initialization to determine when the application is ready
    to start receiving traffic. More lenient than readiness probes.

    Checks:
    - Database is accessible
    - Application has completed initialization

    Use for:
    - Kubernetes startup probes
    - Initial deployment verification
    - Slow-starting applications

    Raises:
        HTTPException: 503 if startup checks fail
    """
    try:
        # Verify database is accessible
        result = await db.execute(text("SELECT 1"))
        result.scalar()

        return {
            "status": "started",
            "service": "lsc-library",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "database": "connected"
        }
    except Exception as e:
        logger.error(f"Startup check failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "status": "starting",
                "error": str(e),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        )


@router.get("/health/detailed", tags=["health"], summary="Detailed health information")
async def detailed_health_check(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """
    Detailed health check with comprehensive information about system status.
    Provides metrics and diagnostic information for monitoring dashboards.

    Returns detailed information about:
    - Database connection pool status
    - Redis connection status
    - Application version and environment
    - System resources (if available)

    Note: This endpoint may be slower than basic health checks.
    Use for monitoring dashboards, not for load balancer checks.
    """
    health_info = {
        "status": "healthy",
        "service": "lsc-library",
        "version": "1.0.0",
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "uptime": None,  # Could add application start time tracking
        "checks": {}
    }

    # Database detailed check
    try:
        # Check database version
        result = await db.execute(text("SELECT version()"))
        db_version = result.scalar()

        # Check database connectivity
        result = await db.execute(text("SELECT 1"))
        result.scalar()

        health_info["checks"]["database"] = {
            "status": "healthy",
            "type": "postgresql",
            "version": db_version.split(",")[0] if db_version else "unknown",
            "connected": True
        }
    except Exception as e:
        logger.error(f"Database detailed check failed: {e}")
        health_info["checks"]["database"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_info["status"] = "degraded"

    # Redis detailed check
    redis_client = None
    try:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=5,
            socket_timeout=5
        )

        # Get Redis info
        redis_info = await redis_client.info()

        health_info["checks"]["redis"] = {
            "status": "healthy",
            "version": redis_info.get("redis_version", "unknown"),
            "connected_clients": redis_info.get("connected_clients", 0),
            "used_memory_human": redis_info.get("used_memory_human", "unknown"),
            "uptime_days": redis_info.get("uptime_in_days", 0)
        }
    except Exception as e:
        logger.error(f"Redis detailed check failed: {e}")
        health_info["checks"]["redis"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_info["status"] = "degraded"
    finally:
        if redis_client:
            await redis_client.close()

    return health_info


@router.get("/health/cache", tags=["health"], summary="Cache warming status")
async def cache_health_check() -> Dict[str, Any]:
    """
    Cache warming status endpoint.

    Returns information about:
    - Whether caches have been warmed on startup
    - Status of individual caches (Redis, DB pool, catalog, recommendations)
    - Cache warming duration and timing

    Use for:
    - Monitoring cache warming effectiveness
    - Debugging cold-start performance issues
    - Verifying deployment cache warmup completed
    """
    from app.core.cache import get_cache_health

    try:
        cache_status = await get_cache_health()
        return {
            "status": "ok" if cache_status.get("redis_connected") else "degraded",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            **cache_status,
        }
    except Exception as e:
        logger.error(f"Cache health check failed: {e}")
        return {
            "status": "error",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "error": str(e),
        }


@router.post("/health/cache/warm", tags=["health"], summary="Trigger cache warming")
async def trigger_cache_warming() -> Dict[str, Any]:
    """
    Manually trigger cache warming.

    This endpoint allows operators to:
    - Force cache warming after deployment
    - Refresh stale caches
    - Warm caches after a cache flush

    Returns the cache warming status with timing information.

    Note: This operation may take several seconds depending on data volume.
    """
    from app.core.cache import warm_caches

    try:
        result = await warm_caches()
        return {
            "status": "completed",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            **result,
        }
    except Exception as e:
        logger.error(f"Manual cache warming failed: {e}")
        return {
            "status": "failed",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "error": str(e),
        }


@router.get("/health/cache/warm")
async def check_health_cache_warm(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /health/cache/warm."""
    return {"status": "ok"}

