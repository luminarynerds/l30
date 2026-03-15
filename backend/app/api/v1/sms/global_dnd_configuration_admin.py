"""
SMS Notification API Endpoints

Provides endpoints for:
- Phone verification (opt-in workflow)
- SMS notification preferences
- Twilio webhooks (delivery status, incoming messages)
- Staff ad-hoc SMS sending
- SMS statistics and cost tracking
"""
import base64
import hashlib
import hmac
import logging
from datetime import datetime, time, timezone
from typing import Optional
from urllib.parse import parse_qsl

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Form, status
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.sms import (
    normalize_phone_number,
    validate_phone_number,
    SMSValidationError,
)
from ....models.notification import NotificationPreferences
from ....models.sms import (
    DoNotDisturbHours,
    SMSCostRecord,
    SMSDeliveryStatus,
    SMSNotificationType,
    SMSOptOut,
    SMSQueue,
    SMSTemplate,
)
from ....models.user import User, UserRole
from ....services.sms_service import sms_service
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter()


@router.get("/admin/dnd/global")
async def get_global_dnd(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get global Do Not Disturb configuration."""
    result = await db.execute(
        select(DoNotDisturbHours).where(DoNotDisturbHours.user_id.is_(None))
    )
    dnd = result.scalar_one_or_none()

    if not dnd:
        return {
            "is_configured": False,
            "config": None,
        }

    return {
        "is_configured": True,
        "config": {
            "start_time": f"{dnd.start_time.hour:02d}:{dnd.start_time.minute:02d}",
            "end_time": f"{dnd.end_time.hour:02d}:{dnd.end_time.minute:02d}",
            "timezone": dnd.timezone,
            "active_days": dnd.active_days,
            "is_enabled": dnd.is_enabled,
        },
    }


@router.put("/admin/dnd/global")
async def set_global_dnd(
    request: DNDHoursRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Set global Do Not Disturb configuration (admin only)."""
    if staff_user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(DoNotDisturbHours).where(DoNotDisturbHours.user_id.is_(None))
    )
    dnd = result.scalar_one_or_none()

    if not dnd:
        dnd = DoNotDisturbHours(user_id=None)
        db.add(dnd)

    dnd.start_time = time(request.start_hour, request.start_minute)
    dnd.end_time = time(request.end_hour, request.end_minute)
    dnd.timezone = request.timezone
    dnd.active_days = request.active_days
    dnd.is_enabled = request.is_enabled

    await db.commit()

    return {
        "ok": True,
        "message": "Global DND configuration updated",
    }


@router.get("/dnd")
async def get_dnd(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /dnd information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")

