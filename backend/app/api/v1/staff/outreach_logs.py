import csv
import io
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.logging import get_logger
from ....models.outreach import *
from ....models.user import User, UserRole
from ....schemas.outreach import *
from ...auth import get_current_user
from ...dependencies import require_staff

logger = get_logger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/notification-logs")
async def list_notification_logs(
    notification_type: Optional[str] = None,
    channel: Optional[str] = None,
    status: Optional[str] = None,
    partner_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    limit: int = Query(default=50, le=100),
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List notification logs with filtering options."""
    from ....models.outreach import OutreachNotificationLog
    from ....schemas.outreach import (
        OutreachNotificationLogResponse,
        OutreachNotificationLogListResponse
    )

    query = select(OutreachNotificationLog)

    if notification_type:
        query = query.where(OutreachNotificationLog.notification_type == notification_type)
    if channel:
        query = query.where(OutreachNotificationLog.channel == channel)
    if status:
        query = query.where(OutreachNotificationLog.status == status)
    if partner_id:
        query = query.where(OutreachNotificationLog.partner_id == partner_id)
    if start_date:
        query = query.where(OutreachNotificationLog.created_at >= start_date)
    if end_date:
        query = query.where(OutreachNotificationLog.created_at <= end_date)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Apply pagination and order
    query = query.order_by(OutreachNotificationLog.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    logs = result.scalars().all()

    return OutreachNotificationLogListResponse(
        logs=[OutreachNotificationLogResponse.model_validate(log) for log in logs],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/notification-logs/stats")
async def get_notification_stats(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get notification delivery statistics."""
    from ....models.outreach import OutreachNotificationLog

    base_query = select(OutreachNotificationLog)

    if start_date:
        base_query = base_query.where(OutreachNotificationLog.created_at >= start_date)
    if end_date:
        base_query = base_query.where(OutreachNotificationLog.created_at <= end_date)

    result = await db.execute(base_query)
    logs = result.scalars().all()

    # Aggregate stats
    by_type = {}
    by_channel = {}
    by_status = {}

    for log in logs:
        # By type
        if log.notification_type not in by_type:
            by_type[log.notification_type] = {"sent": 0, "delivered": 0, "failed": 0}
        if log.status == "delivered":
            by_type[log.notification_type]["delivered"] += 1
        elif log.status == "failed":
            by_type[log.notification_type]["failed"] += 1
        else:
            by_type[log.notification_type]["sent"] += 1

        # By channel
        if log.channel not in by_channel:
            by_channel[log.channel] = 0
        by_channel[log.channel] += 1

        # By status
        if log.status not in by_status:
            by_status[log.status] = 0
        by_status[log.status] += 1

    total = len(logs)
    delivered = by_status.get("delivered", 0)
    failed = by_status.get("failed", 0)

    return {
        "total_notifications": total,
        "delivery_rate": (delivered / total * 100) if total > 0 else 0,
        "failure_rate": (failed / total * 100) if total > 0 else 0,
        "by_type": by_type,
        "by_channel": by_channel,
        "by_status": by_status
    }


@router.get("/bulk-checkouts/bulk-extend")
async def get_bulk_checkouts_bulk_extend_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-checkouts/bulk-extend operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/deposits/bulk-forfeit")
async def get_deposits_bulk_forfeit_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /deposits/bulk-forfeit operation."""
    return {"status": "pending", "processed": 0, "total": 0}

