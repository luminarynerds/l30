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



@router.get("/settings", response_model=List[UsageStatisticsSettingsResponse])
async def list_settings(
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """List usage statistics settings."""
    query = select(UsageStatisticsSettings).where(
        UsageStatisticsSettings.is_active == True
    )
    if branch_location:
        query = query.where(UsageStatisticsSettings.branch_location == branch_location)

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/settings", response_model=UsageStatisticsSettingsResponse, status_code=status.HTTP_201_CREATED)
async def create_settings(
    data: UsageStatisticsSettingsCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Create usage statistics settings."""
    settings = UsageStatisticsSettings(
        branch_location=data.branch_location,
        auto_generate_daily=data.auto_generate_daily,
        auto_generate_weekly=data.auto_generate_weekly,
        auto_generate_monthly=data.auto_generate_monthly,
        auto_generate_yearly=data.auto_generate_yearly,
        fiscal_year_start_month=data.fiscal_year_start_month,
        legal_service_area_population=data.legal_service_area_population,
        population_data_year=data.population_data_year,
        door_counter_enabled=data.door_counter_enabled,
        door_counter_adjustment_factor=data.door_counter_adjustment_factor,
        reference_sampling_enabled=data.reference_sampling_enabled,
        reference_sample_weeks=data.reference_sample_weeks,
        reference_extrapolation_factor=data.reference_extrapolation_factor,
        imls_library_id=data.imls_library_id,
        state_library_id=data.state_library_id,
        created_by_id=current_user.id,
    )
    db.add(settings)
    await db.commit()
    await db.refresh(settings)
    return settings


@router.get("/settings/{settings_id}", response_model=UsageStatisticsSettingsResponse)
@router.patch("/settings/{settings_id}", response_model=UsageStatisticsSettingsResponse)
async def update_settings(
    settings_id: int,
    data: UsageStatisticsSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Update usage statistics settings."""
    settings = await get_or_404(db, UsageStatisticsSettings, settings_id, "Settings not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(settings, field, value)

    await db.commit()
    await db.refresh(settings)
    return settings


@router.get("/circulation", response_model=CirculationStatisticsSummary)
async def get_circulation(
    period_start: date = Query(..., description="Start date of period"),
    period_end: date = Query(..., description="End date of period"),
    period_type: PeriodType = Query(PeriodType.MONTHLY, description="Period type"),
    branch_location: Optional[str] = Query(None, description="Branch filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get circulation statistics summary for a period."""
    service = UsageStatisticsService(db)
    return await service.get_circulation_summary(
        period_start, period_end, period_type.value, branch_location
    )



@router.get("/collection", response_model=CollectionStatisticsSummary)
async def get_collection(
    snapshot_date: Optional[date] = Query(None, description="Snapshot date (defaults to latest)"),
    branch_location: Optional[str] = Query(None, description="Branch filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get collection statistics summary."""
    service = UsageStatisticsService(db)
    return await service.get_collection_summary(snapshot_date, branch_location)



@router.get("/computer", response_model=ComputerUsageSummary)
async def get_computer(
    period_start: date = Query(..., description="Start date of period"),
    period_end: date = Query(..., description="End date of period"),
    period_type: PeriodType = Query(PeriodType.MONTHLY, description="Period type"),
    branch_location: Optional[str] = Query(None, description="Branch filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get computer usage statistics summary for a period."""
    service = UsageStatisticsService(db)
    return await service.get_computer_usage_summary(
        period_start, period_end, period_type.value, branch_location
    )



@router.get("/imls-survey/{fiscal_year}", response_model=IMLSSurveyData)
async def get_imls_survey__fiscal_year_(
    fiscal_year: int,
    branch_location: Optional[str] = Query(None, description="Branch filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get IMLS survey data for a fiscal year."""
    service = UsageStatisticsService(db)
    return await service.generate_imls_survey_data(fiscal_year, branch_location)

