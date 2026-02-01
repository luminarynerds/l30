"""
Admin Analytics API Endpoints

Provides staff/admin endpoints for accessing various analytics dashboards including
sharing metrics, circulation stats, reading activity, and more.

All endpoints require STAFF+ role authentication.
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.analytics import SharingDashboardResponse
from ...services.sharing_analytics_service import SharingAnalytics
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/analytics", tags=["admin-analytics"])


@router.get(
    "/sharing-dashboard",
    response_model=SharingDashboardResponse,
    summary="Get social sharing analytics dashboard",
    description="Returns comprehensive social sharing metrics including top shared resources, "
    "platform breakdown, active sharers, and sharing trends. Requires STAFF+ role.",
)
async def get_sharing_dashboard(
    days: int = Query(
        30,
        ge=7,
        le=365,
        description="Number of days to analyze (7-365, default 30)",
    ),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> SharingDashboardResponse:
    """
    Get the sharing analytics dashboard with comprehensive metrics.

    Returns detailed sharing analytics including:
    - Top 10 most shared resources (books, events, reading lists)
    - Share count breakdown by platform (pie chart data)
    - Total and unique sharer metrics
    - Top 10 most active sharers
    - Share trends over the specified period
    - Platform usage percentages
    - Overall trend vs previous period

    Query Parameters:
        days: Analysis period in days (default 30, range 7-365)

    Returns:
        SharingDashboardResponse with comprehensive sharing metrics

    Example:
        GET /api/v1/admin/analytics/sharing-dashboard?days=30

    Access Control:
        Requires STAFF, ADMIN, or SUPER_ADMIN role
    """
    logger.info(
        "Staff accessed sharing analytics dashboard",
        extra={
            "user_id": staff_user.id,
            "email": staff_user.email,
            "days": days,
        },
    )

    analytics = SharingAnalytics(db)
    dashboard = await analytics.get_dashboard_stats(days=days)

    return dashboard
