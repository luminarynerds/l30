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


@router.get("/{branch_id}/items", response_model=BranchItemCopyResponse)
@router.post("/{branch_id}/items", response_model=BranchItemCopyResponse)
async def assign_item_to_branch(
    branch_id: int,
    data: BranchItemCopyCreate,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: BranchService = Depends(get_branch_service),
):
    """Assign an item to a branch. Requires STAFF role."""
    return await service.assign_item_to_branch(
        item_copy_id=data.item_copy_id,
        branch_id=branch_id,
        is_floating=data.is_floating,
        float_scope=data.float_scope,
        shelving_location=data.shelving_location,
    )


@router.get("/{branch_id}/inventory", response_model=list[BranchItemCopyResponse])
async def get_branch_inventory(
    branch_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get all items currently at a branch."""
    return await service.get_branch_inventory(branch_id)


@router.get("/{branch_id}/items-away")
async def get_items_away_from_home(
    branch_id: int,
    service: BranchService = Depends(get_branch_service),
):
    """Get items belonging to this branch but currently elsewhere."""
    return await service.get_items_away_from_home(branch_id)


