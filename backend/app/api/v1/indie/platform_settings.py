"""
Indie platform settings API.
Public endpoint for frontend config, staff-only for management.
"""
import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....schemas.indie_platform_settings import (
    SettingsBulkUpdate,
    SettingsResponse,
)
from ....services.indie_platform_settings_service import (
    get_all_settings,
    get_public_settings,
    set_setting,
)
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/settings", tags=["indie-platform-settings"])


@router.get("/public", response_model=SettingsResponse)
async def get_public_platform_settings(db: AsyncSession = Depends(get_db)):
    """Public endpoint — returns settings safe for frontend consumption."""
    settings = await get_public_settings(db)
    return SettingsResponse(settings=settings)


@router.get("/all", response_model=SettingsResponse)
async def get_all_platform_settings(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only — returns all settings including internal ones."""
    settings = await get_all_settings(db)
    return SettingsResponse(settings=settings)


@router.put("")
async def update_platform_settings(
    body: SettingsBulkUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only — bulk update settings."""
    for item in body.settings:
        await set_setting(db, item.key, item.value, current_user.id)
    return {"status": "ok", "updated": len(body.settings)}
