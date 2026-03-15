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


@router.get("/staff/send")
@router.post("/staff/send")
async def staff_send_sms(
    request: SendAdHocSMSRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Send an ad-hoc SMS to a patron (staff only).

    The patron must have SMS enabled and a verified phone number.
    """
    # Get patron's SMS preferences
    result = await db.execute(
        select(NotificationPreferences).where(
            NotificationPreferences.user_id == request.patron_id
        )
    )
    prefs = result.scalar_one_or_none()

    if not prefs or not prefs.sms_phone_verified or not prefs.sms_phone_number:
        raise HTTPException(
            status_code=400,
            detail="Patron does not have a verified phone number"
        )

    # Check opt-out status
    if await sms_service.is_phone_opted_out(prefs.sms_phone_number, db):
        raise HTTPException(
            status_code=400,
            detail="Patron has opted out of SMS notifications"
        )

    try:
        sms = await sms_service.queue_sms(
            user_id=request.patron_id,
            phone_number=prefs.sms_phone_number,
            notification_type=SMSNotificationType.AD_HOC,
            message=request.message,
            context_data={"staff_id": staff_user.id, "staff_name": staff_user.full_name},
            initiated_by_user_id=staff_user.id,
            db=db,
            check_dnd=True,
        )

        # Send immediately
        success, error = await sms_service.send_queued_sms(sms.id, db)

        return {
            "ok": success,
            "message": "SMS sent" if success else f"Failed: {error}",
            "sms_id": sms.id,
            "status": sms.status.value,
        }

    except Exception:
        logger.exception("Staff SMS send error")
        raise InternalServerError(code=ErrorCode.EXTERNAL_SERVICE_ERROR)


@router.get("/staff/bulk")
@router.post("/staff/bulk")
async def staff_bulk_sms(
    request: BulkSMSRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Send SMS to multiple patrons (staff only).

    Only sends to patrons with verified phone numbers who haven't opted out.
    """
    sent = 0
    failed = 0
    skipped = 0
    errors = []

    for patron_id in request.patron_ids:
        result = await db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == patron_id
            )
        )
        prefs = result.scalar_one_or_none()

        if not prefs or not prefs.sms_phone_verified or not prefs.sms_phone_number:
            skipped += 1
            continue

        if await sms_service.is_phone_opted_out(prefs.sms_phone_number, db):
            skipped += 1
            continue

        try:
            sms = await sms_service.queue_sms(
                user_id=patron_id,
                phone_number=prefs.sms_phone_number,
                notification_type=SMSNotificationType.AD_HOC,
                message=request.message,
                context_data={"staff_id": staff_user.id, "bulk": True},
                initiated_by_user_id=staff_user.id,
                db=db,
                check_dnd=True,
            )

            success, error = await sms_service.send_queued_sms(sms.id, db)
            if success:
                sent += 1
            else:
                failed += 1
                errors.append({"patron_id": patron_id, "error": error})

        except Exception as e:
            failed += 1
            errors.append({"patron_id": patron_id, "error": str(e)})

    return {
        "ok": True,
        "sent": sent,
        "failed": failed,
        "skipped": skipped,
        "errors": errors[:10] if errors else [],  # Limit error details
    }


