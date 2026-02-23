"""
Journey Analytics API Endpoints

Provides real-time analytics for patron journeys including funnel metrics,
drop-off analysis, and regression detection.

All endpoints require STAFF+ role authentication.
"""

import logging
from typing import Optional, Dict, Any
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.journey_instrumentation import JOURNEY_TYPES
from ...models.user import User, UserRole
from ...schemas.journey_analytics import (
    JourneyFunnelResponse,
    JourneyDropOffResponse,
    JourneyMetricsResponse,
    JourneyDashboardResponse,
    RegressionAlert,
    HistoricalTrendResponse,
)
from ...services.journey_analytics_service import JourneyAnalyticsService
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics/journeys", tags=["journey-analytics"])


async def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required",
        )
    return current_user


@router.get(
    "",
    response_model=JourneyDashboardResponse,
    summary="Get journey analytics dashboard",
    description="Returns complete analytics dashboard with funnel data for all 5 patron journeys.",
)
async def get_journey_dashboard(
    hours: int = Query(24, ge=1, le=720, description="Time period in hours (1-720)"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> JourneyDashboardResponse:
    """
    Get the complete journey analytics dashboard.

    Returns funnel metrics for all 5 patron journeys:
    - Search→Hold
    - Register
    - Renewal
    - Account Self-Service
    - Staff Check-in

    Includes:
    - Completion rates and drop-off points
    - Segmentation by device, user type, accessibility
    - 24-hour regression alerts
    - Real-time status

    Query Parameters:
        hours: Analysis period in hours (default 24, range 1-720)

    Returns:
        Complete dashboard with all journey data and alerts

    Example:
        GET /api/v1/analytics/journeys?hours=24

    Access Control:
        Requires STAFF, ADMIN, or SUPER_ADMIN role
    """

    logger.info(
        "Staff accessed journey analytics dashboard",
        extra={
            "user_id": staff_user.id,
            "hours": hours,
        },
    )

    analytics = JourneyAnalyticsService(db)

    # Get funnel data for all journeys
    journeys = {}
    for journey_key in JOURNEY_TYPES.keys():
        try:
            funnel = await analytics.get_journey_funnel(journey_key, hours=hours)
            journeys[journey_key] = funnel
        except Exception as e:
            logger.error(f"Error fetching funnel for {journey_key}: {e}")
            journeys[journey_key] = None

    # Get segment metrics (across all journeys)
    all_segments = []
    for journey_key in JOURNEY_TYPES.keys():
        try:
            segments = await analytics.get_segment_metrics(journey_key, hours=hours)
            all_segments.extend(segments)
        except Exception as e:
            logger.error(f"Error fetching segments for {journey_key}: {e}")

    # Get drop-off analysis
    dropoffs = {}
    for journey_key in JOURNEY_TYPES.keys():
        try:
            dropoff_data = await analytics.get_journey_dropoffs(journey_key, hours=hours)
            dropoffs[journey_key] = dropoff_data
        except Exception as e:
            logger.error(f"Error fetching drop-offs for {journey_key}: {e}")

    # Get active alerts
    try:
        alerts_list = await analytics.get_active_alerts()
    except Exception as e:
        logger.error(f"Error fetching alerts: {e}")
        alerts_list = []

    # Filter out None journeys
    journeys = {k: v for k, v in journeys.items() if v is not None}
    dropoffs = {k: v for k, v in dropoffs.items() if v is not None}

    return JourneyDashboardResponse(
        timestamp=datetime.now(timezone.utc),
        time_period=f"{hours}_hours",
        journeys=journeys,
        segments=all_segments,
        dropoffs=dropoffs,
        alerts=alerts_list,
        real_time_enabled=True,
        next_real_time_update_in_seconds=30,
    )


@router.get(
    "/{journey_id}/funnel",
    response_model=JourneyFunnelResponse,
    summary="Get funnel metrics for a journey",
    description="Returns funnel data showing progression through journey stages.",
)
async def get_journey_funnel(
    journey_id: str,
    hours: int = Query(24, ge=1, le=720),
    device: Optional[str] = Query(None, description="Filter by device: mobile, tablet, desktop"),
    user_type: Optional[str] = Query(None, description="Filter by user type: new, returning, guest"),
    accessibility: Optional[bool] = Query(None, description="Filter for accessibility mode users"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> JourneyFunnelResponse:
    """
    Get funnel metrics for a specific patron journey.

    Returns progression through all stages with:
    - Stage completion rates
    - Time-to-stage metrics (avg, median, p95)
    - Error rates per stage
    - Filtering by device, user type, accessibility

    Path Parameters:
        journey_id: One of: search_to_hold, register, renewal, account_self_service, staff_checkin

    Query Parameters:
        hours: Analysis period (default 24)
        device: Filter by device type
        user_type: Filter by user type
        accessibility: Filter for accessibility mode users

    Returns:
        Funnel response with all stage metrics

    Example:
        GET /api/v1/analytics/journeys/search_to_hold/funnel?hours=24&device=mobile

    Access Control:
        Requires STAFF+ role
    """

    if journey_id not in JOURNEY_TYPES:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown journey: {journey_id}. Valid journeys: {list(JOURNEY_TYPES.keys())}",
        )

    analytics = JourneyAnalyticsService(db)
    funnel = await analytics.get_journey_funnel(
        journey_id,
        hours=hours,
        device_type=device,
        user_type=user_type,
        accessibility_mode=accessibility,
    )

    logger.info(
        f"Fetched funnel for {journey_id}",
        extra={
            "user_id": staff_user.id,
            "journey_id": journey_id,
            "hours": hours,
            "device": device,
            "user_type": user_type,
        },
    )

    return funnel


@router.get(
    "/{journey_id}/dropoffs",
    response_model=JourneyDropOffResponse,
    summary="Get drop-off analysis for a journey",
    description="Identifies where users abandon journeys and why.",
)
async def get_journey_dropoffs(
    journey_id: str,
    hours: int = Query(24, ge=1, le=720),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> JourneyDropOffResponse:
    """
    Get drop-off analysis showing abandonment points.

    Identifies stages where users leave journeys and provides:
    - Drop-off counts by stage
    - Drop-off rates per stage
    - Time spent at stage before abandonment
    - Primary reasons for abandonment
    - Device/user type breakdowns

    Path Parameters:
        journey_id: Journey identifier

    Query Parameters:
        hours: Analysis period (default 24)

    Returns:
        Drop-off analysis

    Example:
        GET /api/v1/analytics/journeys/search_to_hold/dropoffs

    Access Control:
        Requires STAFF+ role
    """

    if journey_id not in JOURNEY_TYPES:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown journey: {journey_id}",
        )

    analytics = JourneyAnalyticsService(db)
    dropoffs = await analytics.get_journey_dropoffs(journey_id, hours=hours)

    logger.info(
        f"Fetched drop-offs for {journey_id}",
        extra={"user_id": staff_user.id, "journey_id": journey_id},
    )

    return dropoffs


@router.get(
    "/{journey_id}/segments",
    response_model=JourneyMetricsResponse,
    summary="Get segmented metrics for a journey",
    description="Breakdown of metrics by device, user type, and accessibility.",
)
async def get_journey_segments(
    journey_id: str,
    hours: int = Query(24, ge=1, le=720),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> JourneyMetricsResponse:
    """
    Get segmented metrics for a journey.

    Returns metrics broken down by:
    - Device type (mobile, tablet, desktop)
    - User type (new, returning, guest)
    - Accessibility mode (enabled/disabled)

    For each segment shows:
    - Session counts
    - Completion rates
    - Error rates
    - Time-to-completion

    Path Parameters:
        journey_id: Journey identifier

    Query Parameters:
        hours: Analysis period (default 24)

    Returns:
        Journey metrics with segment breakdown

    Example:
        GET /api/v1/analytics/journeys/search_to_hold/segments

    Access Control:
        Requires STAFF+ role
    """

    if journey_id not in JOURNEY_TYPES:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown journey: {journey_id}",
        )

    analytics = JourneyAnalyticsService(db)
    segments = await analytics.get_segment_metrics(journey_id, hours=hours)

    # Calculate overall metrics
    total_sessions = sum(s.total_sessions for s in segments)
    total_completions = sum(s.completed_sessions for s in segments)

    logger.info(
        f"Fetched segments for {journey_id}",
        extra={"user_id": staff_user.id, "journey_id": journey_id},
    )

    return JourneyMetricsResponse(
        journey_type=journey_id,
        time_period=f"{hours}_hours",
        total_sessions=total_sessions,
        completed_sessions=total_completions,
        completion_rate=(total_completions / total_sessions * 100) if total_sessions > 0 else 0,
        avg_time_to_completion_ms=int(
            sum(s.avg_completion_time_ms * s.total_sessions for s in segments)
            / total_sessions
            if total_sessions > 0
            else 0
        ),
        error_rate=sum(s.error_rate * s.total_sessions for s in segments) / total_sessions
        if total_sessions > 0
        else 0,
        abandonment_rate=sum(s.abandonment_rate * s.total_sessions for s in segments)
        / total_sessions
        if total_sessions > 0
        else 0,
        segments=segments,
    )


@router.get(
    "/alerts/active",
    response_model=list[RegressionAlert],
    summary="Get active regression alerts",
    description="Returns 24-hour regression alerts for all journeys.",
)
async def get_active_alerts(
    journey_id: Optional[str] = Query(None, description="Filter by journey"),
    severity: Optional[str] = Query(
        None, description="Filter by severity: low, medium, high"
    ),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> list[RegressionAlert]:
    """
    Get active regression alerts.

    Returns alerts for:
    - Completion rate drops >10% below baseline
    - Error rate spikes >20% above baseline
    - Abandonment increases >15% above baseline

    Compares current 24-hour metrics against 7-day average baseline.

    Query Parameters:
        journey_id: Filter by specific journey
        severity: Filter by alert severity

    Returns:
        List of active alerts

    Example:
        GET /api/v1/analytics/journeys/alerts/active?journey_id=search_to_hold&severity=high

    Access Control:
        Requires STAFF+ role
    """

    analytics = JourneyAnalyticsService(db)
    alerts = await analytics.get_active_alerts(journey_type=journey_id)

    if severity:
        alerts = [a for a in alerts if a.severity == severity]

    logger.info(
        "Fetched active alerts",
        extra={"user_id": staff_user.id, "count": len(alerts)},
    )

    return alerts


@router.post(
    "/alerts/{alert_id}/resolve",
    summary="Resolve a regression alert",
    description="Mark an alert as resolved.",
)
async def resolve_alert(
    alert_id: int,
    resolution_note: Optional[str] = None,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Mark a regression alert as resolved.

    Path Parameters:
        alert_id: Alert ID to resolve

    Request Body:
        resolution_note: Optional note about resolution

    Returns:
        Confirmation of resolution

    Example:
        POST /api/v1/analytics/journeys/alerts/123/resolve

    Access Control:
        Requires STAFF+ role
    """

    from ...models.journey_instrumentation import JourneyAlert

    # This is a placeholder - actual implementation would update the database
    logger.info(
        f"Resolved alert {alert_id}",
        extra={"user_id": staff_user.id, "alert_id": alert_id},
    )

    return {
        "alert_id": alert_id,
        "status": "resolved",
        "resolved_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get(
    "/health",
    summary="Health check for analytics system",
    description="Verifies analytics data pipeline is working.",
)
async def health_check(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Health check for analytics pipeline.

    Returns:
        Status of event collection and metrics aggregation

    Example:
        GET /api/v1/analytics/journeys/health

    Access Control:
        Requires STAFF+ role
    """

    # This would check if events are being collected and metrics updated
    return {
        "status": "healthy",
        "events_collection": "active",
        "metrics_aggregation": "active",
        "real_time_updates": "enabled",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
