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


class ErrorEndpointMetric(BaseModel):
    """Metrics for an endpoint returning 405 errors."""
    endpoint: str
    method: str
    path: str
    error_count: int
    last_error: Optional[str] = None
    client_ips: List[str] = []
    sample_user_agents: List[str] = []


class ProblematicClientMetric(BaseModel):
    """Metrics for a client making 405 requests."""
    client_ip: str
    error_count: int
    unique_endpoints_tried: int
    unique_user_agents: int
    last_error: Optional[str] = None
    first_error: Optional[str] = None
    suspected_pattern: str


class ErrorTrendEntry(BaseModel):
    """Single entry in error trend."""
    timestamp: str
    count: int


class HTTP405AlertStatus(BaseModel):
    """HTTP 405 alert status."""
    status: str  # "ok", "warning", "firing"
    severity: str  # "low", "medium", "high", "critical"
    errors_last_hour: int
    threshold: int
    should_alert: bool
    alert_message: str


class HTTP405Summary(BaseModel):
    """Summary of HTTP 405 errors."""
    total_errors_24h: int
    total_errors_1h: int
    error_rate_per_hour: float
    peak_hour: Optional[str] = None
    unique_endpoints: int
    unique_clients: int


class HTTP405Metrics(BaseModel):
    """Complete HTTP 405 metrics response."""
    summary: HTTP405Summary
    alert_status: HTTP405AlertStatus
    top_endpoints: List[ErrorEndpointMetric]
    problematic_clients: List[ProblematicClientMetric]


class HTTP405DebugContext(BaseModel):
    """Debugging context for a specific 405 endpoint."""
    endpoint: str
    error_count: int
    first_occurrence: Optional[str] = None
    last_occurrence: Optional[str] = None
    client_ips: List[str] = []
    user_agents: List[str] = []
    user_ids_affected: List[int] = []
    sample_errors: List[Dict[str, Any]] = []
    remediation_suggestions: List[str] = []
    message: Optional[str] = None


class HTTP405HealthCheck(BaseModel):
    """Health status of 405 monitoring system."""
    system_status: str
    events_tracked: int
    max_capacity: int
    capacity_utilization_percent: float
    total_unique_endpoints: int
    total_unique_clients: int
    errors_24h: int
    error_rate_per_hour: float


class AlertAcknowledgmentRequest(BaseModel):
    """Request to acknowledge an alert."""
    notes: Optional[str] = None


class AlertThresholdUpdate(BaseModel):
    """Update alert threshold."""
    warning_level: int = Field(..., ge=0)
    critical_level: int = Field(..., ge=0)
    enabled: bool = True


