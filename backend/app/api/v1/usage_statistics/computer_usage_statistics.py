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



@router.get("/computer/summary", response_model=ComputerUsageSummary)
async def get_computer_usage_summary(
    period_start: date = Query(...),
    period_end: date = Query(...),
    period_type: PeriodType = Query(PeriodType.MONTHLY),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get computer usage statistics summary."""
    service = UsageStatisticsService(db)
    return await service.get_computer_usage_summary(
        period_start, period_end, period_type.value, branch_location
    )


@router.post("/computer", response_model=ComputerUsageStatisticsResponse, status_code=status.HTTP_201_CREATED)
async def create_computer_usage_statistics(
    data: ComputerUsageStatisticsCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Manually create computer usage statistics for a period."""
    stats = ComputerUsageStatistics(
        period_start=data.period_start,
        period_end=data.period_end,
        period_type=data.period_type.value,
        branch_location=data.branch_location,
        total_sessions=data.total_sessions,
        unique_users=data.unique_users,
        total_hours_used=data.total_hours_used,
        avg_session_length_minutes=data.avg_session_length_minutes,
        sessions_by_hour_of_day=data.sessions_by_hour_of_day,
        sessions_by_day_of_week=data.sessions_by_day_of_week,
        wifi_sessions=data.wifi_sessions,
        wifi_unique_devices=data.wifi_unique_devices,
        print_jobs=data.print_jobs,
        pages_printed=data.pages_printed,
        generated_by_id=current_user.id,
    )
    db.add(stats)
    await db.commit()
    await db.refresh(stats)
    return stats


