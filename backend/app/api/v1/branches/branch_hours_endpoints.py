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


@router.get("/{branch_id}/hours", response_model=list[BranchHoursResponse])
async def get_branch_hours(
    branch_id: int,
    effective_date: date | None = Query(None, description="Get hours effective on this date"),
    service: BranchService = Depends(get_branch_service),
):
    """Get branch hours."""
    return await service.get_branch_hours(branch_id, effective_date)


@router.get("/{branch_id}/hours/{day_of_week}", response_model=BranchHoursResponse)
@router.put("/{branch_id}/hours/{day_of_week}", response_model=BranchHoursResponse)
async def set_branch_hours(
    branch_id: int,
    day_of_week: DayOfWeek,
    data: BranchHoursUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Set hours for a specific day. Requires ADMIN role."""
    return await service.set_branch_hours(
        branch_id,
        day_of_week,
        **data.model_dump(exclude_unset=True)
    )


