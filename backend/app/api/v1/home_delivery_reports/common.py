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




@router.get("/summary", response_model=HomeDeliveryReportSummary)
async def get_summary_stats(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get summary statistics for home delivery service."""
    stats = await HomeDeliveryReportService.get_summary_stats(db)
    return HomeDeliveryReportSummary(**stats)


@router.get("/patrons", response_model=list[HomeDeliveryPatronReport])
async def get_patron_reports(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get reports on patrons served."""
    reports = await HomeDeliveryReportService.get_patron_reports(db, limit, offset)
    return [HomeDeliveryPatronReport(**r) for r in reports]


@router.get("/volunteers", response_model=list[HomeDeliveryVolunteerReport])
async def get_volunteer_reports(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get reports on volunteer contributions."""
    reports = await HomeDeliveryReportService.get_volunteer_reports(db, limit, offset)
    return [HomeDeliveryVolunteerReport(**r) for r in reports]


@router.get("/deliveries", response_model=list[HomeDeliveryDeliveryReport])
async def get_delivery_reports(
    period_type: str = Query("month", description="Period type: week or month"),
    periods: int = Query(6, ge=1, le=24, description="Number of periods to include"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get delivery reports grouped by time period."""
    reports = []
    now = datetime.now(timezone.utc)

    for i in range(periods):
        if period_type == "week":
            # Calculate week start (Monday)
            days_ago = i * 7
            period_end = now - timedelta(days=days_ago)
            period_start = period_end - timedelta(days=7)
            period_label = period_start.strftime("%Y-W%W")
        else:  # month
            # Calculate month
            month_offset = i
            year = now.year
            month = now.month - month_offset
            while month <= 0:
                month += 12
                year -= 1
            period_label = f"{year}-{month:02d}"
            period_start = datetime(year, month, 1, tzinfo=timezone.utc)
            if month == 12:
                period_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                period_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)

        # Get delivery stats for this period
        total_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date()
        )

        completed_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivered
        )

        failed_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivery_failed
        )

        items_delivered_query = select(func.sum(Delivery.items_delivered)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivered
        )

        items_picked_up_query = select(func.sum(Delivery.items_picked_up)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date()
        )

        avg_rating_query = (
            select(func.avg(DeliveryFeedback.overall_rating))
            .join(Delivery)
            .where(
                Delivery.scheduled_date >= period_start.date(),
                Delivery.scheduled_date < period_end.date()
            )
        )

        total = (await db.execute(total_query)).scalar() or 0
        completed = (await db.execute(completed_query)).scalar() or 0
        failed = (await db.execute(failed_query)).scalar() or 0
        items_delivered = (await db.execute(items_delivered_query)).scalar() or 0
        items_picked_up = (await db.execute(items_picked_up_query)).scalar() or 0
        avg_rating = (await db.execute(avg_rating_query)).scalar()

        avg_items = items_delivered / completed if completed > 0 else 0

        reports.append(HomeDeliveryDeliveryReport(
            period=period_label,
            total_deliveries=total,
            completed_deliveries=completed,
            failed_deliveries=failed,
            total_items_delivered=items_delivered,
            total_items_picked_up=items_picked_up,
            average_items_per_delivery=round(avg_items, 2),
            average_rating=round(avg_rating, 2) if avg_rating else None
        ))

    return reports


