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
    threshold = await get_or_404(db, AlertThreshold, threshold_id, "Threshold not found")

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


