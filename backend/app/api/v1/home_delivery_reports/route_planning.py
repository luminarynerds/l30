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


@router.get("/route-suggestions", response_model=RouteSuggestionsResponse)
async def get_route_suggestions(
    target_date: date = Query(..., description="Date to plan routes for"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get AI-suggested route groupings for a date."""
    suggestions = await ClusteringService.suggest_routes_for_date(
        db=db,
        target_date=target_date,
        max_routes=5
    )

    # Count unassigned deliveries
    unassigned_query = select(func.count(Delivery.id)).where(
        Delivery.scheduled_date == target_date,
        Delivery.status == DeliveryStatus.scheduled,
        Delivery.route_id.is_(None)
    )
    unassigned = (await db.execute(unassigned_query)).scalar() or 0

    return RouteSuggestionsResponse(
        date=target_date,
        suggestions=[RouteSuggestion(**s) for s in suggestions],
        unassigned_delivery_count=unassigned
    )


