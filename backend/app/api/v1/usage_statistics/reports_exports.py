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



@router.post("/export", response_model=StatisticalReportResponse)
@limiter.limit("10/hour")
async def export_statistics(
    request: Request,
    export_request: StatisticsExportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Export statistics to file (CSV, Excel, or PDF).

    Rate Limit: 10 requests per hour (resource-intensive operation)
    """
    service = StatisticsExportService(db)
    return await service.export_statistics(export_request, current_user.id)


@router.get("/reports", response_model=List[StatisticalReportResponse])
async def list_reports(
    report_type: Optional[str] = Query(None),
    status: Optional[ReportStatus] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """List generated statistical reports."""
    query = select(StatisticalReport)

    if report_type:
        query = query.where(StatisticalReport.report_type == report_type)
    if status:
        query = query.where(StatisticalReport.status == status)

    query = query.order_by(StatisticalReport.generated_at.desc()).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/reports/{report_id}", response_model=StatisticalReportResponse)
async def get_report(
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get a specific statistical report."""
    report = await get_or_404(db, StatisticalReport, report_id, "Report not found")

    return report


@router.get("/reports/{report_id}/download")
async def download_report(
    report_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Download a generated report file.

    Supports HTTP 206 Partial Content for resumable downloads:
    - Use Range header to request specific byte ranges
    - Example: Range: bytes=0-1023 (first 1KB)
    - Example: Range: bytes=1024- (from 1KB to end)

    Returns:
    - 200 OK: Full file content (no Range header)
    - 206 Partial Content: Requested byte range(s)
    - 304 Not Modified: If ETag matches (cache hit)
    - 416 Range Not Satisfiable: Invalid range requested
    """
    report = await get_or_404(db, StatisticalReport, report_id, "Report not found")

    if report.status != ReportStatus.COMPLETED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Report status is {report.status}")

    if not report.file_path:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Report file not available")

    # Only update download count on initial request (not range requests)
    range_header = request.headers.get("range")
    if not range_header:
        report.download_count += 1
        report.last_downloaded_at = datetime.now(timezone.utc)
        await db.commit()

    # Determine media type
    media_types = {
        "csv": "text/csv",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "pdf": "application/pdf",
    }
    media_type = media_types.get(report.file_format, "application/octet-stream")

    # Return range-aware response with streaming support
    return await create_range_response(
        request=request,
        file_path=report.file_path,
        media_type=media_type,
        filename=f"{report.report_name}.{report.file_format}",
        include_etag=True
    )


@router.post("/imls-survey/{fiscal_year}", response_model=StatisticalReportResponse)
@limiter.limit("5/hour")
async def generate_imls_survey(
    request: Request,
    fiscal_year: int,
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """
    Generate IMLS Public Libraries Survey formatted data.

    Rate Limit: 5 requests per hour (comprehensive data aggregation)
    """
    service = StatisticsExportService(db)
    return await service.export_imls_survey(fiscal_year, branch_location, current_user.id)


@router.get("/imls-survey/{fiscal_year}/data", response_model=IMLSSurveyData)
async def get_imls_survey_data(
    fiscal_year: int,
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get IMLS survey data without generating a report file."""
    service = UsageStatisticsService(db)
    return await service.generate_imls_survey_data(fiscal_year, branch_location)


