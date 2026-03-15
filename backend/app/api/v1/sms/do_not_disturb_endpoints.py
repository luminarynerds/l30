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


@router.put("/dnd")
async def update_dnd_hours(
    request: DNDHoursRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update Do Not Disturb hours for the current user."""
    result = await db.execute(
        select(DoNotDisturbHours).where(
            DoNotDisturbHours.user_id == current_user.id
        )
    )
    dnd = result.scalar_one_or_none()

    if not dnd:
        dnd = DoNotDisturbHours(user_id=current_user.id)
        db.add(dnd)

    dnd.start_time = time(request.start_hour, request.start_minute)
    dnd.end_time = time(request.end_hour, request.end_minute)
    dnd.timezone = request.timezone
    dnd.active_days = request.active_days
    dnd.is_enabled = request.is_enabled

    await db.commit()

    return {
        "ok": True,
        "message": "Do Not Disturb hours updated",
    }


@router.delete("/dnd")
async def disable_dnd_hours(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Disable Do Not Disturb hours for the current user."""
    result = await db.execute(
        select(DoNotDisturbHours).where(
            DoNotDisturbHours.user_id == current_user.id
        )
    )
    dnd = result.scalar_one_or_none()

    if dnd:
        dnd.is_enabled = False
        await db.commit()

    return {"ok": True, "message": "Do Not Disturb disabled"}


