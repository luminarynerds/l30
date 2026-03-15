"""
Admin Monitoring and Alerting API Endpoints.

Provides endpoints for:
- Privacy change monitoring and alerts
- Moderation queue status and metrics
- HTTP 405 Method Not Allowed error tracking
- System health checks
- Alert management and acknowledgment

Requires admin authentication for all endpoints.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.performance_monitoring import get_monitor
from ....models.monitoring import (
    AlertSeverity, AlertThreshold, ModerationAlert, PrivacyAlert,
    PrivacyChangeType, SystemHealth
)
from ....models.user import User, UserRole
from ....services.monitoring_service import (
    ModerationMonitoringService, PrivacyMonitoringService,
    SystemHealthService
)
from ....services.http_405_monitoring_service import HTTP405MonitoringService
from ....services.alert_notification_service import AlertNotificationService
from ..auth import get_current_user
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()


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
    alert = await get_or_404(db, PrivacyAlert, alert_id, "Alert not found")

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


