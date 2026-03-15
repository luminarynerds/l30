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
        "/api/v1/home_delivery_reports",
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


