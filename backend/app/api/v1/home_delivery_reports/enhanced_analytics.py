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


@router.get("/analytics/deliveries", response_model=DeliveryAnalytics)
async def get_delivery_analytics(
    start_date: date = Query(None, description="Start of period"),
    end_date: date = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive delivery analytics for a period."""
    # Default to last 30 days
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)

    # Total and successful deliveries
    total_query = select(func.count(Delivery.id)).where(
        Delivery.scheduled_date >= start_date,
        Delivery.scheduled_date <= end_date
    )
    total = (await db.execute(total_query)).scalar() or 0

    successful_query = select(func.count(Delivery.id)).where(
        Delivery.scheduled_date >= start_date,
        Delivery.scheduled_date <= end_date,
        Delivery.status == DeliveryStatus.delivered
    )
    successful = (await db.execute(successful_query)).scalar() or 0

    failed_query = select(func.count(Delivery.id)).where(
        Delivery.scheduled_date >= start_date,
        Delivery.scheduled_date <= end_date,
        Delivery.status == DeliveryStatus.delivery_failed
    )
    failed = (await db.execute(failed_query)).scalar() or 0

    # Items statistics
    items_delivered_query = select(func.sum(Delivery.items_delivered)).where(
        Delivery.scheduled_date >= start_date,
        Delivery.scheduled_date <= end_date,
        Delivery.status == DeliveryStatus.delivered
    )
    items_delivered = (await db.execute(items_delivered_query)).scalar() or 0

    items_picked_up_query = select(func.sum(Delivery.items_picked_up)).where(
        Delivery.scheduled_date >= start_date,
        Delivery.scheduled_date <= end_date
    )
    items_picked_up = (await db.execute(items_picked_up_query)).scalar() or 0

    # Average rating
    avg_rating_query = (
        select(func.avg(DeliveryFeedback.overall_rating))
        .join(Delivery)
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date
        )
    )
    avg_rating = (await db.execute(avg_rating_query)).scalar()

    # Unique patrons served
    unique_patrons_query = (
        select(func.count(func.distinct(HomeDeliveryEnrollment.patron_id)))
        .join(Delivery, Delivery.enrollment_id == HomeDeliveryEnrollment.id)
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date,
            Delivery.status == DeliveryStatus.delivered
        )
    )
    unique_patrons = (await db.execute(unique_patrons_query)).scalar() or 0

    # Deliveries by day of week
    deliveries_by_day_query = (
        select(
            func.to_char(Delivery.scheduled_date, 'Day'),
            func.count(Delivery.id)
        )
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date
        )
        .group_by(func.to_char(Delivery.scheduled_date, 'Day'))
    )
    day_results = await db.execute(deliveries_by_day_query)
    deliveries_by_day = {row[0].strip(): row[1] for row in day_results.all()}

    # Deliveries by status
    status_query = (
        select(Delivery.status, func.count(Delivery.id))
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date
        )
        .group_by(Delivery.status)
    )
    status_results = await db.execute(status_query)
    deliveries_by_status = {row[0].value: row[1] for row in status_results.all()}

    # Ratings distribution
    ratings_query = (
        select(DeliveryFeedback.overall_rating, func.count(DeliveryFeedback.id))
        .join(Delivery)
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date
        )
        .group_by(DeliveryFeedback.overall_rating)
    )
    ratings_results = await db.execute(ratings_query)
    ratings_distribution = {row[0]: row[1] for row in ratings_results.all()}

    success_rate = (successful / total * 100) if total > 0 else 0.0
    avg_items = items_delivered / successful if successful > 0 else 0.0

    return DeliveryAnalytics(
        period_start=start_date,
        period_end=end_date,
        total_deliveries=total,
        successful_deliveries=successful,
        failed_deliveries=failed,
        success_rate=round(success_rate, 2),
        average_items_per_delivery=round(avg_items, 2),
        average_rating=round(avg_rating, 2) if avg_rating else None,
        total_items_delivered=items_delivered,
        total_items_picked_up=items_picked_up,
        unique_patrons_served=unique_patrons,
        deliveries_by_day=deliveries_by_day,
        deliveries_by_status=deliveries_by_status,
        ratings_distribution=ratings_distribution
    )


@router.get("/analytics/volunteers", response_model=VolunteerAnalytics)
async def get_volunteer_analytics(
    start_date: date = Query(None, description="Start of period"),
    end_date: date = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive volunteer analytics for a period."""
    # Default to last 30 days
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)

    # Active volunteers
    active_query = select(func.count(DeliveryVolunteer.id)).where(
        DeliveryVolunteer.status == VolunteerStatus.active
    )
    active_volunteers = (await db.execute(active_query)).scalar() or 0

    # Hours logged in period
    hours_query = select(func.sum(VolunteerHourLog.hours)).where(
        VolunteerHourLog.date >= start_date,
        VolunteerHourLog.date <= end_date
    )
    total_hours = (await db.execute(hours_query)).scalar() or 0.0

    # Hours by activity type
    activity_hours_query = (
        select(VolunteerHourLog.activity_type, func.sum(VolunteerHourLog.hours))
        .where(
            VolunteerHourLog.date >= start_date,
            VolunteerHourLog.date <= end_date
        )
        .group_by(VolunteerHourLog.activity_type)
    )
    activity_results = await db.execute(activity_hours_query)
    hours_by_activity = {row[0]: float(row[1]) for row in activity_results.all()}

    # Volunteers by status
    status_query = (
        select(DeliveryVolunteer.status, func.count(DeliveryVolunteer.id))
        .group_by(DeliveryVolunteer.status)
    )
    status_results = await db.execute(status_query)
    volunteers_by_status = {row[0].value: row[1] for row in status_results.all()}

    # Top volunteers by hours in period
    top_query = (
        select(
            DeliveryVolunteer.id,
            User.first_name,
            User.last_name,
            func.sum(VolunteerHourLog.hours).label('period_hours')
        )
        .join(VolunteerHourLog, VolunteerHourLog.volunteer_id == DeliveryVolunteer.id)
        .join(User, DeliveryVolunteer.user_id == User.id)
        .where(
            VolunteerHourLog.date >= start_date,
            VolunteerHourLog.date <= end_date
        )
        .group_by(DeliveryVolunteer.id, User.first_name, User.last_name)
        .order_by(func.sum(VolunteerHourLog.hours).desc())
        .limit(10)
    )
    top_results = await db.execute(top_query)
    top_volunteers = [
        {
            "volunteer_id": row[0],
            "name": f"{row[1]} {row[2]}",
            "hours": float(row[3])
        }
        for row in top_results.all()
    ]

    # Calculate deliveries made
    deliveries_query = (
        select(func.count(Delivery.id))
        .join(HomeDeliveryEnrollment, Delivery.enrollment_id == HomeDeliveryEnrollment.id)
        .where(
            Delivery.scheduled_date >= start_date,
            Delivery.scheduled_date <= end_date,
            Delivery.status == DeliveryStatus.delivered
        )
    )
    total_deliveries = (await db.execute(deliveries_query)).scalar() or 0

    avg_hours = total_hours / active_volunteers if active_volunteers > 0 else 0.0
    avg_deliveries = total_deliveries / active_volunteers if active_volunteers > 0 else 0.0

    return VolunteerAnalytics(
        period_start=start_date,
        period_end=end_date,
        total_active_volunteers=active_volunteers,
        total_hours_logged=round(total_hours, 2),
        average_hours_per_volunteer=round(avg_hours, 2),
        total_deliveries_made=total_deliveries,
        average_deliveries_per_volunteer=round(avg_deliveries, 2),
        top_volunteers=top_volunteers,
        volunteers_by_status=volunteers_by_status,
        hours_by_activity_type=hours_by_activity
    )


