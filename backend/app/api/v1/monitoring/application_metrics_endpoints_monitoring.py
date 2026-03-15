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
    "/app-metrics",
    summary="Get application-level metrics for Prometheus scraping",
    description="Returns all counters and gauges from the monitoring checklist",
)
async def get_app_metrics(
    current_user: User = Depends(_verify_admin_access),
):
    """
    Return all application metrics for dashboards and alerting.

    Covers:
    #3  Job partial failure ratios
    #5  Cache/rate-limit fallback counters
    #6  Recommendation cache backend status
    #7  Circuit breaker states
    #9  Data parse error counters
    #26 Payment counters
    #30 External API call counters
    """
    from ...core.metrics import get_all_metrics
    from ...utils.circuit_breaker import circuit_breaker_manager

    metrics = get_all_metrics()
    metrics["circuit_breakers"] = circuit_breaker_manager.get_all_states()
    return metrics


@router.get(
    "/notification-dlq-status",
    summary="Get notification dead letter queue status",
    description="Shows pending, retrying, and abandoned notification failures",
)
async def get_notification_dlq_status(
    current_user: User = Depends(_verify_admin_access),
    db: AsyncSession = Depends(get_db),
):
    """
    Notification DLQ dashboard (#1, #2).

    Returns counts of failed notifications by status and channel.
    """
    from ...models.notification_failure import (
        FailedNotificationRecord,
        NotificationChannel,
        NotificationFailureStatus,
    )

    # Counts by status and channel
    stmt = (
        select(
            FailedNotificationRecord.channel,
            FailedNotificationRecord.status,
            func.count(FailedNotificationRecord.id),
        )
        .group_by(FailedNotificationRecord.channel, FailedNotificationRecord.status)
    )
    result = await db.execute(stmt)

    counts: dict = {}
    for channel, fstatus, count in result.all():
        ch = channel.value if channel else "unknown"
        st = fstatus.value if fstatus else "unknown"
        counts.setdefault(ch, {})[st] = count

    # Recent failures (last 24h)
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    recent_stmt = (
        select(func.count(FailedNotificationRecord.id))
        .where(FailedNotificationRecord.created_at >= cutoff)
    )
    recent_result = await db.execute(recent_stmt)
    recent_count = recent_result.scalar_one_or_none() or 0

    return {
        "counts_by_channel_status": counts,
        "failures_last_24h": recent_count,
    }
