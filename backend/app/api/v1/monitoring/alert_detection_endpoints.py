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


