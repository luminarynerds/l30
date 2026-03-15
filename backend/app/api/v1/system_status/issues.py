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

@router.get("/system-status/recent-recoveries", tags=["system-status"])
async def get_recent_recoveries(
    hours: int = Query(24, ge=1, le=168),
    db: AsyncSession = Depends(get_db),
):
    """
    Get recently resolved issues - the 'we're back' list.

    Shows patrons and staff what was fixed recently so they know
    things are working again.
    """
    from datetime import timedelta
    cutoff = utc_now() - timedelta(hours=hours)
    # Convert to naive datetime for database comparison with TIMESTAMP WITHOUT TIME ZONE
    if cutoff.tzinfo is not None:
        cutoff = cutoff.replace(tzinfo=None)

    result = await db.execute(
        select(SystemStatusLog).where(
            and_(
                SystemStatusLog.resolved_at.isnot(None),
                SystemStatusLog.resolved_at >= cutoff,
                SystemStatusLog.is_public == True,
            )
        ).order_by(desc(SystemStatusLog.resolved_at))
    )
    resolved_issues = result.scalars().all()

    return {
        "recoveries": [
            {
                "id": issue.id,
                "title": issue.title,
                "component": issue.component,
                "resolved_at": issue.resolved_at.isoformat() if issue.resolved_at else None,
                "resolution_notes": issue.resolution_notes,
                "duration_minutes": (
                    int((issue.resolved_at - issue.started_at).total_seconds() / 60)
                    if issue.resolved_at and issue.started_at else None
                ),
            }
            for issue in resolved_issues
        ],
        "message": (
            "All clear! No recent issues." if not resolved_issues
            else f"{len(resolved_issues)} issue(s) resolved in the last {hours} hours."
        ),
    }


# ---------------------------------------------------------------------------
# Staff endpoints - issue management
# ---------------------------------------------------------------------------

@router.post("/system-status/issues", tags=["system-status"])
async def report_issue(
    request: ReportIssueRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Report a new system issue (staff only).

    Automatically generates a patron-friendly message if none is provided.
    Staff are notified immediately so they're prepared before patrons ask.
    """
    # Generate patron-friendly message if not provided
    patron_message = request.patron_message
    if not patron_message:
        patron_message = _generate_patron_message(request.status, request.component, request.title)

    issue = SystemStatusLog(
        organization_id=getattr(current_user, 'organization_id', 1),
        status=request.status,
        component=request.component,
        title=request.title,
        description=request.description,
        patron_message=patron_message,
        technical_details=request.technical_details,
        estimated_fix_time=request.estimated_fix_time,
        is_scheduled=request.is_scheduled,
        is_public=request.is_public,
        available_features=request.available_features,
        degraded_features=request.degraded_features,
        offline_alternatives=request.offline_alternatives,
        reported_by_id=current_user.id,
        notified_staff=True,
        staff_notified_at=utc_now(),
    )

    db.add(issue)
    await db.commit()
    await db.refresh(issue)

    # Create staff notification
    notification = StaffStatusNotification(
        organization_id=getattr(current_user, 'organization_id', 1),
        issue_id=issue.id,
        notification_type=_get_notification_type(request.status),
        title=f"System Alert: {request.title}",
        message=request.description,
        patron_talking_points=_generate_talking_points(request.status, request.component, request.title),
        workaround_instructions=_generate_workaround(request.status, request.component),
        channels=["dashboard"],
        sent_at=utc_now(),
    )
    db.add(notification)
    await db.commit()

    return {
        "message": "Issue reported and staff notified",
        "issue": {
            "id": issue.id,
            "status": issue.status,
            "component": issue.component,
            "title": issue.title,
            "started_at": issue.started_at.isoformat() if issue.started_at else None,
            "estimated_fix_time": issue.estimated_fix_time.isoformat() if issue.estimated_fix_time else None,
        },
    }


@router.put("/system-status/issues/{issue_id}", tags=["system-status"])
async def update_issue(
    issue_id: int,
    request: UpdateIssueRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update an existing issue with new information (staff only)."""
    issue = await get_or_404(db, SystemStatusLog, issue_id, "Issue not found")

    if request.status is not None:
        issue.status = request.status
    if request.description is not None:
        issue.description = request.description
    if request.estimated_fix_time is not None:
        issue.estimated_fix_time = request.estimated_fix_time
    if request.patron_message is not None:
        issue.patron_message = request.patron_message
    if request.technical_details is not None:
        issue.technical_details = request.technical_details
    if request.available_features is not None:
        issue.available_features = request.available_features
    if request.degraded_features is not None:
        issue.degraded_features = request.degraded_features

    await db.commit()

    # Notify staff of update
    notification = StaffStatusNotification(
        organization_id=getattr(current_user, 'organization_id', 1),
        issue_id=issue.id,
        notification_type=StaffNotificationType.ISSUE_UPDATED,
        title=f"Updated: {issue.title}",
        message=f"Issue updated by {current_user.first_name}. {request.description or ''}",
        channels=["dashboard"],
        sent_at=utc_now(),
    )
    db.add(notification)
    await db.commit()

    return {"message": "Issue updated", "issue_id": issue_id}


@router.post("/system-status/issues/{issue_id}/resolve", tags=["system-status"])
async def resolve_issue(
    issue_id: int,
    request: ResolveIssueRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Mark an issue as resolved and optionally send 'we're back' alert (staff only).

    When send_recovery_alert is True, staff and patrons are notified
    that the issue is resolved and things are back to normal.
    """
    issue = await get_or_404(db, SystemStatusLog, issue_id, "Issue not found")

    issue.resolved_at = utc_now()
    issue.resolution_notes = request.resolution_notes
    issue.resolved_by_id = current_user.id

    if request.send_recovery_alert:
        issue.recovery_alert_sent = True
        issue.recovery_alert_sent_at = utc_now()

        # Create "we're back" notification
        duration = ""
        if issue.started_at:
            minutes = int((utc_now() - issue.started_at).total_seconds() / 60)
            if minutes < 60:
                duration = f" (resolved in {minutes} minutes)"
            else:
                hours = minutes // 60
                duration = f" (resolved in {hours} hour{'s' if hours != 1 else ''})"

        notification = StaffStatusNotification(
            organization_id=getattr(current_user, 'organization_id', 1),
            issue_id=issue.id,
            notification_type=StaffNotificationType.RECOVERY_COMPLETE,
            title=f"Resolved: {issue.title}",
            message=f"The issue has been resolved{duration}. All systems are back to normal.",
            patron_talking_points="Good news - the system is back up and running normally. "
                                 "We apologize for any inconvenience.",
            channels=["dashboard"],
            sent_at=utc_now(),
        )
        db.add(notification)

    await db.commit()

    return {
        "message": "Issue resolved" + (" - recovery alert sent" if request.send_recovery_alert else ""),
        "issue_id": issue_id,
        "resolved_at": issue.resolved_at.isoformat(),
    }


# ---------------------------------------------------------------------------
# Staff notifications
# ---------------------------------------------------------------------------

