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


