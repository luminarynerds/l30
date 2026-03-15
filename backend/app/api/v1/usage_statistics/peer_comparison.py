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



@router.get("/peers", response_model=List[PeerLibraryResponse])
async def list_peer_libraries(
    include_inactive: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """List peer libraries for comparison."""
    query = select(PeerComparisonLibrary)
    if not include_inactive:
        query = query.where(PeerComparisonLibrary.is_active == True)
    query = query.order_by(PeerComparisonLibrary.library_name)

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/peers", response_model=PeerLibraryResponse, status_code=status.HTTP_201_CREATED)
async def create_peer_library(
    data: PeerLibraryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Add a peer library for comparison."""
    library = PeerComparisonLibrary(
        library_name=data.library_name,
        library_id=data.library_id,
        state=data.state,
        city=data.city,
        population_served=data.population_served,
        total_operating_expenditure=data.total_operating_expenditure,
        total_staff_fte=data.total_staff_fte,
        collection_size=data.collection_size,
        service_area_sq_miles=data.service_area_sq_miles,
        is_our_library=data.is_our_library,
        notes=data.notes,
        added_by_id=current_user.id,
    )
    db.add(library)
    await db.commit()
    await db.refresh(library)
    return library


@router.patch("/peers/{peer_id}", response_model=PeerLibraryResponse)
async def update_peer_library(
    peer_id: int,
    data: PeerLibraryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Update a peer library."""
    library = await get_or_404(db, PeerComparisonLibrary, peer_id, "Peer library not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(library, field, value)

    await db.commit()
    await db.refresh(library)
    return library


@router.get("/peers/{peer_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/peers/{peer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_peer_library(
    peer_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete a peer library (soft delete - sets inactive)."""
    library = await get_or_404(db, PeerComparisonLibrary, peer_id, "Peer library not found")

    library.is_active = False
    await db.commit()


@router.get("/peers/{peer_id}/data", response_model=PeerComparisonDataResponse, status_code=status.HTTP_201_CREATED)
@router.post("/peers/{peer_id}/data", response_model=PeerComparisonDataResponse, status_code=status.HTTP_201_CREATED)
async def add_peer_comparison_data(
    peer_id: int,
    data: PeerComparisonDataCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Add annual statistics data for a peer library."""
    # Verify library exists
    await get_or_404(db, PeerComparisonLibrary, peer_id, "Peer library not found")

    # Check for existing data for this year
    existing_result = await db.execute(
        select(PeerComparisonData).where(
            PeerComparisonData.peer_library_id == peer_id,
            PeerComparisonData.data_year == data.data_year,
        )
    )
    if existing_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Data already exists for {data.data_year}. Use PATCH to update.",
        )

    comparison_data = PeerComparisonData(
        peer_library_id=peer_id,
        data_year=data.data_year,
        data_source=data.data_source,
        total_circulation=data.total_circulation,
        total_visits=data.total_visits,
        registered_borrowers=data.registered_borrowers,
        total_programs=data.total_programs,
        total_program_attendance=data.total_program_attendance,
        reference_transactions=data.reference_transactions,
        computer_uses=data.computer_uses,
        print_collection=data.print_collection,
        electronic_collection=data.electronic_collection,
        audio_collection=data.audio_collection,
        video_collection=data.video_collection,
        total_operating_revenue=data.total_operating_revenue,
        total_operating_expenditure=data.total_operating_expenditure,
        collection_expenditure=data.collection_expenditure,
        staff_expenditure=data.staff_expenditure,
        total_staff_fte=data.total_staff_fte,
        librarian_fte=data.librarian_fte,
        circulation_per_capita=data.circulation_per_capita,
        visits_per_capita=data.visits_per_capita,
        expenditure_per_capita=data.expenditure_per_capita,
        additional_metrics=data.additional_metrics,
        notes=data.notes,
        imported_by_id=current_user.id,
    )
    db.add(comparison_data)
    await db.commit()
    await db.refresh(comparison_data)
    return comparison_data


@router.get("/peers/comparison/{data_year}", response_model=List[PeerComparisonResult])
async def get_peer_comparison(
    data_year: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get peer comparison analysis for a given year."""
    service = UsageStatisticsService(db)
    return await service.get_peer_comparison(data_year)


