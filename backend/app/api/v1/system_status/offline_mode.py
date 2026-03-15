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

@router.post("/system-status/offline-mode/start", tags=["system-status"])
async def start_offline_mode(
    reason: str = "",
    issue_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Start an offline mode session (staff only).

    When connectivity is lost or the system is down, staff can activate
    offline mode. All work is tracked for sync when connectivity returns.
    """
    session = OfflineModeSession(
        organization_id=getattr(current_user, 'organization_id', 1),
        started_by_id=current_user.id,
        trigger_issue_id=issue_id,
        trigger_reason=reason or "Manual activation by staff",
    )
    db.add(session)

    # Create staff notification
    notification = StaffStatusNotification(
        organization_id=getattr(current_user, 'organization_id', 1),
        issue_id=issue_id,
        notification_type=StaffNotificationType.OFFLINE_MODE_ACTIVATED,
        title="Offline Mode Activated",
        message=f"Offline mode activated by {current_user.first_name}. "
                "Use paper backup procedures for transactions. "
                "All work will sync when connectivity returns.",
        patron_talking_points="Our computer system is temporarily offline, but we can still "
                             "help you! We have paper forms for checkouts, returns, and other services.",
        workaround_instructions="Use paper backup forms from the front desk. "
                               "Record all transactions for later entry.",
        channels=["dashboard"],
        sent_at=utc_now(),
    )
    db.add(notification)

    await db.commit()
    await db.refresh(session)

    return {
        "message": "Offline mode activated",
        "session_id": session.id,
        "started_at": session.started_at.isoformat() if session.started_at else None,
    }


@router.post("/system-status/offline-mode/{session_id}/end", tags=["system-status"])
async def end_offline_mode(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """End an offline mode session and begin sync (staff only)."""
    session = await get_or_404(db, OfflineModeSession, session_id, "Offline session not found")

    session.ended_at = utc_now()

    # Create notification
    notification = StaffStatusNotification(
        organization_id=getattr(current_user, 'organization_id', 1),
        notification_type=StaffNotificationType.OFFLINE_MODE_DEACTIVATED,
        title="Offline Mode Ended - Systems Back Online",
        message="Connectivity restored. Please enter any paper transactions into the system. "
                "Auto-saved data will sync automatically.",
        channels=["dashboard"],
        sent_at=utc_now(),
    )
    db.add(notification)

    await db.commit()

    return {
        "message": "Offline mode ended",
        "session_id": session_id,
        "duration_minutes": (
            int((session.ended_at - session.started_at).total_seconds() / 60)
            if session.started_at else None
        ),
    }


@router.get("/system-status/offline-mode/active", tags=["system-status"])
async def get_active_offline_session(
    db: AsyncSession = Depends(get_db),
):
    """Check if offline mode is currently active (public)."""
    result = await db.execute(
        select(OfflineModeSession).where(
            OfflineModeSession.ended_at.is_(None)
        ).order_by(desc(OfflineModeSession.started_at)).limit(1)
    )
    session = result.scalar_one_or_none()

    if not session:
        return {"offline_mode_active": False}

    return {
        "offline_mode_active": True,
        "session_id": session.id,
        "started_at": session.started_at.isoformat() if session.started_at else None,
        "reason": session.trigger_reason,
        "pending_transactions": session.pending_transactions,
    }


# ---------------------------------------------------------------------------
# Auto-save
# ---------------------------------------------------------------------------

