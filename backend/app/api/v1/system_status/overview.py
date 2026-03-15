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

@router.get("/system-status", tags=["system-status"])
async def get_current_status(
    db: AsyncSession = Depends(get_db),
):
    """
    Get current system status and active issues (public endpoint).

    Returns honest, transparent status information. When things are slow,
    we say so. When things are down, we say what's affected and when
    we expect to fix it.
    """
    result = await db.execute(
        select(SystemStatusLog).where(
            and_(
                SystemStatusLog.resolved_at.is_(None),
                SystemStatusLog.is_public == True,
            )
        ).order_by(SystemStatusLog.started_at.desc())
    )
    active_issues = result.scalars().all()

    # Determine overall status from highest severity
    if not active_issues:
        overall_status = SystemStatus.OPERATIONAL
        overall_message = "All systems are running normally."
    else:
        statuses = [issue.status for issue in active_issues]
        if SystemStatus.MAJOR_OUTAGE in statuses:
            overall_status = SystemStatus.MAJOR_OUTAGE
            overall_message = "We're experiencing a major outage. Staff can help you with paper forms."
        elif SystemStatus.PARTIAL_OUTAGE in statuses:
            overall_status = SystemStatus.PARTIAL_OUTAGE
            overall_message = "Some services are temporarily unavailable. Most features still work."
        elif SystemStatus.SLOW in statuses:
            overall_status = SystemStatus.SLOW
            overall_message = "Things are running slow today. We're aware and working on it."
        elif SystemStatus.DEGRADED in statuses:
            overall_status = SystemStatus.DEGRADED
            overall_message = "Some features may be slower than usual. We're on it."
        elif SystemStatus.MAINTENANCE in statuses:
            overall_status = SystemStatus.MAINTENANCE
            overall_message = "Scheduled maintenance is in progress. We'll be back soon."
        else:
            overall_status = SystemStatus.OPERATIONAL
            overall_message = "All systems are running normally."

    return {
        "status": overall_status,
        "message": overall_message,
        "active_issues": [
            {
                "id": issue.id,
                "component": issue.component,
                "title": issue.title,
                "description": issue.description,
                "patron_message": issue.patron_message,
                "status": issue.status,
                "started_at": issue.started_at.isoformat() if issue.started_at else None,
                "estimated_fix_time": issue.estimated_fix_time.isoformat() if issue.estimated_fix_time else None,
                "available_features": issue.available_features,
                "degraded_features": issue.degraded_features,
                "offline_alternatives": issue.offline_alternatives,
            }
            for issue in active_issues
        ],
        "offline_mode_recommended": overall_status in [
            SystemStatus.MAJOR_OUTAGE,
            SystemStatus.PARTIAL_OUTAGE,
        ],
    }


@router.get("/system-status/status-page", tags=["system-status"])
async def get_status_page(
    db: AsyncSession = Depends(get_db),
):
    """
    Simple public status page with clear indicators.

    Designed to be embedded anywhere - honest at a glance.
    """
    result = await db.execute(
        select(SystemStatusLog).where(
            and_(
                SystemStatusLog.resolved_at.is_(None),
                SystemStatusLog.is_public == True,
            )
        )
    )
    active_issues = result.scalars().all()

    if not active_issues:
        indicator = "green"
        message = "All Systems Operational"
        detail = "Everything is working as expected."
    else:
        statuses = [issue.status for issue in active_issues]
        if SystemStatus.MAJOR_OUTAGE in statuses:
            indicator = "red"
            message = "Major Outage"
            detail = "We know about it and are working to fix it. Paper backup procedures are available."
        elif SystemStatus.PARTIAL_OUTAGE in statuses:
            indicator = "orange"
            message = "Partial Outage"
            detail = "Some services are affected. Most features continue to work."
        elif SystemStatus.SLOW in statuses:
            indicator = "yellow"
            message = "Running Slow Today"
            detail = "We're aware things are slower than usual. Thank you for your patience."
        elif SystemStatus.MAINTENANCE in statuses:
            indicator = "blue"
            message = "Scheduled Maintenance"
            detail = "Planned maintenance in progress. Service will resume shortly."
        else:
            indicator = "yellow"
            message = "Degraded Performance"
            detail = "Some features may be slower. We're working on it."

    return {
        "indicator": indicator,
        "message": message,
        "detail": detail,
        "issue_count": len(active_issues),
        "issues": [
            {
                "title": issue.title,
                "component": issue.component,
                "status": issue.status,
                "patron_message": issue.patron_message or issue.description,
                "estimated_fix_time": issue.estimated_fix_time.isoformat() if issue.estimated_fix_time else None,
            }
            for issue in active_issues
        ],
    }


