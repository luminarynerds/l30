"""
HomeDelivery Delivery Service - Reports API Endpoints

Provides endpoints for:
- Summary statistics
- Patron reports
- Volunteer reports
- Delivery reports
- Analytics and trends
"""
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, extract, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ....core.database import get_db
from ....models.home_delivery import (
    Delivery, DeliveryFeedback, DeliveryStatus, DeliveryVolunteer,
    HomeDeliveryApplication, HomeDeliveryApplicationStatus, HomeDeliveryEnrollment,
    HomeDeliveryEnrollmentStatus, VolunteerHourLog, VolunteerStatus
)
from ....models.user import User
from ....schemas.home_delivery import (
    DeliveryAnalytics, ExportRequest, ExportResponse,
    HomeDeliveryDeliveryReport, HomeDeliveryPatronReport, HomeDeliveryReportResponse,
    HomeDeliveryReportSummary, HomeDeliveryVolunteerReport, RouteSuggestion,
    RouteSuggestionsResponse, ServiceAnalytics, VolunteerAnalytics
)
from ....services.home_delivery_service import HomeDeliveryReportService
from ....services.route_optimization_service import ClusteringService
from ..dependencies import require_staff


router = APIRouter()

from .common import *


@router.get("/analytics/service", response_model=ServiceAnalytics)
async def get_service_analytics(
    start_date: date = Query(None, description="Start of period"),
    end_date: date = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get combined service analytics including deliveries, volunteers, and patrons."""
    # Default to last 30 days
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)

    # Get delivery analytics
    delivery_analytics = await get_delivery_analytics(start_date, end_date, staff_user, db)

    # Get volunteer analytics
    volunteer_analytics = await get_volunteer_analytics(start_date, end_date, staff_user, db)

    # Patron metrics
    active_patrons = await db.execute(
        select(func.count(HomeDeliveryEnrollment.id))
        .where(HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.active)
    )
    paused_patrons = await db.execute(
        select(func.count(HomeDeliveryEnrollment.id))
        .where(HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.paused)
    )
    new_patrons = await db.execute(
        select(func.count(HomeDeliveryEnrollment.id))
        .where(
            HomeDeliveryEnrollment.enrolled_at >= datetime(start_date.year, start_date.month, start_date.day, tzinfo=timezone.utc),
            HomeDeliveryEnrollment.enrolled_at <= datetime(end_date.year, end_date.month, end_date.day, 23, 59, 59, tzinfo=timezone.utc)
        )
    )

    patron_metrics = {
        "active_patrons": active_patrons.scalar() or 0,
        "paused_patrons": paused_patrons.scalar() or 0,
        "new_enrollments_in_period": new_patrons.scalar() or 0
    }

    # Trend calculations (compare to previous period)
    period_length = (end_date - start_date).days
    prev_start = start_date - timedelta(days=period_length)
    prev_end = start_date - timedelta(days=1)

    # Previous period deliveries
    prev_deliveries = await db.execute(
        select(func.count(Delivery.id))
        .where(
            Delivery.scheduled_date >= prev_start,
            Delivery.scheduled_date <= prev_end,
            Delivery.status == DeliveryStatus.delivered
        )
    )
    prev_delivery_count = prev_deliveries.scalar() or 0

    # Calculate trends
    current_deliveries = delivery_analytics.successful_deliveries
    delivery_trend = 0.0
    if prev_delivery_count > 0:
        delivery_trend = ((current_deliveries - prev_delivery_count) / prev_delivery_count) * 100

    trends = {
        "delivery_count_change_pct": round(delivery_trend, 1),
        "period_length_days": period_length,
        "compared_to_previous_period": f"{prev_start} to {prev_end}"
    }

    return ServiceAnalytics(
        period_start=start_date,
        period_end=end_date,
        delivery_analytics=delivery_analytics,
        volunteer_analytics=volunteer_analytics,
        patron_metrics=patron_metrics,
        trends=trends
    )


