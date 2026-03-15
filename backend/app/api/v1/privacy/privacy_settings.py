"""Privacy settings management endpoints."""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....models.user import User
from ....models.privacy_ledger import (
    ConsentRecord,
    ConsentMethod,
    ConsentStatus,
    ConsentType,
)
from ..auth import get_current_user
from .common import create_audit_log

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter()

class PatronPrivacySettingsResponse(BaseModel):
    """Response with patron's privacy settings."""
    discreet_receipts: bool
    allow_staff_access_to_history: bool
    track_reading_history: bool
    notification_frequency: str


class PatronPrivacySettingsUpdate(BaseModel):
    """Request to update patron privacy settings."""
    discreet_receipts: Optional[bool] = None
    allow_staff_access_to_history: Optional[bool] = None
    track_reading_history: Optional[bool] = None
    notification_frequency: Optional[str] = None


@router.get("/settings")
async def get_privacy_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current patron privacy settings."""
    return PatronPrivacySettingsResponse(
        discreet_receipts=current_user.discreet_receipts,
        allow_staff_access_to_history=current_user.allow_staff_access_to_history,
        track_reading_history=current_user.track_reading_history,
        notification_frequency=current_user.notification_frequency,
    )


@router.put("/settings")
async def update_privacy_settings(
    settings_update: PatronPrivacySettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update patron privacy settings.

    Privacy-conscious defaults:
    - discreet_receipts: True (hides item titles from printed notices)
    - allow_staff_access_to_history: False (patrons must opt-in to staff viewing)
    - track_reading_history: False (reading activity not tracked by default)
    - notification_frequency: 'instant' (immediate notifications, can switch to daily/weekly)
    """
    if settings_update.discreet_receipts is not None:
        current_user.discreet_receipts = settings_update.discreet_receipts

    if settings_update.allow_staff_access_to_history is not None:
        current_user.allow_staff_access_to_history = settings_update.allow_staff_access_to_history

    if settings_update.track_reading_history is not None:
        current_user.track_reading_history = settings_update.track_reading_history

    if settings_update.notification_frequency is not None:
        if settings_update.notification_frequency not in ['instant', 'daily', 'weekly', 'never']:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="notification_frequency must be 'instant', 'daily', 'weekly', or 'never'"
            )
        current_user.notification_frequency = settings_update.notification_frequency

    # Log privacy setting changes in audit
    await db.execute(
        update(AuditLog.__table__).values(
            admin_id=current_user.id,
            target_user_id=current_user.id,
            action=AuditAction.PRIVACY_SETTING_CHANGED,
            details={
                "discreet_receipts": current_user.discreet_receipts,
                "allow_staff_access_to_history": current_user.allow_staff_access_to_history,
                "track_reading_history": current_user.track_reading_history,
                "notification_frequency": current_user.notification_frequency,
            },
        )
    )

    await db.commit()

    logger.info(
        f"Privacy settings updated for user {current_user.id}",
        extra={
            "user_id": current_user.id,
            "settings": {
                "discreet_receipts": current_user.discreet_receipts,
                "allow_staff_access_to_history": current_user.allow_staff_access_to_history,
            }
        }
    )

    return PatronPrivacySettingsResponse(
        discreet_receipts=current_user.discreet_receipts,
        allow_staff_access_to_history=current_user.allow_staff_access_to_history,
        track_reading_history=current_user.track_reading_history,
        notification_frequency=current_user.notification_frequency,
    )


