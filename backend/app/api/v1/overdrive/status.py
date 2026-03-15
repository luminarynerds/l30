import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import get_settings
from ....core.database import get_db
from ....models.overdrive import *
from ....models.user import User
from ....schemas.overdrive import *
from ....services.overdrive_service import *
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# =============================================================================

@router.get("/status", response_model=OverDriveIntegrationStatus)
async def get_integration_status(
    _: None = Depends(require_overdrive_enabled)
):
    """
    Get OverDrive integration status.

    Returns whether the integration is enabled, configured, and healthy.
    """
    service = get_overdrive_service()

    result = OverDriveIntegrationStatus(
        enabled=settings.overdrive_enabled,
        configured=service.is_configured,
    )

    if service.is_configured:
        try:
            library_info = await service.get_library_info()
            result.library_name = library_info.get("name")
            result.library_id = settings.overdrive_library_id
            result.supported_formats = [
                f.get("name") for f in library_info.get("formats", [])
            ]
            result.last_health_check = utc_now()
            result.health_status = "healthy"
        except OverDriveError as e:
            logger.warning(f"OverDrive health check failed: {e}")
            result.health_status = "unhealthy"

    return result


