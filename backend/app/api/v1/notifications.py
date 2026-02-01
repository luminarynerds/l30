"""
Notification API endpoints for patron notification preferences
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...services.notification_service import notification_service
from .auth import get_current_user

router = APIRouter(prefix="/notifications", tags=["notifications"])
logger = logging.getLogger(__name__)


@router.get("/preferences")
async def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's notification preferences"""
    prefs = await notification_service.get_or_create_preferences(current_user.id, db)

    return {
        "user_id": prefs.user_id,
        # Email preferences
        "email_checkout_receipt": prefs.email_checkout_receipt,
        "email_due_date_reminder": prefs.email_due_date_reminder,
        "email_overdue_notice": prefs.email_overdue_notice,
        "email_hold_ready": prefs.email_hold_ready,
        "email_hold_expiring": prefs.email_hold_expiring,
        "email_hold_cancelled": prefs.email_hold_cancelled,
        "email_fine_notice": prefs.email_fine_notice,
        "due_date_reminder_days": prefs.due_date_reminder_days,
        "hold_expiring_reminder_days": prefs.hold_expiring_reminder_days,
        "overdue_notice_intervals": prefs.overdue_notice_intervals,
        # SMS preferences
        "sms_notifications_enabled": prefs.sms_notifications_enabled,
        "sms_phone_number": prefs.sms_phone_number[-4:] if prefs.sms_phone_number else None,
        "sms_phone_verified": prefs.sms_phone_verified,
        "sms_checkout_receipt": prefs.sms_checkout_receipt,
        "sms_due_date_reminder": prefs.sms_due_date_reminder,
        "sms_overdue_notice": prefs.sms_overdue_notice,
        "sms_hold_ready": prefs.sms_hold_ready,
        "sms_hold_expiring": prefs.sms_hold_expiring,
        "sms_hold_cancelled": prefs.sms_hold_cancelled,
        "sms_fine_notice": prefs.sms_fine_notice,
        "sms_event_reminder": prefs.sms_event_reminder,
        "sms_due_date_reminder_days": prefs.sms_due_date_reminder_days,
        "sms_event_reminder_hours": prefs.sms_event_reminder_hours,
    }


@router.put("/preferences")
async def update_notification_preferences(
    preferences: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user's notification preferences"""
    # Validate fields
    allowed_fields = {
        # Email preferences
        "email_checkout_receipt",
        "email_due_date_reminder",
        "email_overdue_notice",
        "email_hold_ready",
        "email_hold_expiring",
        "email_hold_cancelled",
        "email_fine_notice",
        "due_date_reminder_days",
        "hold_expiring_reminder_days",
        "overdue_notice_intervals",
        # SMS preferences (phone verification handled by /sms/verify endpoint)
        "sms_checkout_receipt",
        "sms_due_date_reminder",
        "sms_overdue_notice",
        "sms_hold_ready",
        "sms_hold_expiring",
        "sms_hold_cancelled",
        "sms_fine_notice",
        "sms_event_reminder",
        "sms_due_date_reminder_days",
        "sms_event_reminder_hours",
    }

    invalid_fields = set(preferences.keys()) - allowed_fields
    if invalid_fields:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid fields: {', '.join(invalid_fields)}",
        )

    # Validate types
    int_fields = [
        "due_date_reminder_days",
        "hold_expiring_reminder_days",
        "sms_due_date_reminder_days",
        "sms_event_reminder_hours",
    ]
    for field in int_fields:
        if field in preferences:
            if not isinstance(preferences[field], int) or preferences[field] < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"{field} must be a non-negative integer",
                )

    if "overdue_notice_intervals" in preferences:
        if not isinstance(preferences["overdue_notice_intervals"], list):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="overdue_notice_intervals must be a list of integers",
            )

    prefs = await notification_service.update_preferences(
        current_user.id, preferences, db
    )

    return {
        "ok": True,
        "message": "Notification preferences updated successfully",
        "preferences": {
            "user_id": prefs.user_id,
            # Email preferences
            "email_checkout_receipt": prefs.email_checkout_receipt,
            "email_due_date_reminder": prefs.email_due_date_reminder,
            "email_overdue_notice": prefs.email_overdue_notice,
            "email_hold_ready": prefs.email_hold_ready,
            "email_hold_expiring": prefs.email_hold_expiring,
            "email_hold_cancelled": prefs.email_hold_cancelled,
            "email_fine_notice": prefs.email_fine_notice,
            "due_date_reminder_days": prefs.due_date_reminder_days,
            "hold_expiring_reminder_days": prefs.hold_expiring_reminder_days,
            "overdue_notice_intervals": prefs.overdue_notice_intervals,
            # SMS preferences
            "sms_notifications_enabled": prefs.sms_notifications_enabled,
            "sms_phone_verified": prefs.sms_phone_verified,
            "sms_checkout_receipt": prefs.sms_checkout_receipt,
            "sms_due_date_reminder": prefs.sms_due_date_reminder,
            "sms_overdue_notice": prefs.sms_overdue_notice,
            "sms_hold_ready": prefs.sms_hold_ready,
            "sms_hold_expiring": prefs.sms_hold_expiring,
            "sms_hold_cancelled": prefs.sms_hold_cancelled,
            "sms_fine_notice": prefs.sms_fine_notice,
            "sms_event_reminder": prefs.sms_event_reminder,
            "sms_due_date_reminder_days": prefs.sms_due_date_reminder_days,
            "sms_event_reminder_hours": prefs.sms_event_reminder_hours,
        },
    }
