"""
Notification API endpoints for patron notification preferences and live notifications.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...services.notification_service import notification_service
from ...services.patron_notification_service import patron_notification_service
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


# ───────────────────────────────────────────────────────────
# Patron Live Notifications (in-app feed)
# ───────────────────────────────────────────────────────────


def _serialize_notification(notification) -> dict:
    """Serialize a PatronNotification for API response."""
    return {
        "id": notification.id,
        "category": notification.category.value if notification.category else None,
        "title": notification.title,
        "message": notification.message,
        "source_event_type": notification.source_event_type,
        "related_loan_id": notification.related_loan_id,
        "related_hold_id": notification.related_hold_id,
        "related_fine_id": notification.related_fine_id,
        "related_item_title": notification.related_item_title,
        "is_read": notification.is_read,
        "read_at": notification.read_at.isoformat() if notification.read_at else None,
        "action_url": notification.action_url,
        "action_label": notification.action_label,
        "created_at": notification.created_at.isoformat() if notification.created_at else None,
    }


@router.get("/live")
async def get_live_notifications(
    unread_only: bool = Query(False, description="Only return unread notifications"),
    category: Optional[str] = Query(None, description="Filter by category"),
    limit: int = Query(50, ge=1, le=100, description="Max items to return"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get patron's live notification feed.

    Returns in-app notifications generated from domain events such as
    hold available, due date reminders, overdue notices, and fines.
    """
    notifications, total = await patron_notification_service.get_notifications(
        patron_id=current_user.id,
        db=db,
        unread_only=unread_only,
        category=category,
        limit=limit,
        offset=offset,
    )

    return {
        "items": [_serialize_notification(n) for n in notifications],
        "total": total,
        "limit": limit,
        "offset": offset,
        "has_more": (offset + limit) < total,
    }


@router.get("/live/unread-count")
async def get_unread_notification_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the count of unread notifications for the UI badge."""
    count = await patron_notification_service.get_unread_count(
        patron_id=current_user.id, db=db
    )
    return {"unread_count": count}


@router.post("/live/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a single notification as read."""
    notification = await patron_notification_service.mark_as_read(
        notification_id=notification_id,
        patron_id=current_user.id,
        db=db,
    )
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )
    return _serialize_notification(notification)


@router.post("/live/read-all")
async def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark all unread notifications as read."""
    count = await patron_notification_service.mark_all_as_read(
        patron_id=current_user.id, db=db
    )
    return {"ok": True, "marked_read": count}


@router.delete("/live/{notification_id}")
async def dismiss_notification(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Dismiss a notification from the patron's feed."""
    notification = await patron_notification_service.dismiss_notification(
        notification_id=notification_id,
        patron_id=current_user.id,
        db=db,
    )
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )
    return {"ok": True, "message": "Notification dismissed"}


# ============================================================================
# Dynamic Configuration Endpoints
# ============================================================================

from pydantic import BaseModel

class NotificationTemplate(BaseModel):
    """Notification template for form population."""
    id: str
    name: str
    subject: str
    message: str
    notification_types: list[str]


@router.get("/templates", response_model=list[NotificationTemplate])
async def get_notification_templates(
    current_user: User = Depends(get_current_user),
):
    """Get all available notification templates for staff use.

    Returns a list of pre-configured notification templates that staff
    can use to send standardized messages to patrons.
    """
    templates = [
        NotificationTemplate(
            id="overdue_reminder",
            name="Overdue Reminder",
            subject="Your library items are overdue",
            message="Dear {patron_name}, your library items are overdue. Please return them to the library as soon as possible.",
            notification_types=["email", "sms"]
        ),
        NotificationTemplate(
            id="hold_ready",
            name="Hold Ready for Pickup",
            subject="Your hold is ready",
            message="Dear {patron_name}, your hold is ready for pickup at the circulation desk.",
            notification_types=["email", "sms"]
        ),
        NotificationTemplate(
            id="account_update",
            name="Account Update",
            subject="Your library account has been updated",
            message="Dear {patron_name}, your library account has been updated. Please log in to verify your information.",
            notification_types=["email"]
        ),
        NotificationTemplate(
            id="fine_notice",
            name="Fine Notice",
            subject="You have outstanding fines",
            message="Dear {patron_name}, you have outstanding fines on your library account. Please visit the library to pay them.",
            notification_types=["email", "sms"]
        ),
        NotificationTemplate(
            id="custom",
            name="Custom Message",
            subject="Message from the library",
            message="Enter your custom message here",
            notification_types=["email", "sms"]
        ),
    ]
    return templates
