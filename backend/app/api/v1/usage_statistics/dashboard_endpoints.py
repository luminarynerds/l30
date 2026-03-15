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



@router.get("/dashboard", response_model=UsageStatisticsDashboard)
@limiter.limit("20/hour")
async def get_statistics_dashboard(
    request: Request,
    period_start: date = Query(..., description="Start date of period"),
    period_end: date = Query(..., description="End date of period"),
    period_type: PeriodType = Query(PeriodType.MONTHLY, description="Period type"),
    branch_location: Optional[str] = Query(None, description="Branch filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get comprehensive usage statistics dashboard.

    Returns all statistics summaries for a given period including:
    - Circulation statistics
    - Collection statistics
    - Patron statistics
    - Program statistics
    - Computer usage
    - Reference transactions
    - Visit counts

    Rate Limit: 20 requests per hour (expensive aggregation queries)
    """
    service = UsageStatisticsService(db)
    return await service.get_dashboard(
        period_start, period_end, period_type.value, branch_location
    )


