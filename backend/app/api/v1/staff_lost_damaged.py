"""
Staff - Lost and Damaged Item Management API Endpoints

Comprehensive API for managing:
- Lost items (mark lost, process found, write off)
- Damaged items (report, assess, mending queue, withdraw)
- Claims returned disputes
- Financial and inventory reports
- Workflow settings
"""

import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.inventory import ItemCondition, DamageType
from ...models.lost_damaged import (
    LostItemStatus, LostItemType,
    DamagedItemStatus, DamageSeverity,
    ClaimDisputeStatus
)
from ...models.user import User
from ...schemas.lost_damaged import (
    # Lost items
    MarkItemLostRequest, LostItemWorkflowResponse, LostItemRecordResponse,
    ProcessFoundItemRequest, FoundItemResponse,
    LostItemListResponse, AutoConvertOverdueRequest, AutoConvertOverdueResponse,
    # Damaged items
    ReportDamageRequest, DamagedItemWorkflowResponse, DamagedItemRecordResponse,
    CompleteAssessmentRequest, SendToMendingRequest, MendingQueueEntryResponse,
    CompleteRepairRequest, RepairCompletionResponse, WithdrawDamagedItemRequest,
    DamagedItemListResponse, MendingQueueListResponse,
    # Claims returned
    FileClaimRequest, ClaimsReturnedWorkflowResponse, ClaimsReturnedDisputeResponse,
    StartReviewRequest, StartSearchRequest, ResolveClaimRequest, ClaimResolutionResponse,
    PatronClaimsHistoryResponse, ClaimsListResponse,
    # Reports
    FinancialSummaryResponse, ChargesByTypeResponse, FinancialDetailResponse,
    InventorySummaryResponse, LostByCategoryResponse, LostByLocationResponse,
    TrendDataResponse, PatronRiskReportResponse,
    # Settings
    LostDamagedSettingsResponse, UpdateSettingsRequest,
    ReplacementCostBreakdownResponse, DamageAssessmentResponse,
)
from ...services.lost_item_workflow_service import LostItemWorkflowService
from ...services.damaged_item_workflow_service import DamagedItemWorkflowService
from ...services.claims_returned_service import ClaimsReturnedService
from ...services.lost_damaged_reports_service import LostDamagedReportsService
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff/lost-damaged", tags=["staff-lost-damaged"])


# ============================================================================
# Lost Item Endpoints
# ============================================================================

