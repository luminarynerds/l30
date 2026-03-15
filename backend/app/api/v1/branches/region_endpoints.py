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


@router.get("/regions", response_model=RegionResponse, status_code=status.HTTP_201_CREATED)
@router.post("/regions", response_model=RegionResponse, status_code=status.HTTP_201_CREATED)
async def create_region(
    data: RegionCreate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Create a new region. Requires ADMIN role."""
    return await service.create_region(**data.model_dump())


@router.get("/systems/{system_id}/regions", response_model=list[RegionResponse])
async def list_regions(
    system_id: int,
    active_only: bool = Query(True),
    service: BranchService = Depends(get_branch_service),
):
    """List regions for a library system."""
    return await service.list_regions(system_id, active_only=active_only)


@router.get("/regions/{region_id}", response_model=RegionResponse)
async def get_region(
    region_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get a region by ID."""
    region = await service.get_region(region_id)
    if not region:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found"
        )
    return region


@router.patch("/regions/{region_id}", response_model=RegionResponse)
async def update_region(
    region_id: int,
    data: RegionUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Update a region. Requires ADMIN role."""
    region = await service.get_region(region_id)
    if not region:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found"
        )

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(region, key, value)

    await service.db.commit()
    await service.db.refresh(region)
    return region


