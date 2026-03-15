"""
Usage Statistics API for IMLS/PLA Reporting.

Provides endpoints for:
- Circulation, collection, patron, program statistics
- Computer usage, reference questions, visits tracking
- Trend analysis (month-over-month, year-over-year)
- Peer comparison data management
- Report export (CSV, Excel, PDF) with HTTP 206 Partial Content support
- IMLS Survey data generation
"""

import logging
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....utils.range_response import create_range_response

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.usage_statistics import (
    CirculationStatistics, CollectionStatistics, ComputerUsageStatistics,
    PatronStatistics, PeerComparisonData, PeerComparisonLibrary,
    ProgramStatistics, ReferenceQuestion, ReferenceStatistics,
    StatisticalReport, ReportStatus, UsageStatisticsSettings,
    VisitCount, VisitStatistics,
)
from ....models.user import User
from ....schemas.usage_statistics import (
    CirculationStatisticsCreate, CirculationStatisticsResponse,
    CirculationStatisticsSummary, CollectionStatisticsCreate,
    CollectionStatisticsResponse, CollectionStatisticsSummary,
    ComputerUsageStatisticsCreate, ComputerUsageStatisticsResponse,
    ComputerUsageSummary, ExportFormat, IMLSSurveyData,
    MonthOverMonthTrend, PatronStatisticsCreate, PatronStatisticsResponse,
    PatronStatisticsSummary, PeerComparisonDataCreate,
    PeerComparisonDataResponse, PeerComparisonReport, PeerComparisonResult,
    PeerLibraryCreate, PeerLibraryResponse, PeerLibraryUpdate,
    PeriodType, ProgramStatisticsCreate, ProgramStatisticsResponse,
    ProgramStatisticsSummary, ReferenceQuestionCreate,
    ReferenceQuestionResponse, ReferenceStatisticsCreate,
    ReferenceStatisticsResponse, ReferenceStatisticsSummary,
    StatisticalReportCreate, StatisticalReportResponse,
    StatisticsExportRequest, UsageStatisticsDashboard,
    UsageStatisticsSettingsCreate, UsageStatisticsSettingsResponse,
    UsageStatisticsSettingsUpdate, VisitCountCreate, VisitCountResponse,
    VisitCountUpdate, VisitStatisticsCreate, VisitStatisticsResponse,
    VisitStatisticsSummary, YearOverYearTrend,
)
from ....services.usage_statistics_service import UsageStatisticsService
from ....services.statistics_export_service import StatisticsExportService
from ..auth import get_current_user
from ..dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)


router = APIRouter()



@router.get("/visits/summary", response_model=VisitStatisticsSummary)
async def get_visit_summary(
    period_start: date = Query(...),
    period_end: date = Query(...),
    period_type: PeriodType = Query(PeriodType.MONTHLY),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get visit statistics summary."""
    service = UsageStatisticsService(db)
    return await service.get_visit_summary(
        period_start, period_end, period_type.value, branch_location
    )


@router.get("/visits/count", response_model=VisitCountResponse, status_code=status.HTTP_201_CREATED)
@router.post("/visits/count", response_model=VisitCountResponse, status_code=status.HTTP_201_CREATED)
async def record_visit_count(
    data: VisitCountCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Record daily visit/door count."""
    # Check for existing record
    existing_result = await db.execute(
        select(VisitCount).where(
            VisitCount.count_date == data.count_date,
            VisitCount.branch_location == data.branch_location,
        )
    )
    existing = existing_result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Visit count already exists for {data.count_date}. Use PATCH to update.",
        )

    # Calculate adjusted count if adjustment factor provided
    adjusted_count = None
    if data.adjustment_factor:
        adjusted_count = int(data.door_count * data.adjustment_factor)

    visit_count = VisitCount(
        count_date=data.count_date,
        branch_location=data.branch_location,
        door_count=data.door_count,
        count_source=data.count_source,
        counts_by_hour=data.counts_by_hour,
        adjustment_factor=data.adjustment_factor,
        adjusted_count=adjusted_count,
        weather_notes=data.weather_notes,
        special_circumstances=data.special_circumstances,
        recorded_by_id=current_user.id,
    )
    db.add(visit_count)
    await db.commit()
    await db.refresh(visit_count)
    return visit_count


@router.get("/visits/count/{count_date}", response_model=VisitCountResponse)
@router.patch("/visits/count/{count_date}", response_model=VisitCountResponse)
async def update_visit_count(
    count_date: date,
    data: VisitCountUpdate,
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update an existing visit count."""
    result = await db.execute(
        select(VisitCount).where(
            VisitCount.count_date == count_date,
            VisitCount.branch_location == branch_location,
        )
    )
    visit_count = result.scalar_one_or_none()

    if not visit_count:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit count not found")

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(visit_count, field, value)

    # Recalculate adjusted count
    if visit_count.adjustment_factor:
        visit_count.adjusted_count = int(visit_count.door_count * float(visit_count.adjustment_factor))

    await db.commit()
    await db.refresh(visit_count)
    return visit_count


@router.get("/visits/counts", response_model=List[VisitCountResponse])
async def list_visit_counts(
    start_date: date = Query(...),
    end_date: date = Query(...),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """List daily visit counts for a date range."""
    query = select(VisitCount).where(
        VisitCount.count_date >= start_date,
        VisitCount.count_date <= end_date,
    )

    if branch_location:
        query = query.where(VisitCount.branch_location == branch_location)

    query = query.order_by(VisitCount.count_date.desc())

    result = await db.execute(query)
    return result.scalars().all()


