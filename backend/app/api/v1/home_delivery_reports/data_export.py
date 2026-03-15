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


@router.post("/export", response_model=ExportResponse)
async def request_export(
    request: ExportRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Request a data export (CSV, JSON, or XLSX)."""
    import uuid

    export_id = str(uuid.uuid4())

    # In production, this would queue a background job
    # For now, return a placeholder response
    return ExportResponse(
        export_id=export_id,
        status="processing",
        download_url=None,
        file_name=f"home_delivery_{request.report_type}_{export_id[:8]}.{request.format}",
        record_count=None,
        created_at=datetime.now(timezone.utc),
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24)
    )


@router.get("/export/{export_id}", response_model=ExportResponse)
async def get_export_status(
    export_id: str,
    staff_user: User = Depends(require_staff),
):
    """Check status of an export request."""
    # In production, this would check the actual export job status
    return ExportResponse(
        export_id=export_id,
        status="completed",
        download_url=f"/api/v1/home-delivery/reports/export/{export_id}/download",
        file_name=f"home_delivery_export_{export_id[:8]}.csv",
        record_count=100,
        created_at=datetime.now(timezone.utc) - timedelta(minutes=5),
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24)
    )


@router.get("/export/{export_id}/download")
async def download_export(
    export_id: str,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Download an exported file."""
    from fastapi.responses import StreamingResponse
    import io
    import csv

    # Generate CSV data for demonstration
    # In production, this would retrieve the pre-generated file

    output = io.StringIO()
    writer = csv.writer(output)

    # Get recent deliveries for export
    result = await db.execute(
        select(Delivery)
        .options(joinedload(Delivery.enrollment).joinedload(HomeDeliveryEnrollment.patron))
        .order_by(Delivery.scheduled_date.desc())
        .limit(100)
    )
    deliveries = result.unique().scalars().all()

    # Write header
    writer.writerow([
        "Delivery ID", "Patron Name", "Scheduled Date", "Status",
        "Items Count", "Items Delivered", "Delivery Address"
    ])

    # Write data
    for d in deliveries:
        patron_name = d.enrollment.patron.full_name if d.enrollment and d.enrollment.patron else "Unknown"
        writer.writerow([
            d.id,
            patron_name,
            d.scheduled_date,
            d.status.value,
            d.items_count or 0,
            d.items_delivered or 0,
            d.delivery_address
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=deliveries_export_{export_id[:8]}.csv"
        }
    )
