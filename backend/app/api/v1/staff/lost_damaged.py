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

from ....core.database import get_db
from ....models.inventory import ItemCondition, DamageType
from ....models.lost_damaged import (
    LostItemStatus, LostItemType,
    DamagedItemStatus, DamageSeverity,
    ClaimDisputeStatus
)
from ....models.user import User
from ....schemas.lost_damaged import (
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
from ....services.lost_item_workflow_service import LostItemWorkflowService
from ....services.damaged_item_workflow_service import DamagedItemWorkflowService
from ....services.claims_returned_service import ClaimsReturnedService
from ....services.lost_damaged_reports_service import LostDamagedReportsService
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff/lost-damaged", tags=["staff-lost-damaged"])


# ============================================================================
# Lost Item Endpoints
# ============================================================================

@router.post("/lost-items/mark", response_model=LostItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def mark_item_lost(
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
        checkout_id=request.checkout_id,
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


@router.post("/lost-items/found", response_model=FoundItemResponse)
async def process_found_item(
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
        lost_record_id=request.lost_record_id,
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


@router.post("/lost-items/{record_id}/write-off", response_model=LostItemWorkflowResponse)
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


@router.post("/lost-items/auto-convert", response_model=AutoConvertOverdueResponse)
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

@router.post("/damaged-items/report", response_model=DamagedItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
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


@router.post("/damaged-items/assess", response_model=DamagedItemWorkflowResponse)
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


@router.post("/damaged-items/mending", response_model=DamagedItemWorkflowResponse, status_code=status.HTTP_201_CREATED)
async def send_to_mending(
    request: SendToMendingRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add a damaged item to the mending queue."""
    service = DamagedItemWorkflowService(db)
    result = await service.send_to_mending(
        damage_record_id=request.damage_record_id,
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


@router.post("/damaged-items/repair-complete", response_model=RepairCompletionResponse)
async def complete_repair(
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
        mending_entry_id=request.mending_entry_id,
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


@router.post("/damaged-items/withdraw", response_model=DamagedItemWorkflowResponse)
async def withdraw_damaged_item(
    request: WithdrawDamagedItemRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Withdraw a damaged item that cannot be repaired."""
    service = DamagedItemWorkflowService(db)
    result = await service.withdraw_damaged_item(
        damage_record_id=request.damage_record_id,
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
async def file_claim(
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


@router.post("/claims-returned/start-review", response_model=ClaimsReturnedWorkflowResponse)
async def start_review(
    request: StartReviewRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start reviewing a claims returned dispute."""
    service = ClaimsReturnedService(db)
    result = await service.start_review(
        dispute_id=request.dispute_id,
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


@router.post("/claims-returned/start-search", response_model=ClaimsReturnedWorkflowResponse)
async def start_search(
    request: StartSearchRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start searching for a claimed returned item."""
    service = ClaimsReturnedService(db)
    result = await service.start_search(
        dispute_id=request.dispute_id,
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


@router.post("/claims-returned/resolve", response_model=ClaimResolutionResponse)
async def resolve_claim(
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
        dispute_id=request.dispute_id,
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
    from ....models.lost_damaged import MendingQueue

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
    from ....models.lost_damaged import MendingQueue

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
async def get_bulk_mark_lost_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk/mark-lost operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk/mending-assign")
async def get_bulk_mending_assign_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk/mending-assign operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk/mending-priority")
async def get_bulk_mending_priority_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk/mending-priority operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/bulk/write-off")
async def get_bulk_write_off_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk/write-off operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/claims-returned/file")
async def get_claims_returned_file(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /claims-returned/file information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/claims-returned/resolve")
async def get_claims_returned_resolve(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /claims-returned/resolve information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/claims-returned/start-review")
async def get_claims_returned_start_review(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /claims-returned/start-review information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/claims-returned/start-search")
async def get_claims_returned_start_search(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /claims-returned/start-search information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/damaged-items/assess")
async def get_damaged_items_assess(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /damaged-items/assess information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/damaged-items/mending")
async def get_damaged_items_mending(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /damaged-items/mending information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/damaged-items/repair-complete")
async def get_damaged_items_repair_complete(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /damaged-items/repair-complete information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/damaged-items/report")
async def get_damaged_items_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /damaged-items/report information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/damaged-items/withdraw")
async def get_damaged_items_withdraw(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /damaged-items/withdraw information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/lost-items/auto-convert")
async def get_lost_items_auto_convert(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lost-items/auto-convert information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/lost-items/found")
async def get_lost_items_found(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lost-items/found information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/lost-items/mark")
async def get_lost_items_mark(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lost-items/mark information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/lost-items/{record_id}/write-off")
async def get_lost_items__record_id__write_off(
    record_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lost-items/{record_id}/write-off information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")

