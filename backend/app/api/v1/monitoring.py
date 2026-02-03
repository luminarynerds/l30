"""
Admin Monitoring and Alerting API Endpoints.

Provides endpoints for:
- Privacy change monitoring and alerts
- Moderation queue status and metrics
- System health checks
- Alert management and acknowledgment

Requires admin authentication for all endpoints.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.performance_monitoring import get_monitor
from ...models.monitoring import (
    AlertSeverity, AlertThreshold, ModerationAlert, PrivacyAlert,
    PrivacyChangeType, SystemHealth
)
from ...models.user import User, UserRole
from ...services.monitoring_service import (
    ModerationMonitoringService, PrivacyMonitoringService,
    SystemHealthService
)
from ...services.alert_notification_service import AlertNotificationService
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin/monitoring", tags=["admin-monitoring"])


# ============================================================================
# Pydantic Schemas
# ============================================================================

class AlertResponse(BaseModel):
    """Alert response model."""
    id: int
    severity: str
    description: str
    detected_at: datetime
    is_acknowledged: bool

    class Config:
        from_attributes = True


class PrivacyAlertResponse(AlertResponse):
    """Privacy alert details."""
    user_id: int
    alert_type: str
    change_count: int
    time_window_minutes: int
    resource_type: Optional[str] = None


class PrivacyAlertsResponse(BaseModel):
    """Response for privacy alerts endpoint."""
    total_alerts: int
    critical_alerts: int
    high_alerts: int
    medium_alerts: int
    low_alerts: int
    alerts: List[PrivacyAlertResponse]


class ModerationAlertResponse(AlertResponse):
    """Moderation alert details."""
    alert_type: str
    pending_count: int
    overdue_count: int
    oldest_item_age_hours: int
    average_turnaround_hours: float


class ModerationQueueItem(BaseModel):
    """Item in moderation queue."""
    type: str          # Type of item (event, book, etc.)
    count: int         # Number of items
    oldest_age_hours: int


class ModerationQueueStatus(BaseModel):
    """Moderation queue status details."""
    pending: int
    approved: int
    rejected: int
    total_processed: int
    average_turnaround_hours: float
    oldest_pending_hours: int
    alerts: List[ModerationAlertResponse] = []


class SystemHealthMetric(BaseModel):
    """Individual system health metric."""
    name: str
    value: float
    unit: str
    status: str  # healthy, degraded, unhealthy
    threshold: Optional[float] = None


class SystemHealthSnapshot(BaseModel):
    """System health metrics."""
    status: str  # healthy, degraded, unhealthy
    status_reason: str
    share_events_last_hour: int
    share_events_last_24h: int
    db_connection_active: int
    db_connection_idle: int
    db_slow_queries: int
    db_query_avg_time_ms: float
    error_count_last_hour: int
    error_count_last_24h: int
    error_rate_percent: float
    api_response_p50_ms: float
    api_response_p95_ms: float
    api_response_p99_ms: float
    cache_hit_rate_percent: float
    created_at: datetime

    class Config:
        from_attributes = True


class SystemHealthResponse(BaseModel):
    """System health response."""
    current: Optional[SystemHealthSnapshot] = None
    trend_24h: List[SystemHealthSnapshot] = []


class MemoryEndpointMetric(BaseModel):
    """Memory profiling metric for a single endpoint."""
    endpoint: str
    method: str
    count: int
    avg_delta_bytes: float
    avg_delta_mb: Optional[float]
    min_delta_bytes: float
    min_delta_mb: Optional[float]
    max_delta_bytes: int
    max_delta_mb: Optional[float]
    max_peak_bytes: int
    max_peak_mb: Optional[float]
    p95_delta_bytes: Optional[float] = None
    p95_delta_mb: Optional[float] = None
    p99_delta_bytes: Optional[float] = None
    p99_delta_mb: Optional[float] = None
    error_count: int


class MemoryProfileResponse(BaseModel):
    """Response for memory profiling endpoint."""
    total_tracked: int
    top_endpoints: List[MemoryEndpointMetric]
    focus_endpoints: List[MemoryEndpointMetric]


class AlertAcknowledgmentRequest(BaseModel):
    """Request to acknowledge an alert."""
    notes: Optional[str] = None


class AlertThresholdUpdate(BaseModel):
    """Update alert threshold."""
    warning_level: int = Field(..., ge=0)
    critical_level: int = Field(..., ge=0)
    enabled: bool = True


# ============================================================================
# Dependencies
# ============================================================================

async def _verify_admin_access(
    current_user: User = Depends(get_current_user),
) -> User:
    """Verify that the current user has admin access."""
    if current_user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN):
        logger.warning(
            "Unauthorized admin access attempt",
            extra={
                "user_id": current_user.id,
                "user_role": current_user.role,
                "endpoint": "monitoring",
            },
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user


# ============================================================================
# Privacy Alerts Endpoints
# ============================================================================

@router.get(
    "/privacy-alerts",
    response_model=PrivacyAlertsResponse,
    summary="Get privacy change alerts",
    description="Retrieve alerts for suspicious privacy change patterns"
)
async def get_privacy_alerts(
    unacknowledged_only: bool = Query(False),
    hours: int = Query(24, ge=1, le=168),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> PrivacyAlertsResponse:
    """
    Get privacy change alerts.

    Returns alerts for:
    - Bulk privacy changes (5+ changes in 1 hour)
    - Rapid toggle patterns
    - Large-scale public content changes (50+ items)
    - Suspicious visibility changes
    """
    cutoff_time = datetime.now(timezone.utc) - timedelta(hours=hours)

    query = select(PrivacyAlert).where(
        PrivacyAlert.detected_at >= cutoff_time
    )

    if unacknowledged_only:
        query = query.where(PrivacyAlert.is_acknowledged == False)

    query = query.order_by(
        PrivacyAlert.severity.desc(),
        PrivacyAlert.detected_at.desc()
    ).offset(offset).limit(limit)

    result = await db.execute(query)
    alerts = result.scalars().all()

    # Count by severity
    count_query = (
        select(PrivacyAlert.severity, func.count(PrivacyAlert.id))
        .where(PrivacyAlert.detected_at >= cutoff_time)
        .group_by(PrivacyAlert.severity)
    )
    count_result = await db.execute(count_query)
    severity_counts = {
        AlertSeverity.CRITICAL: 0,
        AlertSeverity.HIGH: 0,
        AlertSeverity.MEDIUM: 0,
        AlertSeverity.LOW: 0,
    }
    total_alerts = 0
    for severity, count in count_result.all():
        severity_counts[severity] = count
        total_alerts += count

    return PrivacyAlertsResponse(
        total_alerts=total_alerts,
        critical_alerts=severity_counts[AlertSeverity.CRITICAL],
        high_alerts=severity_counts[AlertSeverity.HIGH],
        medium_alerts=severity_counts[AlertSeverity.MEDIUM],
        low_alerts=severity_counts[AlertSeverity.LOW],
        alerts=[PrivacyAlertResponse.model_validate(a) for a in alerts]
    )


@router.post(
    "/privacy-alerts/{alert_id}/acknowledge",
    summary="Acknowledge a privacy alert"
)
async def acknowledge_privacy_alert(
    alert_id: int,
    request: AlertAcknowledgmentRequest,
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Acknowledge and mark a privacy alert as reviewed."""
    result = await db.execute(
        select(PrivacyAlert).where(PrivacyAlert.id == alert_id)
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.is_acknowledged = True
    alert.acknowledged_by_id = current_user.id
    alert.acknowledged_at = datetime.now(timezone.utc)
    alert.acknowledgment_notes = request.notes

    await db.commit()

    logger.info(
        "Privacy alert acknowledged",
        extra={"alert_id": alert_id, "user_id": current_user.id}
    )

    return {"message": "Alert acknowledged", "alert_id": alert_id}


# ============================================================================
# Moderation Queue Endpoints
# ============================================================================

@router.get(
    "/moderation-queue-status",
    response_model=ModerationQueueStatus,
    summary="Get moderation queue status"
)
async def get_moderation_queue_status(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> ModerationQueueStatus:
    """Get comprehensive moderation queue status."""
    service = ModerationMonitoringService(db)

    status = await service.get_moderation_queue_status()

    # Check for active alerts
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    alert_result = await db.execute(
        select(ModerationAlert).where(
            and_(
                ModerationAlert.triggered_at >= cutoff,
                ModerationAlert.is_resolved == False
            )
        ).order_by(desc(ModerationAlert.severity))
    )
    alerts = alert_result.scalars().all()

    return ModerationQueueStatus(
        pending=status["pending"],
        approved=status["approved"],
        rejected=status["rejected"],
        total_processed=status["total_processed"],
        average_turnaround_hours=status["average_turnaround_hours"],
        oldest_pending_hours=status["oldest_pending_hours"],
        alerts=[
            ModerationAlertResponse(
                id=a.id,
                severity=a.severity.value,
                alert_type=a.alert_type,
                description=a.description,
                pending_count=a.pending_count,
                overdue_count=a.overdue_count,
                oldest_item_age_hours=a.oldest_item_age_hours,
                average_turnaround_hours=a.average_turnaround_hours,
                detected_at=a.triggered_at,
                is_acknowledged=a.is_resolved
            )
            for a in alerts
        ]
    )


@router.post(
    "/moderation-alerts/{alert_id}/resolve",
    summary="Resolve a moderation alert"
)
async def resolve_moderation_alert(
    alert_id: int,
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Mark a moderation alert as resolved."""
    result = await db.execute(
        select(ModerationAlert).where(ModerationAlert.id == alert_id)
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.is_resolved = True
    alert.resolved_at = datetime.now(timezone.utc)
    alert.resolved_by_id = current_user.id

    await db.commit()

    logger.info(
        "Moderation alert resolved",
        extra={"alert_id": alert_id, "user_id": current_user.id}
    )

    return {"message": "Alert resolved", "alert_id": alert_id}


# ============================================================================
# System Health Endpoints
# ============================================================================

@router.get(
    "/system-health",
    response_model=SystemHealthResponse,
    summary="Get system health status"
)
async def get_system_health(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> SystemHealthResponse:
    """
    Get system health metrics.

    Includes:
    - Database connection pool status
    - Share event tracking metrics
    - Error rates
    - API performance percentiles
    """
    service = SystemHealthService(db)
    current_health = await service.get_system_health()
    trend = await service.get_recent_health_history(hours=24)

    return SystemHealthResponse(
        current=SystemHealthSnapshot.model_validate(current_health),
        trend_24h=[SystemHealthSnapshot.model_validate(h) for h in trend]
    )


# ============================================================================
# Memory Profiling Endpoints
# ============================================================================

@router.get(
    "/memory-usage",
    response_model=MemoryProfileResponse,
    summary="Get endpoint memory allocation metrics",
)
async def get_memory_usage(
    limit: int = Query(20, ge=1, le=100),
    min_samples: int = Query(3, ge=1, le=1000),
    sort_by: str = Query("avg_delta_bytes", pattern="^(avg_delta_bytes|max_delta_bytes|max_peak_bytes)$"),
    current_user: User = Depends(_verify_admin_access),
) -> MemoryProfileResponse:
    """
    Get memory allocation metrics for endpoints.

    Focus list highlights common high-memory areas:
    - Catalog search
    - Reports
    - Bulk operations
    """
    monitor = get_monitor()
    focus_prefixes = [
        "/api/v1/catalog",
        "/api/v1/unified_search",
        "/api/v1/indie_discovery_search",
        "/api/v1/reports",
        "/api/v1/staff_reports",
        "/api/v1/financial_reports",
        "/api/v1/homebound_reports",
        "/api/v1/print_notices",
        "/api/v1/staff",
        "/api/v1/outreach",
        "/api/v1/patron_segmentation",
        "/api/v1/users",
    ]

    top_endpoints = monitor.get_top_memory_endpoints(
        limit=limit,
        min_samples=min_samples,
        sort_by=sort_by,
    )
    focus_endpoints = monitor.get_top_memory_endpoints(
        limit=limit,
        min_samples=min_samples,
        sort_by=sort_by,
        path_prefixes=focus_prefixes,
    )

    return MemoryProfileResponse(
        total_tracked=monitor.get_memory_endpoint_count(),
        top_endpoints=[MemoryEndpointMetric.model_validate(item) for item in top_endpoints],
        focus_endpoints=[MemoryEndpointMetric.model_validate(item) for item in focus_endpoints],
    )


# ============================================================================
# Alert Detection Endpoints
# ============================================================================

@router.post(
    "/check-privacy-alerts",
    summary="Manually trigger privacy alert check"
)
async def check_privacy_alerts(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Manually trigger privacy alert detection."""
    try:
        service = PrivacyMonitoringService(db)
        alerts = await service.check_privacy_alerts()

        # Send notifications for high-severity alerts
        notification_service = AlertNotificationService(db)
        for alert in alerts:
            if alert.severity in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                await notification_service.notify_privacy_alert(alert)

        logger.info(
            "Privacy alert check completed",
            extra={"alerts_detected": len(alerts), "user_id": current_user.id}
        )

        return {
            "message": "Privacy alert check completed",
            "alerts_detected": len(alerts),
            "high_severity": sum(1 for a in alerts if a.severity in (AlertSeverity.HIGH, AlertSeverity.CRITICAL))
        }
    except Exception as e:
        logger.error(f"Privacy alert check failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Alert check failed"
        )


@router.post(
    "/check-moderation-alerts",
    summary="Manually trigger moderation alert check"
)
async def check_moderation_alerts(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Manually trigger moderation alert detection."""
    try:
        service = ModerationMonitoringService(db)
        alerts = await service.check_moderation_alerts()

        # Send notifications for high-severity alerts
        notification_service = AlertNotificationService(db)
        for alert in alerts:
            if alert.severity in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                await notification_service.notify_moderation_alert(alert)

        logger.info(
            "Moderation alert check completed",
            extra={"alerts_detected": len(alerts), "user_id": current_user.id}
        )

        return {
            "message": "Moderation alert check completed",
            "alerts_detected": len(alerts),
            "high_severity": sum(1 for a in alerts if a.severity in (AlertSeverity.HIGH, AlertSeverity.CRITICAL))
        }
    except Exception as e:
        logger.error(f"Moderation alert check failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Alert check failed"
        )


@router.post(
    "/send-daily-digest",
    summary="Send daily alert digest"
)
async def send_daily_digest(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Send daily digest of alerts to admin staff."""
    try:
        service = AlertNotificationService(db)
        success = await service.send_daily_digest()

        if success:
            logger.info(
                "Daily digest sent",
                extra={"user_id": current_user.id}
            )
            return {"message": "Daily digest sent successfully"}
        else:
            return {"message": "Daily digest send completed with warnings"}

    except Exception as e:
        logger.error(f"Failed to send daily digest: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Digest send failed"
        )


# ============================================================================
# Alert Configuration Endpoints
# ============================================================================

@router.get(
    "/thresholds",
    summary="Get alert thresholds"
)
async def get_thresholds(
    category: Optional[str] = Query(None),
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Get configured alert thresholds."""
    query = select(AlertThreshold)
    if category:
        query = query.where(AlertThreshold.category == category)

    result = await db.execute(query)
    thresholds = result.scalars().all()

    return {
        "thresholds": [
            {
                "id": t.id,
                "name": t.name,
                "category": t.category,
                "description": t.description,
                "warning_level": t.warning_level,
                "critical_level": t.critical_level,
                "time_window_minutes": t.time_window_minutes,
                "enabled": t.enabled,
            }
            for t in thresholds
        ]
    }


@router.put(
    "/thresholds/{threshold_id}",
    summary="Update alert threshold"
)
async def update_threshold(
    threshold_id: int,
    request: AlertThresholdUpdate,
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Update alert threshold configuration."""
    result = await db.execute(
        select(AlertThreshold).where(AlertThreshold.id == threshold_id)
    )
    threshold = result.scalar_one_or_none()

    if not threshold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Threshold not found"
        )

    threshold.warning_level = request.warning_level
    threshold.critical_level = request.critical_level
    threshold.enabled = request.enabled

    await db.commit()

    logger.info(
        "Alert threshold updated",
        extra={
            "threshold_id": threshold_id,
            "user_id": current_user.id,
            "warning": request.warning_level,
            "critical": request.critical_level
        }
    )

    return {
        "message": "Threshold updated",
        "threshold_id": threshold_id
    }
