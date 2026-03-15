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

@router.get("/system-status/health-summary", tags=["system-status"])
async def get_health_summary(
    db: AsyncSession = Depends(get_db),
):
    """
    Quick health summary for the status banner (public).

    Returns a simple, honest summary that can be displayed on every page.
    """
    # Get the latest metric
    result = await db.execute(
        select(SystemHealthMetrics)
        .order_by(SystemHealthMetrics.recorded_at.desc())
        .limit(1)
    )
    latest = result.scalar_one_or_none()

    # Get active issues count
    result = await db.execute(
        select(SystemStatusLog).where(
            and_(
                SystemStatusLog.resolved_at.is_(None),
                SystemStatusLog.is_public == True,
            )
        )
    )
    active_issues = result.scalars().all()

    is_slow = latest.is_slow if latest else False
    is_degraded = latest.is_degraded if latest else False
    has_outage = any(
        i.status in [SystemStatus.MAJOR_OUTAGE, SystemStatus.PARTIAL_OUTAGE]
        for i in active_issues
    )

    if has_outage:
        health = "outage"
        message = "Some services are currently unavailable. Staff can assist with alternatives."
    elif is_slow:
        health = "slow"
        message = f"Running slow today{': ' + latest.slow_reason if latest and latest.slow_reason else ''}. We're working on it."
    elif is_degraded:
        health = "degraded"
        message = "Performance is below normal. We're aware and investigating."
    else:
        health = "healthy"
        message = "All systems operational."

    return {
        "health": health,
        "message": message,
        "active_issue_count": len(active_issues),
        "response_time_ms": latest.response_time_p95_ms if latest else None,
        "last_checked": latest.recorded_at.isoformat() if latest and latest.recorded_at else None,
    }


# ---------------------------------------------------------------------------
# Paper backup procedures
# ---------------------------------------------------------------------------

