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



@router.get("/reference/summary", response_model=ReferenceStatisticsSummary)
async def get_reference_summary(
    period_start: date = Query(...),
    period_end: date = Query(...),
    period_type: PeriodType = Query(PeriodType.MONTHLY),
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get reference statistics summary."""
    service = UsageStatisticsService(db)
    return await service.get_reference_summary(
        period_start, period_end, period_type.value, branch_location
    )


@router.post("/reference/questions", response_model=ReferenceQuestionResponse, status_code=status.HTTP_201_CREATED)
async def log_reference_question(
    data: ReferenceQuestionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Log a reference question for statistics tracking."""
    question = ReferenceQuestion(
        asked_at=data.asked_at or datetime.now(timezone.utc),
        branch_location=data.branch_location,
        question_type=data.question_type,
        contact_method=data.contact_method,
        duration_minutes=data.duration_minutes,
        patron_type=data.patron_type,
        subject_area=data.subject_area,
        was_referred=data.was_referred,
        referred_to=data.referred_to,
        answered_by_id=current_user.id,
        notes=data.notes,
    )
    db.add(question)
    await db.commit()
    await db.refresh(question)
    return question


@router.get("/reference/questions", response_model=List[ReferenceQuestionResponse])
async def list_reference_questions(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    branch_location: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """List logged reference questions."""
    query = select(ReferenceQuestion)

    if start_date:
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        query = query.where(ReferenceQuestion.asked_at >= start_dt)

    if end_date:
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)
        query = query.where(ReferenceQuestion.asked_at <= end_dt)

    if branch_location:
        query = query.where(ReferenceQuestion.branch_location == branch_location)

    query = query.order_by(ReferenceQuestion.asked_at.desc()).offset(offset).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


