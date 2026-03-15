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



@router.get("/trends/month-over-month", response_model=List[MonthOverMonthTrend])
async def get_month_over_month_trends(
    metric: str = Query(..., description="Metric name (checkouts, visits, registrations, programs, attendance, reference)"),
    months: int = Query(12, ge=3, le=36),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get month-over-month trends for a metric.

    Supported metrics: checkouts, visits, registrations, programs, attendance, reference
    """
    valid_metrics = ["checkouts", "visits", "registrations", "programs", "attendance", "reference"]
    if metric not in valid_metrics:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid metric. Must be one of: {', '.join(valid_metrics)}",
        )

    service = UsageStatisticsService(db)
    return await service.get_month_over_month_trends(metric, months, branch_location)


@router.get("/trends/year-over-year", response_model=List[YearOverYearTrend])
async def get_year_over_year_trends(
    metric: str = Query(...),
    years: int = Query(3, ge=2, le=10),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get year-over-year trends for a metric.

    Supported metrics: checkouts, visits, registrations, programs, attendance, reference
    """
    valid_metrics = ["checkouts", "visits", "registrations", "programs", "attendance", "reference"]
    if metric not in valid_metrics:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid metric. Must be one of: {', '.join(valid_metrics)}",
        )

    service = UsageStatisticsService(db)
    return await service.get_year_over_year_trends(metric, years, branch_location)


