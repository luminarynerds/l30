"""
Staff Panic Alert and Emergency Response Management API.

Staff endpoints for:
- Triggering panic alerts
- Acknowledging and resolving alerts
- Managing responders
- Viewing security system status
- Accessing camera feeds
- Emergency notifications
"""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.panic_alert import PanicAlertStatus as AlertStatus, PanicAlertSource as AlertType
from ...models.user import User, UserRole
from ...schemas.panic_alert import (
    PanicAlertCreate, PanicAlertUpdate, PanicAlertResponse,
    PanicAlertDetailedResponse, PanicAlertListResponse,
    PanicAlertAcknowledge, PanicAlertResolve,
    AssignResponderRequest, UpdateResponderStatusRequest,
    EmergencyNotificationResponse,
    CameraFeedListResponse, CameraFeedResponse,
    UnifiedPanicResponseStatus,
)
from ...services.panic_alert_service import PanicAlertService
from ...services.security_integration_service import SecurityIntegrationService
from ...services.emergency_notification_service import EmergencyNotificationService
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff/panic-alerts", tags=["staff-panic-alerts"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required"
        )
    return current_user


async def require_admin_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires admin role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required"
        )
    return current_user


# =============================================================================
# PANIC ALERT MANAGEMENT
# =============================================================================

@router.post("", response_model=UnifiedPanicResponseStatus, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def trigger_panic_alert(
    request: Request,
    alert_data: PanicAlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_role),
) -> UnifiedPanicResponseStatus:
    """
    Trigger a new panic alert.

    Only admin users can trigger panic alerts.
    Automatically activates all integrated building security systems.
    """
    try:
        panic_service = PanicAlertService(db)
        security_service = SecurityIntegrationService(db)
        notify_service = EmergencyNotificationService(db)

        # Create panic alert
        panic_alert = await panic_service.trigger_panic_alert(
            alert_type=alert_data.alert_type,
            location=alert_data.location,
            triggered_by_id=current_user.id,
            description=alert_data.description,
            latitude=alert_data.latitude,
            longitude=alert_data.longitude,
            affected_areas=alert_data.affected_areas,
            is_drill=alert_data.is_drill,
        )

        # Execute unified panic response
        security_response = await security_service.execute_unified_panic_response(panic_alert)

        # Send critical notifications
        notifications = await notify_service.send_all_critical_notifications(panic_alert)

        await db.commit()

        # Count activated systems
        cameras = len(security_response.get("cameras", []))
        doors = len(security_response.get("doors", []))
        alarm = any(log.status == "success" for log in security_response.get("alarm", []))
        lights = len(security_response.get("lighting", []))
        hvac = any(log.status == "success" for log in security_response.get("hvac", []))
        visitors = any(log.status == "success" for log in security_response.get("visitor_management", []))

        notifications_sent = [
            k for k, v in notifications.items() if v and v.status.value == "sent"
        ]

        logger.warning(f"Panic alert {panic_alert.alert_number} triggered by {current_user.name}")

        return UnifiedPanicResponseStatus(
            alert_id=panic_alert.id,
            alert_number=panic_alert.alert_number,
            status=panic_alert.status,
            cameras_activated=cameras,
            doors_controlled=doors,
            alarm_armed=alarm,
            lights_activated=lights,
            pa_broadcast=False,  # Would be set from broadcast response
            hvac_activated=hvac,
            visitors_locked=visitors,
            notifications_sent=notifications_sent,
            timestamp=datetime.now(timezone.utc),
        )

    except Exception:
        logger.exception("Failed to trigger panic alert")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to trigger panic alert"
        )


