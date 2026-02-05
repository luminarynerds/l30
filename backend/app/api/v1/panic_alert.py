"""
Staff Panic Alert API routes for Little Schitt Creek Library.

Discreet panic alert system for staff safety. Provides endpoints for triggering,
acknowledging, and resolving panic alerts.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.panic_alert import (
    PanicAlertCreate,
    PanicAlertListResponse,
    PanicAlertNotificationPreferencesCreate,
    PanicAlertNotificationPreferencesResponse,
    PanicAlertResponse,
    PanicAlertUpdate,
)
from ...services.panic_alert_service import PanicAlertService

from .auth import get_current_user
from .dependencies import require_staff

router = APIRouter(prefix="/panic-alerts", tags=["panic-alerts"])


# ============================================================================
# Panic Alert Endpoints (Staff)
# ============================================================================


@router.post("", response_model=PanicAlertResponse, status_code=status.HTTP_201_CREATED)
async def trigger_panic_alert(
    alert_data: PanicAlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Trigger a panic alert. Staff-only endpoint.

    This silently triggers a panic alert that notifies managers/security
    without any visible indication on the staff member's screen.

    - **activation_source**: How the alert was triggered (keyboard, button, etc.)
    - **situation_notes**: Optional notes about the situation (encrypted in transit/storage)
    - **metadata**: Device info, location data, etc.

    Returns: Created panic alert with ID and timestamp
    """
    try:
        # Get branch_id from current user if available
        branch_id = getattr(current_user, "branch_id", None)

        alert = await PanicAlertService.trigger_alert(
            session=db,
            user_id=current_user.id,
            alert_data=alert_data,
            branch_id=branch_id,
        )
        return alert
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{alert_id}", response_model=PanicAlertResponse)
async def get_panic_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get details of a specific panic alert.

    Only staff members can view panic alerts.
    """
    alert = await PanicAlertService.get_alert(session=db, alert_id=alert_id)

    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    return alert


@router.get("", response_model=list[PanicAlertListResponse])
async def list_active_panic_alerts(
    branch_id: Optional[int] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get list of active panic alerts.

    Optional filters:
    - **branch_id**: Filter to specific branch

    Returns: List of active alerts
    """
    alerts = await PanicAlertService.get_active_alerts(
        session=db, branch_id=branch_id, limit=limit
    )
    return alerts


@router.get("/user/recent", response_model=list[PanicAlertListResponse])
async def get_user_recent_alerts(
    hours: int = Query(24, ge=1, le=168),
    limit: int = Query(50, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get recent panic alerts triggered by the current user.

    Returns: List of recent alerts for this user
    """
    alerts = await PanicAlertService.get_recent_alerts(
        session=db, user_id=current_user.id, hours=hours, limit=limit
    )
    return alerts


@router.patch("/{alert_id}/acknowledge", response_model=PanicAlertResponse)
async def acknowledge_panic_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Acknowledge a panic alert (staff responding to help).

    Only staff members can acknowledge alerts.
    """
    try:
        alert = await PanicAlertService.acknowledge_alert(
            session=db, alert_id=alert_id, acknowledged_by_user_id=current_user.id
        )
        return alert
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.patch("/{alert_id}/resolve", response_model=PanicAlertResponse)
async def resolve_panic_alert(
    alert_id: int,
    update_data: PanicAlertUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Resolve a panic alert (situation handled).

    Only staff members can resolve alerts.
    """
    try:
        alert = await PanicAlertService.resolve_alert(
            session=db,
            alert_id=alert_id,
            resolution_notes=update_data.resolution_notes,
        )
        return alert
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


# ============================================================================
# Notification Preference Endpoints
# ============================================================================


@router.get(
    "/preferences/me",
    response_model=Optional[PanicAlertNotificationPreferencesResponse],
)
async def get_my_notification_preferences(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get notification preferences for the current user.

    Returns user's panic alert notification preferences, or null if not set.
    """
    prefs = await PanicAlertService.get_notification_preferences(
        session=db, user_id=current_user.id
    )
    return prefs


@router.post(
    "/preferences/me",
    response_model=PanicAlertNotificationPreferencesResponse,
    status_code=status.HTTP_200_OK,
)
async def set_my_notification_preferences(
    preferences: PanicAlertNotificationPreferencesCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Set or update notification preferences for the current user.

    Configure how you want to be notified about panic alerts from colleagues:
    - **receive_panic_alerts**: Enable/disable notifications
    - **notify_via_email**: Receive email notifications
    - **notify_via_sms**: Receive SMS notifications
    - **notify_via_in_app**: Receive in-app notifications
    - **notify_for_all_branches**: Notify for all branches or specific ones
    - **branch_ids**: List of branch IDs if not all branches
    - **sound_enabled**: Play sound on notification
    - **vibration_enabled**: Vibrate on notification (mobile)

    Returns: Updated preferences
    """
    prefs = await PanicAlertService.set_notification_preferences(
        session=db, user_id=current_user.id, preferences=preferences
    )
    return PanicAlertNotificationPreferencesResponse.model_validate(prefs)