@router.get("/staff/queue")
async def get_sms_queue(
    status: Optional[str] = Query(None),
    notification_type: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get SMS queue status (staff only)."""
    query = select(SMSQueue)

    if status:
        try:
            status_enum = SMSDeliveryStatus(status)
            query = query.where(SMSQueue.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid status")

    if notification_type:
        try:
            type_enum = SMSNotificationType(notification_type)
            query = query.where(SMSQueue.notification_type == type_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid notification type")

    query = query.order_by(SMSQueue.created_at.desc()).offset(skip).limit(limit)

    result = await db.execute(query)
    messages = result.scalars().all()

    # Get total count
    count_query = select(func.count(SMSQueue.id))
    if status:
        count_query = count_query.where(SMSQueue.status == SMSDeliveryStatus(status))
    if notification_type:
        count_query = count_query.where(SMSQueue.notification_type == SMSNotificationType(notification_type))

    count_result = await db.execute(count_query)
    total = count_result.scalar()

    return {
        "items": [
            {
                "id": m.id,
                "user_id": m.user_id,
                "recipient_phone": m.recipient_phone[-4:],
                "notification_type": m.notification_type.value,
                "status": m.status.value,
                "message_preview": m.message_body[:50] + "..." if len(m.message_body) > 50 else m.message_body,
                "segments": m.message_segments,
                "scheduled_for": m.scheduled_for.isoformat() if m.scheduled_for else None,
                "sent_at": m.sent_at.isoformat() if m.sent_at else None,
                "retry_count": m.retry_count,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in messages
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/staff/stats")
async def get_sms_stats(
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None, ge=1, le=12),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get SMS statistics (staff only)."""
    if not year:
        year = datetime.now().year
    if not month:
        month = datetime.now().month

    # Aggregate stats
    query = select(SMSCostRecord).where(
        and_(
            SMSCostRecord.year == year,
            SMSCostRecord.month == month,
        )
    )

    result = await db.execute(query)
    records = result.scalars().all()

    total_sent = sum(r.messages_sent for r in records)
    total_delivered = sum(r.messages_delivered for r in records)
    total_failed = sum(r.messages_failed for r in records)
    total_segments = sum(r.total_segments for r in records)
    total_cost_cents = sum(r.total_cost_cents for r in records)

    # Group by notification type
    by_type = {}
    for r in records:
        type_name = r.notification_type.value
        if type_name not in by_type:
            by_type[type_name] = {
                "sent": 0,
                "delivered": 0,
                "failed": 0,
                "segments": 0,
                "cost_cents": 0,
            }
        by_type[type_name]["sent"] += r.messages_sent
        by_type[type_name]["delivered"] += r.messages_delivered
        by_type[type_name]["failed"] += r.messages_failed
        by_type[type_name]["segments"] += r.total_segments
        by_type[type_name]["cost_cents"] += r.total_cost_cents

    # Get unique patrons with SMS enabled
    patrons_query = select(func.count(NotificationPreferences.id)).where(
        and_(
            NotificationPreferences.sms_notifications_enabled == True,
            NotificationPreferences.sms_phone_verified == True,
        )
    )
    patrons_result = await db.execute(patrons_query)
    sms_enabled_count = patrons_result.scalar()

    # Get opt-out count
    opt_out_query = select(func.count(SMSOptOut.id)).where(SMSOptOut.is_active == True)
    opt_out_result = await db.execute(opt_out_query)
    opt_out_count = opt_out_result.scalar()

    return {
        "period": {"year": year, "month": month},
        "summary": {
            "total_sent": total_sent,
            "total_delivered": total_delivered,
            "total_failed": total_failed,
            "total_segments": total_segments,
            "total_cost_cents": total_cost_cents,
            "total_cost_dollars": round(total_cost_cents / 100, 2),
            "delivery_rate": round(total_delivered / total_sent * 100, 1) if total_sent > 0 else 0,
        },
        "by_notification_type": by_type,
        "subscribers": {
            "sms_enabled": sms_enabled_count,
            "opted_out": opt_out_count,
        },
    }


@router.get("/staff/patron/{patron_id}/history")
async def get_patron_sms_history(
    patron_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get SMS history for a specific patron (staff only)."""
    result = await db.execute(
        select(SMSQueue)
        .where(SMSQueue.user_id == patron_id)
        .order_by(SMSQueue.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    messages = result.scalars().all()

    # Get stats
    stats = await sms_service.get_user_sms_stats(patron_id, db)

    return {
        "patron_id": patron_id,
        "stats": stats,
        "messages": [
            {
                "id": m.id,
                "notification_type": m.notification_type.value,
                "status": m.status.value,
                "message_body": m.message_body,
                "segments": m.message_segments,
                "sent_at": m.sent_at.isoformat() if m.sent_at else None,
                "delivered_at": m.delivered_at.isoformat() if m.delivered_at else None,
                "failure_reason": m.failure_reason,
                "cost_cents": m.cost_cents,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in messages
        ],
    }


