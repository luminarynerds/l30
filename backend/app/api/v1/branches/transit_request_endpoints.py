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


@router.post("/transit/requests", response_model=TransitRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_transit_request(
    data: TransitRequestCreate,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Create a transit request. Requires STAFF role."""
    return await service.create_transit_request(
        requested_by_id=current_user.id,
        **data.model_dump()
    )


@router.get("/transit/requests", response_model=list[TransitRequestDetailResponse])
async def list_transit_requests(
    from_branch_id: int | None = Query(None),
    to_branch_id: int | None = Query(None),
    status: TransitStatus | None = Query(None),
    priority: TransitPriority | None = Query(None),
    reason: TransitReason | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    service: TransitService = Depends(get_transit_service),
):
    """List transit requests with filters."""
    return await service.list_transit_requests(
        from_branch_id=from_branch_id,
        to_branch_id=to_branch_id,
        status=status,
        priority=priority,
        reason=reason,
        limit=limit,
        offset=offset,
    )


@router.get("/transit/requests/{request_id}", response_model=TransitRequestDetailResponse)
async def get_transit_request(
    request_id: int,
    service: TransitService = Depends(get_transit_service),
):
    """Get a transit request by ID."""
    request = await service.get_transit_request(request_id)
    if not request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transit request not found"
        )
    return request


@router.get("/transit/requests/{request_id}/approve", response_model=TransitRequestResponse)
@router.post("/transit/requests/{request_id}/approve", response_model=TransitRequestResponse)
async def approve_transit_request(
    request_id: int,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Approve a transit request. Requires STAFF role."""
    try:
        return await service.approve_transit_request(request_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/transit/requests/{request_id}/pickup", response_model=TransitRequestResponse)
@router.post("/transit/requests/{request_id}/pickup", response_model=TransitRequestResponse)
async def mark_item_picked_up(
    request_id: int,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Mark an item as picked up. Requires STAFF role."""
    try:
        return await service.mark_item_picked_up(request_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/transit/requests/{request_id}/receive", response_model=TransitRequestResponse)
@router.post("/transit/requests/{request_id}/receive", response_model=TransitRequestResponse)
async def receive_transit_item(
    request_id: int,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Receive a transit item. Requires STAFF role."""
    try:
        return await service.receive_transit_item(request_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/transit/requests/{request_id}/cancel", response_model=TransitRequestResponse)
@router.post("/transit/requests/{request_id}/cancel", response_model=TransitRequestResponse)
async def cancel_transit_request(
    request_id: int,
    reason: str | None = Query(None),
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Cancel a transit request. Requires STAFF role."""
    try:
        return await service.cancel_transit_request(request_id, current_user.id, reason)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


