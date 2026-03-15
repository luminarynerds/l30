from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import require_staff, require_admin, get_current_user, get_optional_user
from ....models.system_status import *
from ....models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()

from .common import *

@router.get("/system-status/staff-notifications", tags=["system-status"])
async def get_staff_notifications(
    unacknowledged_only: bool = Query(False),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get system status notifications for staff.

    Staff are always notified before patrons ask, so they can
    proactively help and never feel blindsided by questions about outages.
    """
    query = select(StaffStatusNotification).order_by(
        desc(StaffStatusNotification.created_at)
    ).limit(limit)

    result = await db.execute(query)
    notifications = result.scalars().all()

    if unacknowledged_only:
        notifications = [
            n for n in notifications
            if not n.acknowledged_by or current_user.id not in n.acknowledged_by
        ]

    return {
        "notifications": [
            {
                "id": n.id,
                "type": n.notification_type,
                "title": n.title,
                "message": n.message,
                "patron_talking_points": n.patron_talking_points,
                "workaround_instructions": n.workaround_instructions,
                "created_at": n.created_at.isoformat() if n.created_at else None,
                "acknowledged": (
                    n.acknowledged_by and current_user.id in n.acknowledged_by
                ) if n.acknowledged_by else False,
            }
            for n in notifications
        ],
    }


@router.post("/system-status/staff-notifications/{notification_id}/acknowledge", tags=["system-status"])
async def acknowledge_notification(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Acknowledge a staff notification (staff only)."""
    notification = await get_or_404(db, StaffStatusNotification, notification_id, "Notification not found")

    acknowledged = notification.acknowledged_by or []
    if current_user.id not in acknowledged:
        acknowledged.append(current_user.id)
        notification.acknowledged_by = acknowledged
        await db.commit()

    return {"message": "Notification acknowledged", "notification_id": notification_id}


# ---------------------------------------------------------------------------
# Health metrics
# ---------------------------------------------------------------------------

@router.get("/system-status/health-metrics", tags=["system-status"])
async def get_health_metrics(
    limit: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get recent health metrics (staff only).

    Provides real-time system health data so staff can see exactly
    what's happening - no mystery, no guessing.
    """
    result = await db.execute(
        select(SystemHealthMetrics)
        .order_by(SystemHealthMetrics.recorded_at.desc())
        .limit(limit)
    )
    metrics = result.scalars().all()

    return {
        "metrics": [
            {
                "recorded_at": m.recorded_at.isoformat() if m.recorded_at else None,
                "response_time_p50_ms": m.response_time_p50_ms,
                "response_time_p95_ms": m.response_time_p95_ms,
                "response_time_p99_ms": m.response_time_p99_ms,
                "cpu_usage_percent": m.cpu_usage_percent,
                "memory_usage_percent": m.memory_usage_percent,
                "disk_usage_percent": m.disk_usage_percent,
                "db_connection_pool_used": m.db_connection_pool_used,
                "db_connection_pool_available": m.db_connection_pool_available,
                "db_query_latency_ms": m.db_query_latency_ms,
                "cache_hit_rate_percent": m.cache_hit_rate_percent,
                "cache_latency_ms": m.cache_latency_ms,
                "error_rate_percent": m.error_rate_percent,
                "is_degraded": m.is_degraded,
                "is_slow": m.is_slow,
                "slow_reason": m.slow_reason,
            }
            for m in metrics
        ],
    }


