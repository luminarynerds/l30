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


@router.get("/preferences")
async def get_sms_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's SMS notification preferences."""
    prefs = await sms_service.get_sms_preferences(current_user.id, db)

    if not prefs:
        # Create default preferences
        prefs = NotificationPreferences(user_id=current_user.id)
        db.add(prefs)
        await db.commit()
        await db.refresh(prefs)

    # Get DND config
    dnd = await sms_service.get_dnd_config(current_user.id, db)

    return {
        "sms_notifications_enabled": prefs.sms_notifications_enabled,
        "phone_number": prefs.sms_phone_number[-4:] if prefs.sms_phone_number else None,
        "phone_verified": prefs.sms_phone_verified,
        "phone_verified_at": prefs.sms_phone_verified_at,
        "preferences": {
            "checkout_receipt": prefs.sms_checkout_receipt,
            "due_date_reminder": prefs.sms_due_date_reminder,
            "overdue_notice": prefs.sms_overdue_notice,
            "hold_ready": prefs.sms_hold_ready,
            "hold_expiring": prefs.sms_hold_expiring,
            "hold_cancelled": prefs.sms_hold_cancelled,
            "fine_notice": prefs.sms_fine_notice,
            "event_reminder": prefs.sms_event_reminder,
        },
        "timing": {
            "due_date_reminder_days": prefs.sms_due_date_reminder_days,
            "event_reminder_hours": prefs.sms_event_reminder_hours,
        },
        "do_not_disturb": {
            "enabled": dnd.is_enabled if dnd else False,
            "start_time": f"{dnd.start_time.hour:02d}:{dnd.start_time.minute:02d}" if dnd else None,
            "end_time": f"{dnd.end_time.hour:02d}:{dnd.end_time.minute:02d}" if dnd else None,
            "timezone": dnd.timezone if dnd else None,
            "active_days": dnd.active_days if dnd else None,
        } if dnd else None,
    }


@router.put("/preferences")
async def update_sms_preferences(
    preferences: SMSPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update SMS notification preferences."""
    result = await db.execute(
        select(NotificationPreferences).where(
            NotificationPreferences.user_id == current_user.id
        )
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = NotificationPreferences(user_id=current_user.id)
        db.add(prefs)

    # Check if trying to enable SMS without verified phone
    if preferences.sms_notifications_enabled and not prefs.sms_phone_verified:
        raise HTTPException(
            status_code=400,
            detail="Phone must be verified before enabling SMS notifications"
        )

    # Update fields
    update_data = preferences.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(prefs, field, value)

    await db.commit()
    await db.refresh(prefs)

    return {
        "ok": True,
        "message": "SMS preferences updated",
    }


@router.get("/phone")
@router.delete("/phone")
async def remove_verified_phone(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove verified phone and disable SMS notifications."""
    result = await db.execute(
        select(NotificationPreferences).where(
            NotificationPreferences.user_id == current_user.id
        )
    )
    prefs = result.scalar_one_or_none()

    if prefs:
        prefs.sms_phone_number = None
        prefs.sms_phone_verified = False
        prefs.sms_phone_verified_at = None
        prefs.sms_notifications_enabled = False
        await db.commit()

    return {"ok": True, "message": "Phone number removed"}


