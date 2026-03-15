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


@router.post("", response_model=BranchResponse, status_code=status.HTTP_201_CREATED)
async def create_branch(
    data: BranchCreate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Create a new branch. Requires ADMIN role."""
    # Check if code already exists in system
    existing = await service.get_branch_by_code(data.library_system_id, data.code)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Branch with code '{data.code}' already exists in this system"
        )

    return await service.create_branch(**data.model_dump())


@router.get("", response_model=list[BranchResponse])
async def list_branches(
    library_system_id: int | None = Query(None, description="Filter by library system"),
    region_id: int | None = Query(None, description="Filter by region"),
    branch_type: BranchType | None = Query(None, description="Filter by branch type"),
    status: BranchStatus | None = Query(None, description="Filter by status"),
    active_only: bool = Query(True, description="Only return active branches"),
    service: BranchService = Depends(get_branch_service),
):
    """List branches with optional filters."""
    return await service.list_branches(
        library_system_id=library_system_id,
        region_id=region_id,
        branch_type=branch_type,
        status=status,
        active_only=active_only,
    )


@router.get("/{branch_id}", response_model=BranchDetailResponse)
async def get_branch(
    branch_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get a branch by ID with hours and settings."""
    branch = await service.get_branch(branch_id)
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found"
        )
    return branch


@router.patch("/{branch_id}", response_model=BranchResponse)
async def update_branch(
    branch_id: int,
    data: BranchUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Update a branch. Requires ADMIN role."""
    branch = await service.update_branch(
        branch_id,
        **data.model_dump(exclude_unset=True)
    )
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found"
        )
    return branch


@router.get("/{branch_id}/is-open")
async def check_branch_open(
    branch_id: int,
    check_time: datetime | None = Query(None, description="Time to check (defaults to now)"),
    service: BranchService = Depends(get_branch_service),
):
    """Check if a branch is currently open."""
    is_open, reason = await service.is_branch_open(branch_id, check_time)
    return {
        "branch_id": branch_id,
        "is_open": is_open,
        "reason": reason,
        "checked_at": check_time or datetime.now(),
    }


