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
    "/http-405-metrics",
    response_model=HTTP405Metrics,
    summary="Get HTTP 405 error metrics",
    description="Comprehensive 405 error metrics including summary, alerts, top endpoints, and problematic clients"
)
async def get_http_405_metrics(
    current_user: User = Depends(_verify_admin_access),
) -> HTTP405Metrics:
    """
    Get comprehensive HTTP 405 error metrics.

    Returns:
    - Summary of 405 errors (24h, 1h, rate, peak)
    - Alert status and severity
    - Top 10 endpoints returning 405
    - Top 10 problematic clients
    """
    summary_data = HTTP405MonitoringService.get_errors_summary()
    alert_status = HTTP405MonitoringService.get_alert_status()
    top_endpoints = HTTP405MonitoringService.get_top_endpoints(limit=10)
    problematic_clients = HTTP405MonitoringService.get_problematic_clients(limit=10)

    summary = HTTP405Summary(**summary_data)
    alert = HTTP405AlertStatus(**alert_status)

    endpoints = [
        ErrorEndpointMetric(
            endpoint=ep["endpoint"],
            method=ep["method"],
            path=ep["path"],
            error_count=ep["error_count"],
            last_error=ep["last_error"],
            client_ips=ep["client_ips"],
            sample_user_agents=ep["sample_user_agents"],
        )
        for ep in top_endpoints
    ]

    clients = [
        ProblematicClientMetric(
            client_ip=c["client_ip"],
            error_count=c["error_count"],
            unique_endpoints_tried=c["unique_endpoints_tried"],
            unique_user_agents=c["unique_user_agents"],
            last_error=c["last_error"],
            first_error=c["first_error"],
            suspected_pattern=c["suspected_pattern"],
        )
        for c in problematic_clients
    ]

    return HTTP405Metrics(
        summary=summary,
        alert_status=alert,
        top_endpoints=endpoints,
        problematic_clients=clients,
    )


@router.get(
    "/http-405-trend",
    summary="Get HTTP 405 error trend over time"
)
async def get_http_405_trend(
    hours: int = Query(24, ge=1, le=168),
    bucket_minutes: int = Query(60, ge=5, le=1440),
    current_user: User = Depends(_verify_admin_access),
) -> Dict[str, Any]:
    """Get HTTP 405 error trend bucketed by time interval."""
    trend = HTTP405MonitoringService.get_error_trend(
        hours=hours,
        bucket_minutes=bucket_minutes
    )

    return {
        "hours": hours,
        "bucket_minutes": bucket_minutes,
        "buckets": [
            {
                "timestamp": timestamp,
                "count": count
            }
            for timestamp, count in trend.items()
        ]
    }


@router.get(
    "/http-405-debug/{method}/{path:path}",
    response_model=HTTP405DebugContext,
    summary="Get debugging context for 405 endpoint"
)
async def get_http_405_debug(
    method: str = Path(..., pattern="^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$"),
    path: str = Path(...),
    current_user: User = Depends(_verify_admin_access),
) -> HTTP405DebugContext:
    """
    Get detailed debugging context for a specific endpoint returning 405.

    Provides:
    - Error history and timestamps
    - Client IPs and user agents
    - Sample recent errors
    - Remediation suggestions
    """
    context = HTTP405MonitoringService.get_debugging_context(method, path)
    return HTTP405DebugContext(**context)


@router.get(
    "/http-405-health",
    response_model=HTTP405HealthCheck,
    summary="Get 405 monitoring system health"
)
async def get_http_405_health(
    current_user: User = Depends(_verify_admin_access),
) -> HTTP405HealthCheck:
    """Get health status of the 405 monitoring system."""
    health = HTTP405MonitoringService.get_health_check()
    return HTTP405HealthCheck(**health)


@router.post(
    "/http-405-test",
    summary="Test 405 monitoring (admin only)"
)
async def test_http_405_monitoring(
    current_user: User = Depends(_verify_admin_access),
) -> Dict[str, Any]:
    """
    Test endpoint that simulates a 405 error for testing monitoring.

    This endpoint is for testing purposes only and should only be callable
    by admin users.
    """
    # This endpoint will naturally return 405 since no method is defined
    # The middleware will catch and record it
    return {
        "message": "This endpoint should return 405",
        "testing": True
    }


