"""
API routes for multi-branch management.

Provides endpoints for:
- Library system management
- Region management
- Branch management
- Branch hours and closures
- Branch settings
- Transit requests and shipments
- Branch-level reporting
"""

from datetime import date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.authorization import require_role
from ....models.user import User, UserRole
from ....models.multi_branch import (
    BranchStatus,
    BranchType,
    DayOfWeek,
    TransitPriority,
    TransitReason,
    TransitStatus,
)
from ....schemas.multi_branch import (
    # Library System
    LibrarySystemCreate,
    LibrarySystemUpdate,
    LibrarySystemResponse,
    SystemSettingsUpdate,
    SystemSettingsResponse,
    # Region
    RegionCreate,
    RegionUpdate,
    RegionResponse,
    # Branch
    BranchCreate,
    BranchUpdate,
    BranchResponse,
    BranchDetailResponse,
    BranchHoursCreate,
    BranchHoursUpdate,
    BranchHoursResponse,
    BranchClosureCreate,
    BranchClosureResponse,
    CloseTodayRequest,
    ClosureStatusResponse,
    ClosureCompletionStatus,
    UpdateExternalServicesRequest,
    NotifyPartnersRequest,
    ScheduleReopeningRequest,
    PatronWithHolds,
    AffectedEvent,
    StaffMember,
    BranchSettingsUpdate,
    BranchSettingsResponse,
    # Transit
    TransitRequestCreate,
    TransitRequestResponse,
    TransitRequestDetailResponse,
    TransitShipmentCreate,
    TransitShipmentResponse,
    TransitShipmentDetailResponse,
    TransitShipmentItemResponse,
    TransitStatisticsResponse,
    # Statistics
    BranchStatisticsResponse,
    SystemStatisticsResponse,
    BranchComparisonResponse,
    # Item assignment
    BranchItemCopyCreate,
    BranchItemCopyResponse,
)
from ....services.branch_service import BranchService
from ....services.transit_service import TransitService
from ....services.branch_reporting_service import BranchReportingService
from ....services.closure_management_service import ClosureManagementService



router = APIRouter()


@router.get("/{branch_id}/statistics", response_model=BranchStatisticsResponse)
async def get_branch_statistics(
    branch_id: int,
    period_start: date,
    period_end: date,
    service: BranchReportingService = Depends(get_reporting_service),
):
    """Get or generate statistics for a branch."""
    return await service.generate_branch_statistics(
        branch_id, period_start, period_end
    )


@router.get("/systems/{system_id}/statistics", response_model=SystemStatisticsResponse)
async def get_system_statistics(
    system_id: int,
    period_start: date,
    period_end: date,
    service: BranchReportingService = Depends(get_reporting_service),
):
    """Get aggregated statistics for a library system."""
    return await service.get_system_statistics(
        system_id, period_start, period_end
    )


@router.get("/systems/{system_id}/comparison", response_model=list[BranchComparisonResponse])
async def get_branch_comparison(
    system_id: int,
    period_start: date,
    period_end: date,
    service: BranchReportingService = Depends(get_reporting_service),
):
    """Get comparative statistics across branches in a system."""
    return await service.get_branch_comparison(
        system_id, period_start, period_end
    )


@router.get("/systems/{system_id}/circulation-trend")
async def get_circulation_trend(
    system_id: int,
    months: int = Query(12, ge=1, le=36),
    service: BranchReportingService = Depends(get_reporting_service),
):
    """Get circulation trend for a library system."""
    return await service.get_circulation_trend(
        library_system_id=system_id,
        months=months,
    )


@router.get("/{branch_id}/circulation-trend")
async def get_branch_circulation_trend(
    branch_id: int,
    months: int = Query(12, ge=1, le=36),
    service: BranchReportingService = Depends(get_reporting_service),
):
    """Get circulation trend for a branch."""
    return await service.get_circulation_trend(
        branch_id=branch_id,
        months=months,
    )


