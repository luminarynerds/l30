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


@router.post("/{branch_id}/closures/close-today", response_model=BranchClosureResponse, status_code=status.HTTP_201_CREATED)
async def close_today(
    branch_id: int,
    data: CloseTodayRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """
    One-click action to close a branch immediately for today.

    Handles:
    - Creating a full-day closure
    - Notifying patrons with holds
    - Notifying staff
    - Canceling today's events
    - Updating external services (website, maps, etc.)
    """
    return await service.close_today(
        branch_id=branch_id,
        reason=data.reason,
        created_by_id=current_user.id,
        closure_documentation=data.closure_documentation,
        send_notifications=data.send_notifications,
        cancel_events=data.cancel_events,
        reschedule_programs=data.reschedule_programs,
        update_external_services=data.update_external_services,
        notify_partner_organizations=data.notify_partner_organizations,
        partner_list=data.partner_list,
    )


@router.get("/{branch_id}/closures/{closure_id}/status", response_model=ClosureStatusResponse)
async def get_closure_status(
    branch_id: int,
    closure_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get comprehensive status of a closure including all notifications and integrations."""
    try:
        return await service.get_closure_status(closure_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/{branch_id}/closures/{closure_id}/completion", response_model=ClosureCompletionStatus)
async def get_closure_completion(
    branch_id: int,
    closure_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get summary of closure completion status."""
    try:
        return await service.get_closure_completion_status(closure_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/{branch_id}/closures/{closure_id}/affected-patrons", response_model=list[PatronWithHolds])
async def get_patrons_with_holds(
    branch_id: int,
    closure_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get list of patrons with holds ready for pickup during closure."""
    try:
        return await service.get_patrons_with_holds(closure_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/{branch_id}/closures/{closure_id}/affected-events", response_model=list[AffectedEvent])
async def get_affected_events(
    branch_id: int,
    closure_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get list of events that fall during the closure period."""
    try:
        return await service.get_affected_events(closure_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/{branch_id}/closures/{closure_id}/staff-notifications", response_model=list[StaffMember])
async def get_staff_notification_list(
    branch_id: int,
    closure_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get list of staff who need to be notified about the closure."""
    try:
        return await service.get_staff_notification_list(closure_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.patch("/{branch_id}/closures/{closure_id}/external-services", response_model=BranchClosureResponse)
async def update_external_services(
    branch_id: int,
    closure_id: int,
    data: UpdateExternalServicesRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Update status of external service integrations (website, maps, social media, etc.)."""
    return await service.update_external_services(
        closure_id=closure_id,
        updated_by_id=current_user.id,
        website=data.website,
        phone_message=data.phone_message,
        social_media=data.social_media,
        google_maps=data.google_maps,
        apple_maps=data.apple_maps,
    )


@router.post("/{branch_id}/closures/{closure_id}/notify-partners", response_model=BranchClosureResponse)
async def notify_partners(
    branch_id: int,
    closure_id: int,
    data: NotifyPartnersRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Notify partner organizations about the closure."""
    return await service.notify_partners(
        closure_id=closure_id,
        updated_by_id=current_user.id,
        partner_list=data.partner_list,
    )


@router.post("/{branch_id}/closures/{closure_id}/schedule-reopening", response_model=BranchClosureResponse)
async def schedule_reopening(
    branch_id: int,
    closure_id: int,
    data: ScheduleReopeningRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Schedule reopening with announcement message."""
    return await service.schedule_reopening(
        closure_id=closure_id,
        reopening_announcement=data.reopening_announcement,
        updated_by_id=current_user.id,
    )


@router.get("/{branch_id}/closures/active", response_model=list[BranchClosureResponse])
async def get_active_closures(
    branch_id: int,
    service: ClosureManagementService = Depends(get_closure_management_service),
):
    """Get all currently active closures for a branch."""
    return await service.get_active_closures(branch_id=branch_id)