@router.get("/full", response_model=HomeDeliveryReportResponse)
async def get_full_report(
    limit: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive home delivery service report."""
    summary = await HomeDeliveryReportService.get_summary_stats(db)
    patron_reports = await HomeDeliveryReportService.get_patron_reports(db, limit, 0)
    volunteer_reports = await HomeDeliveryReportService.get_volunteer_reports(db, limit, 0)

    # Get last 6 months of delivery reports
    delivery_reports = []
    now = datetime.now(timezone.utc)

    for i in range(6):
        month_offset = i
        year = now.year
        month = now.month - month_offset
        while month <= 0:
            month += 12
            year -= 1

        period_label = f"{year}-{month:02d}"
        period_start = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            period_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            period_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)

        total_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date()
        )

        completed_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivered
        )

        failed_query = select(func.count(Delivery.id)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivery_failed
        )

        items_delivered_query = select(func.sum(Delivery.items_delivered)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date(),
            Delivery.status == DeliveryStatus.delivered
        )

        items_picked_up_query = select(func.sum(Delivery.items_picked_up)).where(
            Delivery.scheduled_date >= period_start.date(),
            Delivery.scheduled_date < period_end.date()
        )

        avg_rating_query = (
            select(func.avg(DeliveryFeedback.overall_rating))
            .join(Delivery)
            .where(
                Delivery.scheduled_date >= period_start.date(),
                Delivery.scheduled_date < period_end.date()
            )
        )

        total = (await db.execute(total_query)).scalar() or 0
        completed = (await db.execute(completed_query)).scalar() or 0
        failed = (await db.execute(failed_query)).scalar() or 0
        items_delivered = (await db.execute(items_delivered_query)).scalar() or 0
        items_picked_up = (await db.execute(items_picked_up_query)).scalar() or 0
        avg_rating = (await db.execute(avg_rating_query)).scalar()

        avg_items = items_delivered / completed if completed > 0 else 0

        delivery_reports.append(HomeDeliveryDeliveryReport(
            period=period_label,
            total_deliveries=total,
            completed_deliveries=completed,
            failed_deliveries=failed,
            total_items_delivered=items_delivered,
            total_items_picked_up=items_picked_up,
            average_items_per_delivery=round(avg_items, 2),
            average_rating=round(avg_rating, 2) if avg_rating else None
        ))

    return HomeDeliveryReportResponse(
        summary=HomeDeliveryReportSummary(**summary),
        patron_reports=[HomeDeliveryPatronReport(**r) for r in patron_reports],
        volunteer_reports=[HomeDeliveryVolunteerReport(**r) for r in volunteer_reports],
        delivery_reports=delivery_reports,
        generated_at=datetime.now(timezone.utc)
    )


@router.get("/volunteer-recognition")
async def get_volunteer_recognition(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get volunteer recognition data (top volunteers, milestones, etc.)."""
    # Top volunteers by hours
    top_by_hours = await db.execute(
        select(DeliveryVolunteer)
        .options(joinedload(DeliveryVolunteer.user))
        .where(DeliveryVolunteer.status == VolunteerStatus.active)
        .order_by(DeliveryVolunteer.total_volunteer_hours.desc())
        .limit(10)
    )
    top_hours = top_by_hours.unique().scalars().all()

    # Top volunteers by deliveries
    top_by_deliveries = await db.execute(
        select(DeliveryVolunteer)
        .options(joinedload(DeliveryVolunteer.user))
        .where(DeliveryVolunteer.status == VolunteerStatus.active)
        .order_by(DeliveryVolunteer.total_deliveries.desc())
        .limit(10)
    )
    top_deliveries = top_by_deliveries.unique().scalars().all()

    # Recent milestones (volunteers who recently crossed hour thresholds)
    milestones = []
    milestone_thresholds = [50, 100, 250, 500, 1000]

    for volunteer in top_hours:
        for threshold in milestone_thresholds:
            if volunteer.total_volunteer_hours >= threshold:
                # Check if they recently crossed this threshold
                hours_result = await db.execute(
                    select(func.sum(VolunteerHourLog.hours))
                    .where(
                        VolunteerHourLog.volunteer_id == volunteer.id,
                        VolunteerHourLog.date >= (date.today() - timedelta(days=30))
                    )
                )
                recent_hours = hours_result.scalar() or 0

                if volunteer.total_volunteer_hours - recent_hours < threshold:
                    milestones.append({
                        "volunteer_id": volunteer.id,
                        "volunteer_name": volunteer.user.full_name if volunteer.user else "Unknown",
                        "milestone": f"{threshold} hours",
                        "total_hours": volunteer.total_volunteer_hours
                    })
                    break

    # Recognition level distribution
    level_counts = await db.execute(
        select(
            DeliveryVolunteer.recognition_level,
            func.count(DeliveryVolunteer.id)
        )
        .where(DeliveryVolunteer.status == VolunteerStatus.active)
        .group_by(DeliveryVolunteer.recognition_level)
    )
    level_distribution = {row[0]: row[1] for row in level_counts.all()}

    return {
        "top_by_hours": [
            {
                "volunteer_id": v.id,
                "name": v.user.full_name if v.user else "Unknown",
                "hours": round(v.total_volunteer_hours, 2),
                "recognition_level": v.recognition_level
            }
            for v in top_hours
        ],
        "top_by_deliveries": [
            {
                "volunteer_id": v.id,
                "name": v.user.full_name if v.user else "Unknown",
                "deliveries": v.total_deliveries,
                "recognition_level": v.recognition_level
            }
            for v in top_deliveries
        ],
        "recent_milestones": milestones,
        "recognition_levels": level_distribution
    }


@router.get("/application-pipeline")
async def get_application_pipeline(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get application pipeline statistics."""
    # Count by status
    status_counts = await db.execute(
        select(
            HomeDeliveryApplication.status,
            func.count(HomeDeliveryApplication.id)
        )
        .group_by(HomeDeliveryApplication.status)
    )
    by_status = {row[0].value: row[1] for row in status_counts.all()}

    # Average processing time (submitted to reviewed)
    processing_time = await db.execute(
        select(
            func.avg(
                func.extract('epoch', HomeDeliveryApplication.reviewed_at) -
                func.extract('epoch', HomeDeliveryApplication.submitted_at)
            ) / 86400  # Convert to days
        )
        .where(HomeDeliveryApplication.reviewed_at.isnot(None))
    )
    avg_processing_days = processing_time.scalar()

    # Weekly trend
    weekly_trend = []
    now = datetime.now(timezone.utc)
    for i in range(8):  # Last 8 weeks
        week_end = now - timedelta(days=i * 7)
        week_start = week_end - timedelta(days=7)

        submitted = await db.execute(
            select(func.count(HomeDeliveryApplication.id))
            .where(
                HomeDeliveryApplication.submitted_at >= week_start,
                HomeDeliveryApplication.submitted_at < week_end
            )
        )

        approved = await db.execute(
            select(func.count(HomeDeliveryApplication.id))
            .where(
                HomeDeliveryApplication.reviewed_at >= week_start,
                HomeDeliveryApplication.reviewed_at < week_end,
                HomeDeliveryApplication.status == HomeDeliveryApplicationStatus.approved
            )
        )

        weekly_trend.append({
            "week": week_start.strftime("%Y-W%W"),
            "submitted": submitted.scalar() or 0,
            "approved": approved.scalar() or 0
        })

    return {
        "by_status": by_status,
        "average_processing_days": round(avg_processing_days, 1) if avg_processing_days else None,
        "weekly_trend": weekly_trend
    }


@router.get("/satisfaction-metrics")
async def get_satisfaction_metrics(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get patron satisfaction metrics."""
    # Overall average ratings
    overall = await db.execute(
        select(
            func.avg(DeliveryFeedback.overall_rating),
            func.avg(DeliveryFeedback.item_satisfaction),
            func.avg(DeliveryFeedback.volunteer_rating),
            func.avg(DeliveryFeedback.timeliness_rating),
            func.count(DeliveryFeedback.id)
        )
    )
    overall_row = overall.one()

    # Would recommend percentage
    recommend_yes = await db.execute(
        select(func.count(DeliveryFeedback.id))
        .where(DeliveryFeedback.would_recommend == True)
    )
    recommend_no = await db.execute(
        select(func.count(DeliveryFeedback.id))
        .where(DeliveryFeedback.would_recommend == False)
    )
    yes_count = recommend_yes.scalar() or 0
    no_count = recommend_no.scalar() or 0
    recommend_rate = yes_count / (yes_count + no_count) * 100 if (yes_count + no_count) > 0 else None

    # Rating distribution
    rating_dist = await db.execute(
        select(
            DeliveryFeedback.overall_rating,
            func.count(DeliveryFeedback.id)
        )
        .group_by(DeliveryFeedback.overall_rating)
    )
    distribution = {row[0]: row[1] for row in rating_dist.all()}

    # Monthly trend
    monthly_trend = []
    now = datetime.now(timezone.utc)
    for i in range(6):
        month_offset = i
        year = now.year
        month = now.month - month_offset
        while month <= 0:
            month += 12
            year -= 1

        period_start = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            period_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            period_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)

        month_avg = await db.execute(
            select(func.avg(DeliveryFeedback.overall_rating))
            .where(
                DeliveryFeedback.submitted_at >= period_start,
                DeliveryFeedback.submitted_at < period_end
            )
        )

        monthly_trend.append({
            "period": f"{year}-{month:02d}",
            "average_rating": round(month_avg.scalar(), 2) if month_avg.scalar() else None
        })

    # Follow-up statistics
    needs_followup = await db.execute(
        select(func.count(DeliveryFeedback.id))
        .where(
            DeliveryFeedback.requires_follow_up == True,
            DeliveryFeedback.follow_up_completed == False
        )
    )

    completed_followup = await db.execute(
        select(func.count(DeliveryFeedback.id))
        .where(DeliveryFeedback.follow_up_completed == True)
    )

    return {
        "overall_ratings": {
            "overall": round(overall_row[0], 2) if overall_row[0] else None,
            "item_satisfaction": round(overall_row[1], 2) if overall_row[1] else None,
            "volunteer_rating": round(overall_row[2], 2) if overall_row[2] else None,
            "timeliness_rating": round(overall_row[3], 2) if overall_row[3] else None,
            "total_responses": overall_row[4]
        },
        "would_recommend_rate": round(recommend_rate, 1) if recommend_rate else None,
        "rating_distribution": distribution,
        "monthly_trend": monthly_trend,
        "follow_up_stats": {
            "pending_follow_up": needs_followup.scalar() or 0,
            "completed_follow_up": completed_followup.scalar() or 0
        }
    }


# ============================================================================
