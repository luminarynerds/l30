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


