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


@router.post("/systems", response_model=LibrarySystemResponse, status_code=status.HTTP_201_CREATED)
async def create_library_system(
    data: LibrarySystemCreate,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Create a new library system. Requires SUPER_ADMIN role."""
    # Check if code already exists
    existing = await service.get_library_system_by_code(data.code)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Library system with code '{data.code}' already exists"
        )

    return await service.create_library_system(**data.model_dump())


@router.get("/systems", response_model=list[LibrarySystemResponse])
async def list_library_systems(
    active_only: bool = Query(True, description="Only return active systems"),
    service: BranchService = Depends(get_branch_service),
):
    """List all library systems."""
    return await service.list_library_systems(active_only=active_only)


@router.get("/systems/{system_id}", response_model=LibrarySystemResponse)
async def get_library_system(
    system_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get a library system by ID."""
    system = await service.get_library_system(system_id)
    if not system:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Library system not found"
        )
    return system


@router.patch("/systems/{system_id}", response_model=LibrarySystemResponse)
async def update_library_system(
    system_id: int,
    data: LibrarySystemUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Update a library system. Requires ADMIN role."""
    system = await service.update_library_system(
        system_id,
        **data.model_dump(exclude_unset=True)
    )
    if not system:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Library system not found"
        )
    return system


@router.get("/systems/{system_id}/settings", response_model=SystemSettingsResponse)
async def get_system_settings(
    system_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get system settings."""
    system = await service.get_library_system(system_id)
    if not system:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Library system not found"
        )
    return system.system_settings


@router.patch("/systems/{system_id}/settings", response_model=SystemSettingsResponse)
async def update_system_settings(
    system_id: int,
    data: SystemSettingsUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Update system settings. Requires ADMIN role."""
    system = await service.get_library_system(system_id)
    if not system or not system.system_settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Library system not found"
        )

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(system.system_settings, key, value)

    await service.db.commit()
    await service.db.refresh(system.system_settings)
    return system.system_settings