@router.get("", response_model=PanicAlertListResponse)
@limiter.limit("60/minute")
async def list_panic_alerts(
    request: Request,
    status_filter: AlertStatus | None = Query(None, alias="status"),
    alert_type: AlertType | None = Query(None),
    days: int = Query(7, ge=1, le=90),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> PanicAlertListResponse:
    """List panic alerts (with optional filters)."""
    panic_service = PanicAlertService(db)

    alerts = await panic_service.get_recent_alerts(days=days, limit=per_page * page)

    # Apply filters
    if status_filter:
        alerts = [a for a in alerts if a.status == status_filter]
    if alert_type:
        alerts = [a for a in alerts if a.alert_type == alert_type]

    # Paginate
    start = (page - 1) * per_page
    end = start + per_page
    paginated = alerts[start:end]

    return PanicAlertListResponse(
        items=[PanicAlertResponse.model_validate(a) for a in paginated],
        total=len(alerts),
        page=page,
        per_page=per_page,
    )


@router.get("/active", response_model=PanicAlertListResponse)
@limiter.limit("60/minute")
async def list_active_alerts(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> PanicAlertListResponse:
    """Get all active (non-resolved) panic alerts."""
    panic_service = PanicAlertService(db)
    alerts = await panic_service.get_active_alerts()

    return PanicAlertListResponse(
        items=[PanicAlertResponse.model_validate(a) for a in alerts],
        total=len(alerts),
        page=1,
        per_page=len(alerts),
    )


@router.get("/{alert_id}", response_model=PanicAlertDetailedResponse)
@limiter.limit("120/minute")
async def get_panic_alert(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> PanicAlertDetailedResponse:
    """Get detailed panic alert information."""
    panic_service = PanicAlertService(db)

    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    responders = await panic_service.get_alert_responders(alert_id)

    return PanicAlertDetailedResponse(
        **PanicAlertResponse.model_validate(alert).model_dump(),
        responders=[response for response in responders],
    )


@router.patch("/{alert_id}", response_model=PanicAlertResponse)
@limiter.limit("30/minute")
async def update_panic_alert(
    alert_id: int,
    update_data: PanicAlertUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> PanicAlertResponse:
    """Update panic alert information."""
    panic_service = PanicAlertService(db)

    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    # Update fields
    if update_data.description is not None:
        alert.description = update_data.description
    if update_data.affected_areas is not None:
        alert.affected_areas = update_data.affected_areas
    if update_data.location is not None:
        alert.location = update_data.location

    alert.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return PanicAlertResponse.model_validate(alert)


# =============================================================================
# ALERT ACKNOWLEDGEMENT AND RESOLUTION
# =============================================================================

@router.post("/{alert_id}/acknowledge", response_model=PanicAlertResponse)
@limiter.limit("30/minute")
async def acknowledge_alert(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> PanicAlertResponse:
    """Acknowledge a panic alert."""
    panic_service = PanicAlertService(db)

    alert = await panic_service.acknowledge_alert(alert_id, current_user.id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.status = AlertStatus.ACKNOWLEDGED
    await db.commit()

    logger.info(f"Alert {alert.alert_number} acknowledged by {current_user.name}")
    return PanicAlertResponse.model_validate(alert)


@router.post("/{alert_id}/resolve", response_model=PanicAlertResponse)
@limiter.limit("30/minute")
async def resolve_alert(
    alert_id: int,
    resolve_data: PanicAlertResolve,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_role),
) -> PanicAlertResponse:
    """Resolve a panic alert."""
    panic_service = PanicAlertService(db)

    alert = await panic_service.resolve_alert(alert_id, current_user.id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.status = AlertStatus.RESOLVED
    await db.commit()

    logger.warning(f"Alert {alert.alert_number} resolved by {current_user.name}")
    return PanicAlertResponse.model_validate(alert)


# =============================================================================
# RESPONDER MANAGEMENT
# =============================================================================

@router.post("/{alert_id}/responders", response_model=dict)
@limiter.limit("30/minute")
async def assign_responder(
    alert_id: int,
    responder_data: AssignResponderRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_role),
) -> dict:
    """Assign a responder to an alert."""
    panic_service = PanicAlertService(db)

    # Check alert exists
    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    await panic_service.assign_responder(
        alert_id,
        responder_data.responder_id,
        responder_data.role,
    )

    await db.commit()

    logger.info(f"Responder {responder_data.responder_id} assigned to alert {alert_id}")
    return {"status": "success", "responder_id": responder_data.responder_id}


@router.get("/{alert_id}/responders", response_model=list)
@limiter.limit("60/minute")
async def get_alert_responders(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> list:
    """Get responders assigned to an alert."""
    panic_service = PanicAlertService(db)

    # Check alert exists
    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    responders = await panic_service.get_alert_responders(alert_id)
    return responders


@router.patch("/{alert_id}/responders/{responder_id}/status", response_model=dict)
@limiter.limit("30/minute")
async def update_responder_status(
    alert_id: int,
    responder_id: int,
    status_data: UpdateResponderStatusRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> dict:
    """Update responder status."""
    panic_service = PanicAlertService(db)

    responder = await panic_service.update_responder_status(
        responder_id,
        alert_id,
        status_data.status,
    )

    if not responder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Responder or alert not found"
        )

    await db.commit()

    logger.info(f"Responder {responder_id} status updated to {status_data.status}")
    return {"status": "success", "responder_status": responder.status}


# =============================================================================
# CAMERA FEEDS
# =============================================================================

@router.get("/{alert_id}/camera-feeds", response_model=CameraFeedListResponse)
@limiter.limit("60/minute")
async def get_camera_feeds(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> CameraFeedListResponse:
    """Get active camera feeds for an alert."""
    security_service = SecurityIntegrationService(db)
    panic_service = PanicAlertService(db)

    # Check alert exists
    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    feeds = await security_service.get_camera_feeds(alert_id)

    return CameraFeedListResponse(
        items=[CameraFeedResponse(**feed) for feed in feeds],
        total=len(feeds),
    )


# =============================================================================
# EMERGENCY NOTIFICATIONS
# =============================================================================

@router.get("/{alert_id}/notifications", response_model=list)
@limiter.limit("60/minute")
async def get_alert_notifications(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> list:
    """Get emergency notifications for an alert."""
    panic_service = PanicAlertService(db)

    # Check alert exists
    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    # Return notifications from the alert object
    notifications = [
        EmergencyNotificationResponse.model_validate(n)
        for n in alert.notifications
    ]

    return notifications


@router.post("/{alert_id}/send-911", response_model=dict)
@limiter.limit("5/minute")
async def send_911_notification(
    alert_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_role),
) -> dict:
    """Manually send or resend 911 notification."""
    panic_service = PanicAlertService(db)
    notify_service = EmergencyNotificationService(db)

    alert = await panic_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    notification = await notify_service.notify_police_911(alert)
    await db.commit()

    return {
        "status": "success",
        "notification_sent": notification is not None,
    }


# =============================================================================
# ALERT SUMMARY AND STATISTICS
# =============================================================================

@router.get("/stats/daily", response_model=dict)
@limiter.limit("60/minute")
async def get_daily_alert_stats(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> dict:
    """Get daily alert statistics."""
    from datetime import timedelta
    from sqlalchemy import func, select, and_

    from ...models.panic_alert import PanicAlert

    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)

    result = await db.execute(
        select(
            func.count(PanicAlert.id).label("total_alerts"),
            func.count(func.distinct(PanicAlert.alert_type)).label("alert_types"),
        ).where(
            and_(
                PanicAlert.triggered_at >= today_start,
                PanicAlert.triggered_at < today_end,
            )
        )
    )

    stats = result.first()

    return {
        "total_alerts": stats[0] if stats else 0,
        "alert_types": stats[1] if stats else 0,
        "period": "daily",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