@router.post("/lost/{checkout_id}/mark-lost", response_model=LostItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def mark_item_lost(
    checkout_id: int,
    request: MarkItemLostRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Mark an item as lost.

    Creates a lost item record, calculates replacement cost,
    creates fine for patron, and sends notification.
    """
    try:
        lost_type = LostItemType(request.lost_type)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid lost type: {request.lost_type}")

    service = LostItemWorkflowService(db)
    result = await service.mark_item_lost(
        checkout_id=checkout_id,
        lost_type=lost_type,
        reported_by=staff_user,
        report_notes=request.report_notes,
        custom_replacement_cost=request.custom_replacement_cost,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.lost_item_record:
        record_response = _convert_lost_record(result.lost_item_record)

    cost_response = None
    if result.replacement_cost:
        cost_response = ReplacementCostBreakdownResponse(
            item_price=result.replacement_cost.item_price,
            processing_fee=result.replacement_cost.processing_fee,
            total=result.replacement_cost.total,
            source=result.replacement_cost.source,
        )

    return LostItemWorkflowResponse(
        success=True,
        message=result.message,
        lost_item_record=record_response,
        replacement_cost=cost_response,
        fine_id=result.fine.id if result.fine else None,
        notification_sent=result.notification_sent,
    )


@router.post("/lost/{lost_record_id}/mark-found", response_model=FoundItemResponse)
async def process_found_item(
    lost_record_id: int,
    request: ProcessFoundItemRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Process a found item that was previously marked lost.

    Calculates credit for patron, restores item to circulation,
    and sends notification.
    """
    try:
        condition = ItemCondition(request.found_condition)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid condition: {request.found_condition}")

    service = LostItemWorkflowService(db)
    result = await service.process_found_item(
        lost_record_id=lost_record_id,
        found_by=staff_user,
        found_condition=condition,
        resolution_notes=request.resolution_notes,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.lost_item_record:
        record_response = _convert_lost_record(result.lost_item_record)

    return FoundItemResponse(
        success=True,
        message=result.message,
        lost_item_record=record_response,
        credit_amount=result.credit_amount,
        item_restored=result.item_restored,
        notification_sent=result.notification_sent,
    )


@router.post("/lost/{record_id}/write-off", response_model=LostItemWorkflowResponse)
async def write_off_lost_item(
    record_id: int,
    notes: Optional[str] = None,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Write off a lost item that will not be recovered."""
    service = LostItemWorkflowService(db)
    result = await service.write_off_lost_item(
        lost_record_id=record_id,
        written_off_by=staff_user,
        notes=notes,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.lost_item_record:
        record_response = _convert_lost_record(result.lost_item_record)

    return LostItemWorkflowResponse(
        success=True,
        message=result.message,
        lost_item_record=record_response,
        notification_sent=False,
    )


@router.get("/lost-items", response_model=LostItemListResponse)
async def list_lost_items(
    status: Optional[str] = Query(None, description="Filter by status"),
    lost_type: Optional[str] = Query(None, description="Filter by lost type"),
    patron_id: Optional[int] = Query(None, description="Filter by patron"),
    days_ago: Optional[int] = Query(None, ge=1, description="Items reported within X days"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List lost item records with filtering."""
    status_enum = None
    if status:
        try:
            status_enum = LostItemStatus(status)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid status: {status}")

    lost_type_enum = None
    if lost_type:
        try:
            lost_type_enum = LostItemType(lost_type)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid lost type: {lost_type}")

    service = LostItemWorkflowService(db)
    items, total = await service.get_lost_items(
        status=status_enum,
        lost_type=lost_type_enum,
        patron_id=patron_id,
        days_ago=days_ago,
        limit=limit,
        offset=offset,
    )

    return LostItemListResponse(
        items=[_convert_lost_record(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("/lost/auto-convert", response_model=AutoConvertOverdueResponse)
async def auto_convert_overdue_to_lost(
    request: AutoConvertOverdueRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Automatically convert overdue items to lost.

    Use dry_run=True to preview what would be converted without making changes.
    """
    service = LostItemWorkflowService(db)
    results = await service.auto_convert_overdue_items(
        threshold_days=request.threshold_days,
        dry_run=request.dry_run,
    )

    return AutoConvertOverdueResponse(
        processed_count=len(results),
        dry_run=request.dry_run,
        results=[
            LostItemWorkflowResponse(
                success=r.success,
                message=r.message,
                lost_item_record=_convert_lost_record(r.lost_item_record) if r.lost_item_record else None,
                replacement_cost=ReplacementCostBreakdownResponse(
                    item_price=r.replacement_cost.item_price,
                    processing_fee=r.replacement_cost.processing_fee,
                    total=r.replacement_cost.total,
                    source=r.replacement_cost.source,
                ) if r.replacement_cost else None,
                fine_id=r.fine.id if r.fine else None,
                notification_sent=r.notification_sent,
            )
            for r in results
        ],
    )


# ============================================================================
# Damaged Item Endpoints
# ============================================================================

@router.post("/damaged/report", response_model=DamagedItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def report_damage(
    request: ReportDamageRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Report damage to an item.

    Creates a damage record, performs initial assessment,
    and updates item status.
    """
    try:
        severity = DamageSeverity(request.severity)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid severity: {request.severity}")

    damage_types = []
    for dt in request.damage_types:
        try:
            damage_types.append(DamageType(dt))
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid damage type: {dt}")

    service = DamagedItemWorkflowService(db)
    result = await service.report_damage(
        item_copy_id=request.item_copy_id,
        damage_types=damage_types,
        damage_description=request.damage_description,
        severity=severity,
        reported_by=staff_user,
        checkout_id=request.checkout_id,
        patron_id=request.patron_id,
        is_patron_responsible=request.is_patron_responsible,
        photo_urls=request.photo_urls,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.damaged_item_record:
        record_response = _convert_damaged_record(result.damaged_item_record)

    assessment_response = None
    if result.assessment:
        assessment_response = DamageAssessmentResponse(
            is_repairable=result.assessment.is_repairable,
            severity=result.assessment.severity.value,
            estimated_repair_cost=result.assessment.estimated_repair_cost,
            recommended_action=result.assessment.recommended_action,
            patron_charge_amount=result.assessment.patron_charge_amount,
            charge_percentage=result.assessment.charge_percentage,
        )

    return DamagedItemWorkflowResponse(
        success=True,
        message=result.message,
        damaged_item_record=record_response,
        assessment=assessment_response,
        notification_sent=result.notification_sent,
    )


@router.post("/damaged/assess", response_model=DamagedItemWorkflowResponse)
async def complete_assessment(
    request: CompleteAssessmentRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Complete the assessment of a damaged item.

    Determines if item is repairable, applies charges if appropriate.
    """
    service = DamagedItemWorkflowService(db)
    result = await service.complete_assessment(
        damage_record_id=request.damage_record_id,
        assessed_by=staff_user,
        is_repairable=request.is_repairable,
        charge_patron=request.charge_patron,
        charge_amount=request.charge_amount,
        assessment_notes=request.assessment_notes,
        patron_responsibility_reason=request.patron_responsibility_reason,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.damaged_item_record:
        record_response = _convert_damaged_record(result.damaged_item_record)

    return DamagedItemWorkflowResponse(
        success=True,
        message=result.message,
        damaged_item_record=record_response,
        fine_id=result.fine.id if result.fine else None,
        notification_sent=result.notification_sent,
    )


@router.post("/damaged/{damage_record_id}/send-to-mending", response_model=DamagedItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def send_to_mending(
    damage_record_id: int,
    request: SendToMendingRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add a damaged item to the mending queue."""
    service = DamagedItemWorkflowService(db)
    result = await service.send_to_mending(
        damage_record_id=damage_record_id,
        added_by=staff_user,
        priority=request.priority,
        repair_type=request.repair_type,
        repair_instructions=request.repair_instructions,
        materials_needed=request.materials_needed,
        estimated_time_hours=request.estimated_time_hours,
        estimated_cost=request.estimated_cost,
        assigned_to_id=request.assigned_to_id,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.damaged_item_record:
        record_response = _convert_damaged_record(result.damaged_item_record)

    return DamagedItemWorkflowResponse(
        success=True,
        message=result.message,
        damaged_item_record=record_response,
        mending_entry_id=result.mending_entry.id if result.mending_entry else None,
    )


@router.post("/damaged/{mending_entry_id}/repair-complete", response_model=RepairCompletionResponse)
async def complete_repair(
    mending_entry_id: int,
    request: CompleteRepairRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Complete a repair and return item to circulation."""
    try:
        condition = ItemCondition(request.new_condition)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid condition: {request.new_condition}")

    service = DamagedItemWorkflowService(db)
    result = await service.complete_repair(
        mending_entry_id=mending_entry_id,
        completed_by=staff_user,
        actual_cost=request.actual_cost,
        completion_notes=request.completion_notes,
        new_condition=condition,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.damaged_item_record:
        record_response = _convert_damaged_record(result.damaged_item_record)

    return RepairCompletionResponse(
        success=True,
        message=result.message,
        damaged_item_record=record_response,
        item_restored=result.item_restored,
        actual_cost=result.actual_cost,
    )


@router.post("/damaged/{damage_record_id}/withdraw", response_model=DamagedItemWorkflowResponse)
async def withdraw_damaged_item(
    damage_record_id: int,
    request: WithdrawDamagedItemRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Withdraw a damaged item that cannot be repaired."""
    service = DamagedItemWorkflowService(db)
    result = await service.withdraw_damaged_item(
        damage_record_id=damage_record_id,
        withdrawn_by=staff_user,
        withdrawal_reason=request.withdrawal_reason,
        charge_patron=request.charge_patron,
        charge_amount=request.charge_amount,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    record_response = None
    if result.damaged_item_record:
        record_response = _convert_damaged_record(result.damaged_item_record)

    return DamagedItemWorkflowResponse(
        success=True,
        message=result.message,
        damaged_item_record=record_response,
        fine_id=result.fine.id if result.fine else None,
        notification_sent=result.notification_sent,
    )


@router.get("/damaged-items", response_model=DamagedItemListResponse)
async def list_damaged_items(
    status: Optional[str] = Query(None, description="Filter by status"),
    severity: Optional[str] = Query(None, description="Filter by severity"),
    patron_id: Optional[int] = Query(None, description="Filter by patron"),
    is_patron_responsible: Optional[bool] = Query(None, description="Filter by patron responsibility"),
    days_ago: Optional[int] = Query(None, ge=1, description="Items reported within X days"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List damaged item records with filtering."""
    status_enum = None
    if status:
        try:
            status_enum = DamagedItemStatus(status)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid status: {status}")

    severity_enum = None
    if severity:
        try:
            severity_enum = DamageSeverity(severity)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid severity: {severity}")

    service = DamagedItemWorkflowService(db)
    items, total = await service.get_damaged_items(
        status=status_enum,
        severity=severity_enum,
        patron_id=patron_id,
        is_patron_responsible=is_patron_responsible,
        days_ago=days_ago,
        limit=limit,
        offset=offset,
    )

    return DamagedItemListResponse(
        items=[_convert_damaged_record(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/mending-queue", response_model=MendingQueueListResponse)
async def list_mending_queue(
    include_completed: bool = Query(False, description="Include completed repairs"),
    assigned_to_id: Optional[int] = Query(None, description="Filter by assigned staff"),
    priority: Optional[int] = Query(None, ge=1, le=5, description="Filter by priority"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List mending queue entries."""
    service = DamagedItemWorkflowService(db)
    items, total = await service.get_mending_queue(
        include_completed=include_completed,
        assigned_to_id=assigned_to_id,
        priority=priority,
        limit=limit,
        offset=offset,
    )

    return MendingQueueListResponse(
        items=[_convert_mending_entry(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


# ============================================================================
# Claims Returned Endpoints
# ============================================================================

@router.post("/claims-returned/file", response_model=ClaimsReturnedWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def file_claims_returned_claim(
    request: FileClaimRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    File a claims returned dispute on behalf of a patron.

    Creates the dispute record and notifies staff for review.
    """
    service = ClaimsReturnedService(db)
    result = await service.file_claim(
        checkout_id=request.checkout_id,
        patron_statement=request.patron_statement,
        claimed_return_date=request.claimed_return_date,
        claimed_return_location=request.claimed_return_location,
        filed_by=staff_user,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    dispute_response = None
    if result.dispute:
        dispute_response = _convert_dispute(result.dispute)

    return ClaimsReturnedWorkflowResponse(
        success=True,
        message=result.message,
        dispute=dispute_response,
        notification_sent=result.notification_sent,
    )


@router.post("/claims-returned/{dispute_id}/start-review", response_model=ClaimsReturnedWorkflowResponse)
async def start_review(
    dispute_id: int,
    request: StartReviewRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start reviewing a claims returned dispute."""
    service = ClaimsReturnedService(db)
    result = await service.start_review(
        dispute_id=dispute_id,
        reviewed_by=staff_user,
        initial_notes=request.initial_notes,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    dispute_response = None
    if result.dispute:
        dispute_response = _convert_dispute(result.dispute)

    return ClaimsReturnedWorkflowResponse(
        success=True,
        message=result.message,
        dispute=dispute_response,
    )


@router.post("/claims-returned/{dispute_id}/start-search", response_model=ClaimsReturnedWorkflowResponse)
async def start_search(
    dispute_id: int,
    request: StartSearchRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start searching for a claimed returned item."""
    service = ClaimsReturnedService(db)
    result = await service.start_search(
        dispute_id=dispute_id,
        search_locations=request.search_locations,
        search_notes=request.search_notes,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    dispute_response = None
    if result.dispute:
        dispute_response = _convert_dispute(result.dispute)

    return ClaimsReturnedWorkflowResponse(
        success=True,
        message=result.message,
        dispute=dispute_response,
    )


@router.post("/claims-returned/{dispute_id}/resolve", response_model=ClaimResolutionResponse)
async def resolve_claim(
    dispute_id: int,
    request: ResolveClaimRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Resolve a claims returned dispute.

    Can approve, deny, or mark as item found.
    """
    service = ClaimsReturnedService(db)
    result = await service.resolve_claim(
        dispute_id=dispute_id,
        resolved_by=staff_user,
        approved=request.approved,
        resolution_reason=request.resolution_reason,
        item_found=request.item_found,
        credit_amount=request.credit_amount,
        send_notification=request.send_notification,
    )

    if not result.success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.message)

    dispute_response = None
    if result.dispute:
        dispute_response = _convert_dispute(result.dispute)

    return ClaimResolutionResponse(
        success=True,
        message=result.message,
        dispute=dispute_response,
        credit_amount=result.credit_amount,
        item_found=result.item_found,
        notification_sent=result.notification_sent,
    )


@router.get("/claims-returned", response_model=ClaimsListResponse)
async def list_claims(
    status: Optional[str] = Query(None, description="Filter by status"),
    patron_id: Optional[int] = Query(None, description="Filter by patron"),
    days_ago: Optional[int] = Query(None, ge=1, description="Claims filed within X days"),
    unresolved_only: bool = Query(False, description="Show only unresolved claims"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List claims returned disputes with filtering."""
    status_enum = None
    if status:
        try:
            status_enum = ClaimDisputeStatus(status)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid status: {status}")

    service = ClaimsReturnedService(db)
    items, total = await service.get_disputes(
        status=status_enum,
        patron_id=patron_id,
        days_ago=days_ago,
        unresolved_only=unresolved_only,
        limit=limit,
        offset=offset,
    )

    return ClaimsListResponse(
        items=[_convert_dispute(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/claims-returned/patron/{patron_id}/history", response_model=PatronClaimsHistoryResponse)
async def get_patron_claims_history(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a patron's claims returned history."""
    service = ClaimsReturnedService(db)
    history = await service.get_patron_claims_history(patron_id)

    return PatronClaimsHistoryResponse(
        patron_id=history.patron_id,
        total_claims=history.total_claims,
        claims_this_year=history.claims_this_year,
        approved_claims=history.approved_claims,
        denied_claims=history.denied_claims,
        pending_claims=history.pending_claims,
        items_later_found=history.items_later_found,
        is_at_risk=history.is_at_risk,
        max_claims_allowed=history.max_claims_allowed,
    )


@router.get("/claims-returned/overdue")
async def get_overdue_disputes(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get disputes that have exceeded the review period."""
    service = ClaimsReturnedService(db)
    disputes = await service.get_overdue_disputes()

    return {
        "count": len(disputes),
        "items": [_convert_dispute(d) for d in disputes],
    }


# ============================================================================
# Reports Endpoints
# ============================================================================

@router.get("/reports/financial-summary", response_model=FinancialSummaryResponse)
async def get_financial_summary(
    start_date: Optional[datetime] = Query(None, description="Start of period"),
    end_date: Optional[datetime] = Query(None, description="End of period"),
    location: Optional[str] = Query(None, description="Filter by location"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get financial summary for lost/damaged items."""
    service = LostDamagedReportsService(db)
    summary = await service.get_financial_summary(
        start_date=start_date,
        end_date=end_date,
        location=location,
    )

    return FinancialSummaryResponse(
        total_charges=summary.total_charges,
        total_collected=summary.total_collected,
        total_outstanding=summary.total_outstanding,
        total_waived=summary.total_waived,
        total_credits=summary.total_credits,
        collection_rate=summary.collection_rate,
        period_start=summary.period_start,
        period_end=summary.period_end,
    )


@router.get("/reports/charges-by-type", response_model=ChargesByTypeResponse)
async def get_charges_by_type(
    start_date: Optional[datetime] = Query(None, description="Start of period"),
    end_date: Optional[datetime] = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get charges broken down by type (lost vs damaged)."""
    service = LostDamagedReportsService(db)
    charges = await service.get_charges_by_type(
        start_date=start_date,
        end_date=end_date,
    )

    return ChargesByTypeResponse(
        lost_item_charges=charges.lost_item_charges,
        damaged_item_charges=charges.damaged_item_charges,
        processing_fees=charges.processing_fees,
        total=charges.total,
    )


@router.get("/reports/inventory-summary", response_model=InventorySummaryResponse)
async def get_inventory_summary(
    start_date: Optional[datetime] = Query(None, description="Start of period"),
    end_date: Optional[datetime] = Query(None, description="End of period"),
    location: Optional[str] = Query(None, description="Filter by location"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get inventory summary for lost/damaged items."""
    service = LostDamagedReportsService(db)
    summary = await service.get_inventory_summary(
        start_date=start_date,
        end_date=end_date,
        location=location,
    )

    return InventorySummaryResponse(
        total_lost=summary.total_lost,
        lost_by_patron=summary.lost_by_patron,
        lost_in_transit=summary.lost_in_transit,
        claims_returned=summary.claims_returned,
        total_damaged=summary.total_damaged,
        damaged_repairable=summary.damaged_repairable,
        damaged_withdrawn=summary.damaged_withdrawn,
        in_mending=summary.in_mending,
        items_found=summary.items_found,
        period_start=summary.period_start,
        period_end=summary.period_end,
    )


@router.get("/reports/lost-by-category", response_model=List[LostByCategoryResponse])
async def get_lost_by_category(
    start_date: Optional[datetime] = Query(None, description="Start of period"),
    end_date: Optional[datetime] = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get lost items grouped by category."""
    service = LostDamagedReportsService(db)
    categories = await service.get_lost_by_category(
        start_date=start_date,
        end_date=end_date,
    )

    return [
        LostByCategoryResponse(
            item_type=c.item_type,
            count=c.count,
            total_value=c.total_value,
            percentage_of_total=c.percentage_of_total,
        )
        for c in categories
    ]


@router.get("/reports/lost-by-location", response_model=List[LostByLocationResponse])
async def get_lost_by_location(
    start_date: Optional[datetime] = Query(None, description="Start of period"),
    end_date: Optional[datetime] = Query(None, description="End of period"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get lost items grouped by location."""
    service = LostDamagedReportsService(db)
    locations = await service.get_lost_by_location(
        start_date=start_date,
        end_date=end_date,
    )

    return [
        LostByLocationResponse(
            location=loc.location,
            count=loc.count,
            total_value=loc.total_value,
            percentage_of_total=loc.percentage_of_total,
        )
        for loc in locations
    ]


@router.get("/reports/monthly-trend", response_model=List[TrendDataResponse])
async def get_monthly_trend(
    months: int = Query(12, ge=1, le=36, description="Number of months to include"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get monthly trend data for lost/damaged items."""
    service = LostDamagedReportsService(db)
    trends = await service.get_monthly_trend(months=months)

    return [
        TrendDataResponse(
            period=t.period,
            lost_count=t.lost_count,
            damaged_count=t.damaged_count,
            charges=t.charges,
            credits=t.credits,
            net=t.net,
        )
        for t in trends
    ]


@router.get("/reports/patron-risk", response_model=List[PatronRiskReportResponse])
async def get_patron_risk_report(
    min_incidents: int = Query(2, ge=1, description="Minimum incidents to include"),
    days_back: int = Query(365, ge=30, le=730, description="Days to look back"),
    limit: int = Query(50, ge=1, le=200),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get patron risk report for high lost/damaged item rates."""
    service = LostDamagedReportsService(db)
    reports = await service.get_patron_risk_report(
        min_incidents=min_incidents,
        days_back=days_back,
        limit=limit,
    )

    return [
        PatronRiskReportResponse(
            patron_id=r.patron_id,
            patron_name=r.patron_name,
            patron_email=r.patron_email,
            lost_item_count=r.lost_item_count,
            damaged_item_count=r.damaged_item_count,
            claims_returned_count=r.claims_returned_count,
            total_charges=r.total_charges,
            outstanding_balance=r.outstanding_balance,
            risk_score=r.risk_score,
        )
        for r in reports
    ]


# ============================================================================
# Bulk Operations Endpoints
# ============================================================================

class BulkWriteOffRequest(BaseModel):
    """Request to bulk write off lost items."""
    lost_record_ids: List[int] = Field(..., min_length=1, max_length=100)
    notes: Optional[str] = Field(None, description="Notes for all write-offs")


class BulkWriteOffResponse(BaseModel):
    """Response from bulk write-off operation."""
    success_count: int
    failure_count: int
    results: List[dict]


class BulkMendingAssignRequest(BaseModel):
    """Request to bulk assign mending queue items."""
    mending_entry_ids: List[int] = Field(..., min_length=1, max_length=100)
    assigned_to_id: int = Field(..., description="Staff member to assign")
    priority: Optional[int] = Field(None, ge=1, le=5, description="Optional priority override")


class BulkMendingAssignResponse(BaseModel):
    """Response from bulk mending assignment."""
    success_count: int
    failure_count: int
    results: List[dict]


class BulkMarkLostRequest(BaseModel):
    """Request to bulk mark checkouts as lost."""
    checkout_ids: List[int] = Field(..., min_length=1, max_length=100)
    lost_type: str = Field("lost_by_patron", description="Type of loss")
    notes: Optional[str] = Field(None, description="Notes for all lost items")
    send_notifications: bool = Field(True, description="Send notifications to patrons")


class BulkMarkLostResponse(BaseModel):
    """Response from bulk mark lost operation."""
    success_count: int
    failure_count: int
    total_charges: Decimal
    notifications_sent: int
    results: List[dict]


@router.post("/bulk/write-off", response_model=BulkWriteOffResponse)
async def bulk_write_off_lost_items(
    request: BulkWriteOffRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk write off multiple lost items at once.

    Useful for periodic cleanup of long-lost items that will not be recovered.
    """
    service = LostItemWorkflowService(db)
    results = []
    success_count = 0
    failure_count = 0

    for record_id in request.lost_record_ids:
        try:
            result = await service.write_off_lost_item(
                lost_record_id=record_id,
                written_off_by=staff_user,
                notes=request.notes,
            )
            if result.success:
                success_count += 1
                results.append({
                    "record_id": record_id,
                    "success": True,
                    "message": "Written off successfully"
                })
            else:
                failure_count += 1
                results.append({
                    "record_id": record_id,
                    "success": False,
                    "message": result.message
                })
        except Exception as e:
            failure_count += 1
            results.append({
                "record_id": record_id,
                "success": False,
                "message": str(e)
            })

    return BulkWriteOffResponse(
        success_count=success_count,
        failure_count=failure_count,
        results=results
    )


@router.post("/bulk/mending-assign", response_model=BulkMendingAssignResponse)
async def bulk_assign_mending(
    request: BulkMendingAssignRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk assign mending queue items to a staff member.

    Useful for distributing repair work among staff.
    """
    from sqlalchemy import update
    from ...models.lost_damaged import MendingQueue

    results = []
    success_count = 0
    failure_count = 0

    for entry_id in request.mending_entry_ids:
        try:
            # Get and update the entry
            result = await db.execute(
                select(MendingQueue).where(
                    MendingQueue.id == entry_id,
                    MendingQueue.is_completed == False
                )
            )
            entry = result.scalar_one_or_none()

            if not entry:
                failure_count += 1
                results.append({
                    "entry_id": entry_id,
                    "success": False,
                    "message": "Entry not found or already completed"
                })
                continue

            entry.assigned_to_id = request.assigned_to_id
            if request.priority:
                entry.priority = request.priority

            success_count += 1
            results.append({
                "entry_id": entry_id,
                "success": True,
                "message": "Assignment updated"
            })
        except Exception as e:
            failure_count += 1
            results.append({
                "entry_id": entry_id,
                "success": False,
                "message": str(e)
            })

    await db.commit()

    return BulkMendingAssignResponse(
        success_count=success_count,
        failure_count=failure_count,
        results=results
    )


@router.post("/bulk/mark-lost", response_model=BulkMarkLostResponse)
async def bulk_mark_items_lost(
    request: BulkMarkLostRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk mark multiple checkouts as lost.

    Useful for processing multiple lost items at once, such as after
    an inventory audit reveals missing items.
    """
    try:
        lost_type = LostItemType(request.lost_type)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid lost type: {request.lost_type}")

    service = LostItemWorkflowService(db)
    results = []
    success_count = 0
    failure_count = 0
    total_charges = Decimal("0.00")
    notifications_sent = 0

    for checkout_id in request.checkout_ids:
        try:
            result = await service.mark_item_lost(
                checkout_id=checkout_id,
                lost_type=lost_type,
                reported_by=staff_user,
                report_notes=request.notes,
                send_notification=request.send_notifications,
            )
            if result.success:
                success_count += 1
                if result.replacement_cost:
                    total_charges += result.replacement_cost.total
                if result.notification_sent:
                    notifications_sent += 1
                results.append({
                    "checkout_id": checkout_id,
                    "success": True,
                    "message": "Marked as lost",
                    "charge_amount": str(result.replacement_cost.total) if result.replacement_cost else "0.00"
                })
            else:
                failure_count += 1
                results.append({
                    "checkout_id": checkout_id,
                    "success": False,
                    "message": result.message
                })
        except Exception as e:
            failure_count += 1
            results.append({
                "checkout_id": checkout_id,
                "success": False,
                "message": str(e)
            })

    return BulkMarkLostResponse(
        success_count=success_count,
        failure_count=failure_count,
        total_charges=total_charges,
        notifications_sent=notifications_sent,
        results=results
    )


@router.post("/bulk/mending-priority")
async def bulk_update_mending_priority(
    entry_ids: List[int] = Query(..., description="Mending entry IDs to update"),
    priority: int = Query(..., ge=1, le=5, description="New priority level"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Bulk update priority for mending queue items."""
    from ...models.lost_damaged import MendingQueue

    updated_count = 0
    for entry_id in entry_ids:
        result = await db.execute(
            select(MendingQueue).where(
                MendingQueue.id == entry_id,
                MendingQueue.is_completed == False
            )
        )
        entry = result.scalar_one_or_none()
        if entry:
            entry.priority = priority
            updated_count += 1

    await db.commit()

    return {
        "updated_count": updated_count,
        "requested_count": len(entry_ids),
        "priority": priority
    }


# ============================================================================
# Helper Functions
# ============================================================================

def _convert_lost_record(record) -> LostItemRecordResponse:
    """Convert LostItemRecord to response schema."""
    patron_name = None
    if record.patron:
        patron_name = f"{record.patron.first_name} {record.patron.last_name}"

    item_title = None
    if record.catalog_item:
        item_title = record.catalog_item.title

    fine_amount = None
    fine_status = None
    if record.fine:
        fine_amount = record.fine.amount
        fine_status = record.fine.status.value

    return LostItemRecordResponse(
        id=record.id,
        item_copy_id=record.item_copy_id,
        checkout_id=record.checkout_id,
        catalog_item_id=record.catalog_item_id,
        patron_id=record.patron_id,
        status=record.status.value,
        lost_type=record.lost_type.value,
        item_price=record.item_price,
        processing_fee=record.processing_fee,
        replacement_cost=record.replacement_cost,
        credit_amount=record.credit_amount,
        days_overdue_at_loss=record.days_overdue_at_loss,
        report_notes=record.report_notes,
        resolution_notes=record.resolution_notes,
        reported_at=record.reported_at,
        confirmed_at=record.confirmed_at,
        charged_at=record.charged_at,
        found_at=record.found_at,
        written_off_at=record.written_off_at,
        last_known_location=record.last_known_location,
        patron_name=patron_name,
        item_title=item_title,
        fine_amount=fine_amount,
        fine_status=fine_status,
    )


def _convert_damaged_record(record) -> DamagedItemRecordResponse:
    """Convert DamagedItemRecord to response schema."""
    patron_name = None
    if record.patron:
        patron_name = f"{record.patron.first_name} {record.patron.last_name}"

    item_title = None
    if record.catalog_item:
        item_title = record.catalog_item.title

    fine_status = None
    if record.fine:
        fine_status = record.fine.status.value

    return DamagedItemRecordResponse(
        id=record.id,
        item_copy_id=record.item_copy_id,
        checkout_id=record.checkout_id,
        catalog_item_id=record.catalog_item_id,
        patron_id=record.patron_id,
        status=record.status.value,
        severity=record.severity.value,
        damage_types=record.damage_types,
        damage_description=record.damage_description,
        photo_urls=record.photo_urls,
        assessment_notes=record.assessment_notes,
        is_patron_responsible=record.is_patron_responsible,
        estimated_repair_cost=record.estimated_repair_cost,
        actual_repair_cost=record.actual_repair_cost,
        replacement_cost=record.replacement_cost,
        charge_amount=record.charge_amount,
        repair_priority=record.repair_priority,
        repair_notes=record.repair_notes,
        reported_at=record.reported_at,
        assessed_at=record.assessed_at,
        resolved_at=record.resolved_at,
        patron_name=patron_name,
        item_title=item_title,
        fine_status=fine_status,
    )


def _convert_mending_entry(entry) -> MendingQueueEntryResponse:
    """Convert MendingQueue entry to response schema."""
    item_title = None
    if entry.damaged_item_record and entry.damaged_item_record.catalog_item:
        item_title = entry.damaged_item_record.catalog_item.title

    assigned_to_name = None
    if entry.assigned_to:
        assigned_to_name = f"{entry.assigned_to.first_name} {entry.assigned_to.last_name}"

    return MendingQueueEntryResponse(
        id=entry.id,
        damaged_item_record_id=entry.damaged_item_record_id,
        item_copy_id=entry.item_copy_id,
        priority=entry.priority,
        queue_position=entry.queue_position,
        repair_type=entry.repair_type,
        repair_instructions=entry.repair_instructions,
        materials_needed=entry.materials_needed,
        estimated_time_hours=entry.estimated_time_hours,
        estimated_cost=entry.estimated_cost,
        actual_cost=entry.actual_cost,
        is_in_progress=entry.is_in_progress,
        is_completed=entry.is_completed,
        added_at=entry.added_at,
        started_at=entry.started_at,
        completed_at=entry.completed_at,
        notes=entry.notes,
        completion_notes=entry.completion_notes,
        item_title=item_title,
        assigned_to_name=assigned_to_name,
    )


def _convert_dispute(dispute) -> ClaimsReturnedDisputeResponse:
    """Convert ClaimsReturnedDispute to response schema."""
    patron_name = None
    if dispute.patron:
        patron_name = f"{dispute.patron.first_name} {dispute.patron.last_name}"

    item_title = None
    if dispute.item_copy and dispute.item_copy.catalog_item:
        item_title = dispute.item_copy.catalog_item.title
    elif dispute.checkout and dispute.checkout.item:
        item_title = dispute.checkout.item.title

    reviewer_name = None
    if dispute.reviewed_by:
        reviewer_name = f"{dispute.reviewed_by.first_name} {dispute.reviewed_by.last_name}"

    return ClaimsReturnedDisputeResponse(
        id=dispute.id,
        lost_item_record_id=dispute.lost_item_record_id,
        item_copy_id=dispute.item_copy_id,
        checkout_id=dispute.checkout_id,
        patron_id=dispute.patron_id,
        status=dispute.status.value,
        patron_statement=dispute.patron_statement,
        claimed_return_date=dispute.claimed_return_date,
        claimed_return_location=dispute.claimed_return_location,
        investigation_notes=dispute.investigation_notes,
        search_locations=dispute.search_locations,
        resolution=dispute.resolution,
        resolution_reason=dispute.resolution_reason,
        credit_amount=dispute.credit_amount,
        patron_previous_claims_count=dispute.patron_previous_claims_count,
        filed_at=dispute.filed_at,
        reviewed_at=dispute.reviewed_at,
        resolved_at=dispute.resolved_at,
        patron_name=patron_name,
        item_title=item_title,
        reviewer_name=reviewer_name,
    )


@router.get("/bulk/mark-lost")
async def get_bulk_mark_lost_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about bulk mark lost operation.

    Returns endpoint metadata and guidance for marking multiple items as lost.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/bulk/mark-lost",
        "description": "Bulk mark multiple checkouts as lost",
        "method": "POST",
        "required_fields": ["checkout_ids"],
        "optional_fields": ["lost_type", "notes", "send_notifications"],
        "lost_types": ["lost_by_patron", "lost_in_transit", "missing_from_shelf"],
        "default_lost_type": "lost_by_patron",
        "max_items_per_request": 100,
        "notes": [
            "Useful for processing multiple lost items at once",
            "Each checkout will be charged replacement cost + processing fee",
            "Notifications can be sent to patrons if send_notifications=true",
            "Operation returns detailed results for each item",
        ],
    }



@router.get("/bulk/mending-assign")
async def get_bulk_mending_assign_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about bulk mending assignment operation.

    Returns endpoint metadata and available staff for assignment.
    """
    from ...models.user import UserRole

    # Get available staff for assignment
    staff_result = await db.execute(
        select(User).where(
            User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]),
            User.is_active == True,
        ).order_by(User.last_name, User.first_name)
    )
    available_staff = staff_result.scalars().all()

    return {
        "endpoint": "POST /staff/lost-damaged/bulk/mending-assign",
        "description": "Bulk assign mending queue items to a staff member",
        "method": "POST",
        "required_fields": ["mending_entry_ids", "assigned_to_id"],
        "optional_fields": ["priority"],
        "max_items_per_request": 100,
        "available_staff": [
            {
                "id": s.id,
                "name": f"{s.first_name} {s.last_name}",
                "role": s.role.value,
            }
            for s in available_staff
        ],
        "notes": [
            "Useful for distributing repair work among staff",
            "Only incomplete mending entries can be reassigned",
            "Optional priority override (1-5, 1=highest)",
        ],
    }



@router.get("/bulk/mending-priority")
async def get_bulk_mending_priority_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about bulk mending priority update operation.

    Returns endpoint metadata for updating priorities.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/bulk/mending-priority",
        "description": "Bulk update priority for mending queue items",
        "method": "POST",
        "required_query_params": ["entry_ids", "priority"],
        "priority_scale": {
            "1": "Highest - Urgent repairs",
            "2": "High - Important items",
            "3": "Normal - Standard repairs",
            "4": "Low - Can wait",
            "5": "Lowest - Defer if needed",
        },
        "notes": [
            "Only incomplete mending entries can have priority updated",
            "Priority affects queue position",
            "Returns count of successfully updated entries",
        ],
    }



@router.get("/bulk/write-off")
async def get_bulk_write_off_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about bulk write-off operation.

    Returns endpoint metadata for writing off multiple lost items.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/bulk/write-off",
        "description": "Bulk write off multiple lost items that will not be recovered",
        "method": "POST",
        "required_fields": ["lost_record_ids"],
        "optional_fields": ["notes"],
        "max_items_per_request": 100,
        "notes": [
            "Use for periodic cleanup of long-lost items",
            "Write-off marks items as permanently lost",
            "Does not affect patron charges (charges remain)",
            "Updates item status and inventory records",
            "Useful after grace periods have expired",
        ],
    }



@router.get("/claims-returned/file")
async def get_claims_returned_file_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about filing claims returned disputes.

    Returns endpoint metadata and guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/claims-returned/file",
        "description": "File a claims returned dispute on behalf of a patron",
        "method": "POST",
        "required_fields": ["checkout_id", "patron_statement"],
        "optional_fields": [
            "claimed_return_date",
            "claimed_return_location",
            "send_notification",
        ],
        "workflow": [
            "1. Patron claims they returned an item",
            "2. Staff files dispute with patron's statement",
            "3. Dispute enters review queue",
            "4. Staff investigates and searches for item",
            "5. Dispute is resolved (approved/denied)",
        ],
        "notes": [
            "Used when patron disputes that item is still checked out",
            "Creates formal dispute record for investigation",
            "Patron can provide details about when/where they returned item",
        ],
    }



@router.get("/claims-returned/resolve")
async def get_claims_returned_resolve_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about resolving claims returned disputes.

    Returns endpoint metadata and resolution options.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/claims-returned/resolve",
        "description": "Resolve a claims returned dispute",
        "method": "POST",
        "required_fields": ["dispute_id", "approved", "resolution_reason"],
        "optional_fields": ["item_found", "credit_amount", "send_notification"],
        "resolution_options": {
            "approved": "Patron's claim is valid - remove charges",
            "denied": "Item not returned - charges stand",
            "item_found": "Item was located during search",
        },
        "notes": [
            "Approved claims result in charge removal/credit",
            "Denied claims maintain patron responsibility",
            "If item_found=true, item is checked in automatically",
            "Resolution reason is required for documentation",
            "Patron receives notification of decision if send_notification=true",
        ],
    }



@router.get("/claims-returned/start-review")
async def get_claims_returned_start_review_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about starting review of claims returned disputes.

    Returns endpoint metadata.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/claims-returned/start-review",
        "description": "Start reviewing a claims returned dispute",
        "method": "POST",
        "required_fields": ["dispute_id"],
        "optional_fields": ["initial_notes"],
        "notes": [
            "Marks dispute as under review",
            "Assigns reviewer to current staff member",
            "Sets reviewed_at timestamp",
            "Initial notes can document first impressions",
            "Next step is typically to start search",
        ],
    }



@router.get("/claims-returned/start-search")
async def get_claims_returned_start_search_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about starting search for claimed returned items.

    Returns endpoint metadata and search guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/claims-returned/start-search",
        "description": "Start searching for a claimed returned item",
        "method": "POST",
        "required_fields": ["dispute_id"],
        "optional_fields": ["search_locations", "search_notes"],
        "search_locations_examples": [
            "Returns cart",
            "Book drop",
            "Shelving area",
            "Holds shelf",
            "Staff processing area",
            "Claimed return location (if specified by patron)",
        ],
        "notes": [
            "Updates dispute status to 'searching'",
            "Documents where search will be conducted",
            "Search notes can track progress",
            "Complete search before resolving dispute",
        ],
    }



@router.get("/damaged-items/assess")
async def get_damaged_items_assess_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about completing damage assessment.

    Returns endpoint metadata and assessment guidelines.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/damaged-items/assess",
        "description": "Complete the assessment of a damaged item",
        "method": "POST",
        "required_fields": ["damage_record_id", "is_repairable"],
        "optional_fields": [
            "charge_patron",
            "charge_amount",
            "assessment_notes",
            "patron_responsibility_reason",
            "send_notification",
        ],
        "assessment_workflow": [
            "1. Item damage is reported",
            "2. Initial severity assessment is made",
            "3. Detailed assessment determines if repairable",
            "4. If patron responsible, charge may be applied",
            "5. Item moves to repair or withdrawal",
        ],
        "charge_guidelines": {
            "minor_damage": "Usually no patron charge",
            "moderate_damage": "Partial replacement cost (25-50%)",
            "severe_damage": "Full replacement cost",
            "patron_caused": "Consider patron responsibility",
        },
        "notes": [
            "Assessment determines repair vs. withdrawal path",
            "Patron charges are based on responsibility and severity",
            "Notification informs patron of assessment outcome",
        ],
    }



@router.get("/damaged-items/mending")
async def get_damaged_items_mending_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about sending items to mending queue.

    Returns endpoint metadata and queue information.
    """
    # Get current queue stats
    from ...models.lost_damaged import MendingQueue
    queue_count_result = await db.execute(
        select(func.count(MendingQueue.id)).where(
            MendingQueue.is_completed == False
        )
    )
    queue_count = queue_count_result.scalar() or 0

    return {
        "endpoint": "POST /staff/lost-damaged/damaged-items/mending",
        "description": "Add a damaged item to the mending queue",
        "method": "POST",
        "required_fields": ["damage_record_id"],
        "optional_fields": [
            "priority",
            "repair_type",
            "repair_instructions",
            "materials_needed",
            "estimated_time_hours",
            "estimated_cost",
            "assigned_to_id",
        ],
        "current_queue_size": queue_count,
        "priority_scale": "1 (highest) to 5 (lowest)",
        "repair_types": [
            "binding_repair",
            "page_repair",
            "cover_repair",
            "spine_repair",
            "cleaning",
            "other",
        ],
        "notes": [
            "Item enters mending queue for repair",
            "Priority determines position in queue",
            "Can be assigned to specific staff member",
            "Repair instructions guide the mending work",
        ],
    }



@router.get("/damaged-items/repair-complete")
async def get_damaged_items_repair_complete_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about completing repairs.

    Returns endpoint metadata and completion guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/damaged-items/repair-complete",
        "description": "Complete a repair and return item to circulation",
        "method": "POST",
        "required_fields": ["mending_entry_id", "new_condition"],
        "optional_fields": ["actual_cost", "completion_notes"],
        "valid_conditions": ["good", "fair", "poor"],
        "notes": [
            "Marks mending queue entry as completed",
            "Updates item condition in inventory",
            "Records actual repair cost if different from estimate",
            "Item becomes available for circulation again",
            "Completion notes document repair outcome",
        ],
    }



@router.get("/damaged-items/report")
async def get_damaged_items_report_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about reporting damaged items.

    Returns endpoint metadata and damage reporting guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/damaged-items/report",
        "description": "Report damage to an item",
        "method": "POST",
        "required_fields": ["item_copy_id", "damage_types", "severity", "damage_description"],
        "optional_fields": [
            "checkout_id",
            "patron_id",
            "is_patron_responsible",
            "photo_urls",
            "send_notification",
        ],
        "damage_types": [
            "torn_pages",
            "water_damage",
            "cover_damage",
            "binding_damage",
            "writing_marks",
            "missing_pages",
            "stains",
            "mold",
            "other",
        ],
        "severity_levels": {
            "minor": "Small issue, easily repairable",
            "moderate": "Noticeable damage, may require professional repair",
            "severe": "Major damage, repair questionable",
            "total_loss": "Cannot be repaired, must be replaced",
        },
        "notes": [
            "Creates damage record and performs initial assessment",
            "Severity determines repair vs. withdrawal path",
            "Photos can be attached for documentation",
            "If patron responsible, they may be charged",
            "Notification informs patron of damage claim",
        ],
    }



@router.get("/damaged-items/withdraw")
async def get_damaged_items_withdraw_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about withdrawing damaged items.

    Returns endpoint metadata and withdrawal guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/damaged-items/withdraw",
        "description": "Withdraw a damaged item that cannot be repaired",
        "method": "POST",
        "required_fields": ["damage_record_id", "withdrawal_reason"],
        "optional_fields": ["charge_patron", "charge_amount", "send_notification"],
        "withdrawal_reasons": [
            "Beyond economical repair",
            "Damage too severe",
            "Not worth repair cost",
            "Outdated/superseded",
            "Health/safety concern (mold, etc.)",
        ],
        "notes": [
            "Use when item cannot or should not be repaired",
            "Item is permanently removed from circulation",
            "Patron may be charged if responsible for damage",
            "Withdrawal is tracked in inventory system",
            "Notification informs patron if charges apply",
        ],
    }



@router.get("/lost-items/auto-convert")
async def get_lost_items_auto_convert_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about auto-converting overdue items to lost.

    Returns endpoint metadata and conversion settings.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/lost-items/auto-convert",
        "description": "Automatically convert overdue items to lost",
        "method": "POST",
        "required_fields": ["threshold_days"],
        "optional_fields": ["dry_run"],
        "threshold_guidelines": {
            "30_days": "Standard threshold for most libraries",
            "45_days": "Extended grace period",
            "60_days": "Long-term overdue",
        },
        "dry_run": "Set to true to preview conversions without making changes",
        "notes": [
            "Identifies checkouts overdue beyond threshold",
            "Automatically marks them as lost",
            "Calculates and applies replacement charges",
            "Sends notifications to patrons",
            "Use dry_run=true to preview before committing",
            "Returns detailed results for each conversion",
        ],
    }



@router.get("/lost-items/found")
async def get_lost_items_found_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about processing found items.

    Returns endpoint metadata and found item handling.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/lost-items/found",
        "description": "Process a found item that was previously marked lost",
        "method": "POST",
        "required_fields": ["lost_record_id", "found_condition"],
        "optional_fields": ["resolution_notes", "send_notification"],
        "found_condition_options": ["new", "good", "fair", "poor", "damaged"],
        "workflow": [
            "1. Item previously marked as lost",
            "2. Item is found/returned",
            "3. Assess current condition",
            "4. Credit patron for charges (if paid)",
            "5. Return item to circulation or withdraw if damaged",
        ],
        "notes": [
            "Calculates appropriate credit for patron",
            "Credit based on condition and time elapsed",
            "Item restored to circulation if in good condition",
            "Damaged items may require repair or withdrawal",
            "Notification informs patron of credit",
        ],
    }



@router.get("/lost-items/mark")
async def get_lost_items_mark_info(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about marking items as lost.

    Returns endpoint metadata and loss type guidance.
    """
    return {
        "endpoint": "POST /staff/lost-damaged/lost-items/mark",
        "description": "Mark an item as lost",
        "method": "POST",
        "required_fields": ["checkout_id", "lost_type"],
        "optional_fields": [
            "report_notes",
            "custom_replacement_cost",
            "send_notification",
        ],
        "lost_types": {
            "lost_by_patron": "Patron reports item lost",
            "lost_in_transit": "Item lost during transfer/transit",
            "missing_from_shelf": "Item missing during inventory",
            "never_returned": "Long overdue, presumed lost",
        },
        "replacement_cost_calculation": [
            "1. Item price (from catalog or market value)",
            "2. Processing fee (library policy)",
            "3. Total = item price + processing fee",
        ],
        "notes": [
            "Creates lost item record",
            "Calculates replacement cost automatically",
            "Creates fine/charge for patron",
            "Sends notification to patron if requested",
            "Custom replacement cost overrides automatic calculation",
        ],
    }



@router.get("/lost-items/{record_id}/write-off")
async def get_lost_items_write_off_info(
    record_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get information about writing off a specific lost item.

    Returns lost item record details and write-off information.
    """
    from ...models.lost_damaged import LostItemRecord

    # Get the lost item record
    lost_record = await get_or_404(db, LostItemRecord, record_id, "Lost item record not found")

    can_write_off = lost_record.status.value in ["reported", "charged"]

    return {
        "endpoint": f"POST /staff/lost-damaged/lost-items/{record_id}/write-off",
        "description": "Write off a lost item that will not be recovered",
        "method": "POST",
        "lost_item": {
            "id": lost_record.id,
            "status": lost_record.status.value,
            "lost_type": lost_record.lost_type.value,
            "replacement_cost": str(lost_record.replacement_cost),
            "reported_at": lost_record.reported_at.isoformat() if lost_record.reported_at else None,
        },
        "can_write_off": can_write_off,
        "optional_fields": ["notes"],
        "notes": [
            "Write-off marks item as permanently lost",
            "Does not affect patron charges",
            "Updates item status for inventory tracking",
            "Use for items that will not be recovered",
            "Helpful after grace periods expire",
        ],
    }


# ============================================================================
# Dynamic Configuration Endpoints
# ============================================================================

class LostItemClassification(BaseModel):
    """Lost item classification option for form population."""
    value: str
    label: str
    description: str


@router.get("/config/loss-classifications", response_model=list[LostItemClassification])
async def get_loss_classifications(
    current_user: User = Depends(require_staff),
):
    """Get all available lost item classifications for form population.

    Returns the classifications staff can use when marking items as lost.
    """
    classifications = [
        LostItemClassification(
            value="lost_by_patron",
            label="Lost by Patron",
            description="Patron lost the item and reported it lost"
        ),
        LostItemClassification(
            value="lost_in_transit",
            label="Lost in Transit",
            description="Item was lost during delivery or return"
        ),
        LostItemClassification(
            value="missing",
            label="Missing from Collection",
            description="Item is missing from library shelves or storage"
        ),
        LostItemClassification(
            value="long_overdue",
            label="Long Overdue",
            description="Item is significantly overdue and presumed lost"
        ),
    ]
    return classifications

