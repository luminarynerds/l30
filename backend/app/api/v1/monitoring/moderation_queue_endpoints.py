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
    alert = await get_or_404(db, ModerationAlert, alert_id, "Alert not found")

    alert.is_resolved = True
    alert.resolved_at = datetime.now(timezone.utc)
    alert.resolved_by_id = current_user.id

    await db.commit()

    logger.info(
        "Moderation alert resolved",
        extra={"alert_id": alert_id, "user_id": current_user.id}
    )

    return {"message": "Alert resolved", "alert_id": alert_id}


