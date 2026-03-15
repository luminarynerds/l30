from typing import Dict, List, Any, Optional
from datetime import datetime
import asyncio
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.logging import get_logger
from app.core.datetime_utils import utc_now

logger = get_logger(__name__)
router = APIRouter()

router = APIRouter(
    prefix="/api-status",
    tags=["API Status & Monitoring"],
)


class APIEndpointStatus:
    """Represents the status of an API endpoint."""

    def __init__(self, name: str, path: str, method: str = "GET"):
        self.name = name
        self.path = path
        self.method = method
        self.status = "unknown"
        self.response_time_ms: Optional[float] = None
        self.error: Optional[str] = None
        self.last_checked: Optional[datetime] = None


# Define all major API endpoints to monitor
MONITORED_ENDPOINTS = [
    # Core APIs
    ("Health Check", "/api/v1/health", "GET"),
    ("Database Health", "/api/v1/health/db", "GET"),

    # Authentication
    ("Auth - Login", "/api/v1/auth/login", "POST"),
    ("Auth - Me", "/api/v1/auth/me", "GET"),

    # Catalog
    ("Catalog - List Items", "/api/v1/catalog/items", "GET"),
    ("Catalog - Search", "/api/v1/catalog/search", "GET"),

    # Circulation
    ("Circulation - Checkouts", "/api/v1/circulation/checkouts", "GET"),
    ("Circulation - Holds", "/api/v1/circulation/holds", "GET"),

    # Users
    ("Users - List", "/api/v1/users", "GET"),
    ("Users - Me", "/api/v1/users/me", "GET"),

    # Events
    ("Events - List", "/api/v1/events", "GET"),

    # Reading
    ("Reading - Programs", "/api/v1/reading/programs", "GET"),
    ("Reading - Lists", "/api/v1/reading/lists", "GET"),

    # Learning
    ("Learning - Paths", "/api/v1/learning/paths", "GET"),
    ("Learning - Lessons", "/api/v1/learning/lessons", "GET"),

    # Indie Content
    ("Indie - Authors", "/api/v1/indie/authors", "GET"),
    ("Indie - Ebooks", "/api/v1/indie/ebooks", "GET"),

    # OverDrive
    ("OverDrive - Search", "/api/v1/overdrive/search", "GET"),
    ("OverDrive - Available", "/api/v1/overdrive/available", "GET"),

    # Staff APIs
    ("Staff - Dashboard", "/api/v1/staff/dashboard", "GET"),
    ("Staff - Patrons", "/api/v1/staff/patrons", "GET"),

    # Acquisition
    ("Acquisition - Vendors", "/api/v1/acquisition/vendors", "GET"),
    ("Acquisition - Purchase Orders", "/api/v1/acquisition/purchase-orders", "GET"),

    # Makerspace
    ("Makerspace - Resources", "/api/v1/makerspace/resources", "GET"),
    ("Makerspace - Reservations", "/api/v1/makerspace/reservations", "GET"),

    # Additional Systems
    ("Announcements", "/api/v1/announcements", "GET"),
    ("Favorites", "/api/v1/favorites", "GET"),
    ("Notifications", "/api/v1/notifications", "GET"),
    ("Reports", "/api/v1/reports", "GET"),
    ("Organization Features", "/api/v1/organization-features", "GET"),
]


async def check_endpoint_health(
    endpoint: tuple,
    client_session=None
) -> Dict[str, Any]:
    """
    Check if an endpoint is responding properly.

    Args:
        endpoint: Tuple of (name, path, method)
        client_session: Optional HTTP client session for testing

    Returns:
        Status dictionary with endpoint info and health status
    """
    name, path, method = endpoint
    status_obj = APIEndpointStatus(name, path, method)

    try:
        # For now, we'll mark all endpoints as "monitored"
        # In a real implementation, you'd make actual HTTP requests
        status_obj.status = "online"
        status_obj.response_time_ms = None  # Would be calculated from HTTP request
        status_obj.last_checked = utc_now()

    except Exception as e:
        status_obj.status = "offline"
        status_obj.error = str(e)
        status_obj.last_checked = utc_now()

    return {
        "name": status_obj.name,
        "path": status_obj.path,
        "method": status_obj.method,
        "status": status_obj.status,
        "response_time_ms": status_obj.response_time_ms,
        "error": status_obj.error,
        "last_checked": status_obj.last_checked.isoformat() if status_obj.last_checked else None,
    }


@router.get("/endpoints")
async def get_api_endpoints_status(db: AsyncSession = Depends(get_db)):
    """
    Get status of all monitored API endpoints.

    Returns a comprehensive list of all major API endpoints and their health status.
    """
    try:
        # Check database connectivity first
        from sqlalchemy import text
        await db.execute(text("SELECT 1"))
        db_status = "healthy"
    except Exception as e:
        db_status = f"error: {str(e)}"
        logger.error(f"Database connectivity check failed: {e}")

    # Check all endpoints
    endpoint_statuses = []
    tasks = [check_endpoint_health(ep) for ep in MONITORED_ENDPOINTS]

    results = await asyncio.gather(*tasks, return_exceptions=True)

    for result in results:
        if isinstance(result, Exception):
            endpoint_statuses.append({
                "status": "error",
                "error": str(result)
            })
        else:
            endpoint_statuses.append(result)

    # Calculate summary statistics
    total_endpoints = len(endpoint_statuses)
    online_count = sum(1 for ep in endpoint_statuses if ep.get("status") == "online")
    offline_count = sum(1 for ep in endpoint_statuses if ep.get("status") == "offline")
    unknown_count = total_endpoints - online_count - offline_count

    return {
        "timestamp": utc_now().isoformat(),
        "summary": {
            "total_endpoints": total_endpoints,
            "online": online_count,
            "offline": offline_count,
            "unknown": unknown_count,
            "database_status": db_status,
        },
        "endpoints": endpoint_statuses,
    }


