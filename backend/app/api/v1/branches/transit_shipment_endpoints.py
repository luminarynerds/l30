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


@router.post("/transit/shipments", response_model=TransitShipmentResponse, status_code=status.HTTP_201_CREATED)
async def create_shipment(
    data: TransitShipmentCreate,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Create a transit shipment. Requires STAFF role."""
    return await service.create_shipment(
        created_by_id=current_user.id,
        **data.model_dump()
    )


@router.get("/transit/shipments", response_model=list[TransitShipmentResponse])
async def list_shipments(
    from_branch_id: int | None = Query(None),
    to_branch_id: int | None = Query(None),
    shipped: bool | None = Query(None),
    received: bool | None = Query(None),
    from_date: date | None = Query(None),
    to_date: date | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    service: TransitService = Depends(get_transit_service),
):
    """List transit shipments with filters."""
    return await service.list_shipments(
        from_branch_id=from_branch_id,
        to_branch_id=to_branch_id,
        shipped=shipped,
        received=received,
        from_date=from_date,
        to_date=to_date,
        limit=limit,
        offset=offset,
    )


@router.get("/transit/shipments/{shipment_id}", response_model=TransitShipmentDetailResponse)
async def get_shipment(
    shipment_id: int,
    service: TransitService = Depends(get_transit_service),
):
    """Get a shipment by ID."""
    shipment = await service.get_shipment(shipment_id)
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipment not found"
        )
    return shipment


@router.get("/transit/shipments/{shipment_id}/items", response_model=TransitShipmentItemResponse)
@router.post("/transit/shipments/{shipment_id}/items", response_model=TransitShipmentItemResponse)
async def add_item_to_shipment(
    shipment_id: int,
    transit_request_id: int,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Add an item to a shipment. Requires STAFF role."""
    try:
        return await service.add_item_to_shipment(
            shipment_id, transit_request_id, current_user.id
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/transit/shipments/{shipment_id}/ship", response_model=TransitShipmentResponse)
@router.post("/transit/shipments/{shipment_id}/ship", response_model=TransitShipmentResponse)
async def ship_shipment(
    shipment_id: int,
    tracking_number: str | None = Query(None),
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Mark a shipment as shipped. Requires STAFF role."""
    try:
        return await service.ship_shipment(shipment_id, current_user.id, tracking_number)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/transit/shipments/{shipment_id}/receive", response_model=TransitShipmentResponse)
@router.post("/transit/shipments/{shipment_id}/receive", response_model=TransitShipmentResponse)
async def receive_shipment(
    shipment_id: int,
    current_user: User = Depends(require_role(UserRole.STAFF)),
    service: TransitService = Depends(get_transit_service),
):
    """Receive a shipment. Requires STAFF role."""
    try:
        return await service.receive_shipment(shipment_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


