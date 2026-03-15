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


@router.get("/{branch_id}/settings", response_model=BranchSettingsResponse)
async def get_branch_settings(
    branch_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get branch settings."""
    branch = await service.get_branch(branch_id)
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found"
        )
    return branch.settings


@router.patch("/{branch_id}/settings", response_model=BranchSettingsResponse)
async def update_branch_settings(
    branch_id: int,
    data: BranchSettingsUpdate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: BranchService = Depends(get_branch_service),
):
    """Update branch settings. Requires ADMIN role."""
    branch = await service.get_branch(branch_id)
    if not branch or not branch.settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found"
        )

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(branch.settings, key, value)

    await service.db.commit()
    await service.db.refresh(branch.settings)
    return branch.settings


