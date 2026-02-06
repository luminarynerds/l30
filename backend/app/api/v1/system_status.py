"""
System Status Monitoring API

API for reporting system issues, health metrics, and transparent status communication.
"""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .dependencies import require_staff, require_admin, get_current_user
from ...models.system_status import IssueComponent, SystemHealthMetrics, SystemStatus, SystemStatusLog
from ...models.user import User

router = APIRouter()


@router.get("/system-status")
async def get_current_status(
    db: AsyncSession = Depends(get_db),
):
    """Get current system status and active issues (public endpoint)"""
    # Get active issues
    result = await db.execute(
        select(SystemStatusLog).where(
            and_(
                SystemStatusLog.resolved_at.is_(None),
                SystemStatusLog.is_public == True,
            )
        ).order_by(SystemStatusLog.started_at.desc())
    )
    active_issues = result.scalars().all()

    # Determine overall status
    if not active_issues:
        overall_status = SystemStatus.OPERATIONAL
    else:
        # Use highest severity
        statuses = [issue.status for issue in active_issues]
        if SystemStatus.MAJOR_OUTAGE in statuses:
            overall_status = SystemStatus.MAJOR_OUTAGE
        elif SystemStatus.PARTIAL_OUTAGE in statuses:
            overall_status = SystemStatus.PARTIAL_OUTAGE
        elif SystemStatus.DEGRADED in statuses or SystemStatus.SLOW in statuses:
            overall_status = SystemStatus.DEGRADED
        elif SystemStatus.MAINTENANCE in statuses:
            overall_status = SystemStatus.MAINTENANCE
        else:
            overall_status = SystemStatus.OPERATIONAL

    return {
        "status": overall_status,
        "active_issues": [
            {
                "id": issue.id,
                "component": issue.component,
                "title": issue.title,
                "description": issue.description,
                "status": issue.status,
                "started_at": issue.started_at.isoformat() if issue.started_at else None,
                "estimated_fix_time": issue.estimated_fix_time.isoformat() if issue.estimated_fix_time else None,
            }
            for issue in active_issues
        ],
    }


@router.post("/system-status/issues")
async def report_issue(
    status: SystemStatus,
    title: str,
    description: str,
    component: Optional[IssueComponent] = None,
    estimated_fix_time: Optional[datetime] = None,
    is_scheduled: bool = False,
    is_public: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Report a new system issue (staff only)"""
    issue = SystemStatusLog(
        organization_id=current_user.organization_id,
        status=status,
        component=component,
        title=title,
        description=description,
        estimated_fix_time=estimated_fix_time,
        is_scheduled=is_scheduled,
        is_public=is_public,
        reported_by_id=current_user.id,
    )

    db.add(issue)
    await db.commit()
    await db.refresh(issue)

    return {
        "message": "Issue reported",
        "issue": {
            "id": issue.id,
            "status": issue.status,
            "component": issue.component,
            "title": issue.title,
            "started_at": issue.started_at.isoformat() if issue.started_at else None,
        },
    }


@router.post("/system-status/issues/{issue_id}/resolve")
async def resolve_issue(
    issue_id: int,
    resolution_notes: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Mark an issue as resolved (staff only)"""
    result = await db.execute(
        select(SystemStatusLog).where(SystemStatusLog.id == issue_id)
    )
    issue = result.scalar_one_or_none()

    if not issue:
        return {"error": "Issue not found"}, 404

    issue.resolved_at = datetime.utcnow()
    issue.resolution_notes = resolution_notes
    issue.resolved_by_id = current_user.id

    await db.commit()

    return {
        "message": "Issue resolved",
        "issue_id": issue_id,
    }


@router.get("/system-status/health-metrics")
async def get_health_metrics(
    limit: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get recent health metrics (staff only)"""
    result = await db.execute(
        select(SystemHealthMetrics)
        .where(SystemHealthMetrics.organization_id == current_user.organization_id)
        .order_by(SystemHealthMetrics.recorded_at.desc())
        .limit(limit)
    )
    metrics = result.scalars().all()

    return {
        "metrics": [
            {
                "recorded_at": m.recorded_at.isoformat() if m.recorded_at else None,
                "response_time_p95_ms": m.response_time_p95_ms,
                "response_time_p99_ms": m.response_time_p99_ms,
                "cpu_usage_percent": m.cpu_usage_percent,
                "memory_usage_percent": m.memory_usage_percent,
                "error_rate_percent": m.error_rate_percent,
                "is_degraded": m.is_degraded,
            }
            for m in metrics
        ]
    }


@router.get("/system-status/status-page")
async def get_status_page(
    db: AsyncSession = Depends(get_db),
):
    """Simple public status page with emoji indicators"""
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
        emoji = "✅"
        message = "All Systems Operational"
    else:
        statuses = [issue.status for issue in active_issues]
        if SystemStatus.MAJOR_OUTAGE in statuses:
            emoji = "🔴"
            message = "Major Outage"
        elif SystemStatus.PARTIAL_OUTAGE in statuses:
            emoji = "🟠"
            message = "Partial Outage"
        elif SystemStatus.MAINTENANCE in statuses:
            emoji = "🔧"
            message = "Scheduled Maintenance"
        else:
            emoji = "🟡"
            message = "Degraded Performance"

    return {
        "emoji": emoji,
        "message": message,
        "issue_count": len(active_issues),
    }
