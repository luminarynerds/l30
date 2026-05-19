# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Schemas for Lost and Damaged Item Workflows API
"""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ============================================================================
# Enums as string literals for API documentation
# ============================================================================

class LostItemStatusEnum:
    REPORTED = "reported"
    CONFIRMED = "confirmed"
    CHARGED = "charged"
    FOUND = "found"
    WRITTEN_OFF = "written_off"
    DISPUTE_PENDING = "dispute_pending"


class LostItemTypeEnum:
    LOST_BY_PATRON = "lost_by_patron"
    LOST_IN_TRANSIT = "lost_in_transit"
    OVERDUE_CONVERSION = "overdue_conversion"
    CLAIMS_RETURNED = "claims_returned"
    MISSING_INVENTORY = "missing_inventory"


class DamagedItemStatusEnum:
    REPORTED = "reported"
    ASSESSMENT_PENDING = "assessment_pending"
    REPAIRABLE = "repairable"
    IN_MENDING = "in_mending"
    REPAIRED = "repaired"
    WITHDRAWN = "withdrawn"
    CHARGED = "charged"


class DamageSeverityEnum:
    MINOR = "minor"
    MODERATE = "moderate"
    SEVERE = "severe"
    TOTAL_LOSS = "total_loss"


class ClaimDisputeStatusEnum:
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    SEARCH_IN_PROGRESS = "search_in_progress"
    APPROVED = "approved"
    DENIED = "denied"
    ITEM_FOUND = "item_found"


# ============================================================================
# Lost Item Schemas
# ============================================================================

class ReplacementCostBreakdownResponse(BaseModel):
    """Breakdown of replacement cost calculation."""
    item_price: Decimal
    processing_fee: Decimal
    total: Decimal
    source: str

    class Config:
        from_attributes = True


class MarkItemLostRequest(StrictInputSchema):
    """Request to mark an item as lost."""
    checkout_id: int = Field(..., description="ID of the checkout to mark as lost")
    lost_type: str = Field(..., description="Type of loss: lost_by_patron, lost_in_transit, claims_returned, missing_inventory")
    report_notes: Optional[str] = Field(None, description="Notes about the lost item report")
    custom_replacement_cost: Optional[Decimal] = Field(None, gt=0, description="Override replacement cost")
    send_notification: bool = Field(True, description="Send notification to patron")


class LostItemRecordResponse(BaseModel):
    """Response for a lost item record."""
    id: int
    item_copy_id: Optional[int]
    checkout_id: Optional[int]
    catalog_item_id: Optional[int]
    patron_id: Optional[int]
    status: str
    lost_type: str
    item_price: Optional[Decimal]
    processing_fee: Optional[Decimal]
    replacement_cost: Optional[Decimal]
    credit_amount: Optional[Decimal]
    days_overdue_at_loss: Optional[int]
    report_notes: Optional[str]
    resolution_notes: Optional[str]
    reported_at: datetime
    confirmed_at: Optional[datetime]
    charged_at: Optional[datetime]
    found_at: Optional[datetime]
    written_off_at: Optional[datetime]
    last_known_location: Optional[str]
    # Related data
    patron_name: Optional[str] = None
    item_title: Optional[str] = None
    fine_amount: Optional[Decimal] = None
    fine_status: Optional[str] = None

    class Config:
        from_attributes = True


class LostItemWorkflowResponse(BaseModel):
    """Response from lost item workflow operations."""
    success: bool
    message: str
    lost_item_record: Optional[LostItemRecordResponse] = None
    replacement_cost: Optional[ReplacementCostBreakdownResponse] = None
    fine_id: Optional[int] = None
    notification_sent: bool = False


class ProcessFoundItemRequest(StrictInputSchema):
    """Request to process a found item."""
    lost_record_id: int = Field(..., description="ID of the lost item record")
    found_condition: str = Field("good", description="Condition of found item: new, good, fair, poor, damaged")
    resolution_notes: Optional[str] = Field(None, description="Notes about finding the item")
    send_notification: bool = Field(True, description="Send notification to patron")


class FoundItemResponse(BaseModel):
    """Response from processing a found item."""
    success: bool
    message: str
    lost_item_record: Optional[LostItemRecordResponse] = None
    credit_amount: Decimal = Decimal("0.00")
    item_restored: bool = False
    notification_sent: bool = False


class LostItemListRequest(StrictInputSchema):
    """Request parameters for listing lost items."""
    status: Optional[str] = None
    lost_type: Optional[str] = None
    patron_id: Optional[int] = None
    days_ago: Optional[int] = None
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)


class LostItemListResponse(BaseModel):
    """Response for lost item list."""
    items: List[LostItemRecordResponse]
    total: int
    limit: int
    offset: int


class AutoConvertOverdueRequest(StrictInputSchema):
    """Request for auto-converting overdue items to lost."""
    threshold_days: Optional[int] = Field(None, ge=1, le=365, description="Days overdue before marking lost")
    dry_run: bool = Field(False, description="Preview only, don't make changes")


class AutoConvertOverdueResponse(BaseModel):
    """Response from auto-converting overdue items."""
    processed_count: int
    dry_run: bool
    results: List[LostItemWorkflowResponse]


# ============================================================================
# Damaged Item Schemas
# ============================================================================

class ReportDamageRequest(StrictInputSchema):
    """Request to report damage to an item."""
    item_copy_id: int = Field(..., description="ID of the damaged item copy")
    damage_types: List[str] = Field(..., description="Types of damage: torn_pages, water_damage, etc.")
    damage_description: str = Field(..., min_length=10, description="Description of the damage")
    severity: str = Field(..., description="Severity: minor, moderate, severe, total_loss")
    checkout_id: Optional[int] = Field(None, description="Associated checkout if applicable")
    patron_id: Optional[int] = Field(None, description="Patron ID if known")
    is_patron_responsible: bool = Field(False, description="Is the patron responsible for damage")
    photo_urls: Optional[List[str]] = Field(None, description="URLs to damage photos")
    send_notification: bool = Field(True, description="Send notification if patron charged")


class DamageAssessmentResponse(BaseModel):
    """Assessment result for damaged item."""
    is_repairable: bool
    severity: str
    estimated_repair_cost: Decimal
    recommended_action: str
    patron_charge_amount: Decimal
    charge_percentage: Decimal


class DamagedItemRecordResponse(BaseModel):
    """Response for a damaged item record."""
    id: int
    item_copy_id: Optional[int]
    checkout_id: Optional[int]
    catalog_item_id: Optional[int]
    patron_id: Optional[int]
    status: str
    severity: str
    damage_types: Optional[List[str]]
    damage_description: str
    photo_urls: Optional[List[str]]
    assessment_notes: Optional[str]
    is_patron_responsible: bool
    estimated_repair_cost: Optional[Decimal]
    actual_repair_cost: Optional[Decimal]
    replacement_cost: Optional[Decimal]
    charge_amount: Optional[Decimal]
    repair_priority: Optional[int]
    repair_notes: Optional[str]
    reported_at: datetime
    assessed_at: Optional[datetime]
    resolved_at: Optional[datetime]
    # Related data
    patron_name: Optional[str] = None
    item_title: Optional[str] = None
    fine_status: Optional[str] = None

    class Config:
        from_attributes = True


class DamagedItemWorkflowResponse(BaseModel):
    """Response from damaged item workflow operations."""
    success: bool
    message: str
    damaged_item_record: Optional[DamagedItemRecordResponse] = None
    assessment: Optional[DamageAssessmentResponse] = None
    fine_id: Optional[int] = None
    mending_entry_id: Optional[int] = None
    notification_sent: bool = False


class CompleteAssessmentRequest(StrictInputSchema):
    """Request to complete damage assessment."""
    damage_record_id: int = Field(..., description="ID of the damage record")
    is_repairable: bool = Field(..., description="Can the item be repaired")
    charge_patron: bool = Field(False, description="Charge the patron for damage")
    charge_amount: Optional[Decimal] = Field(None, gt=0, description="Amount to charge")
    assessment_notes: Optional[str] = Field(None, description="Assessment notes")
    patron_responsibility_reason: Optional[str] = Field(None, description="Why patron is responsible")
    send_notification: bool = Field(True, description="Send notification to patron")


class SendToMendingRequest(StrictInputSchema):
    """Request to send damaged item to mending."""
    damage_record_id: int = Field(..., description="ID of the damage record")
    priority: int = Field(3, ge=1, le=5, description="Repair priority (1=urgent, 5=low)")
    repair_type: Optional[str] = Field(None, description="Type of repair needed")
    repair_instructions: Optional[str] = Field(None, description="Repair instructions")
    materials_needed: Optional[str] = Field(None, description="Materials required")
    estimated_time_hours: Optional[Decimal] = Field(None, gt=0, description="Estimated repair time")
    estimated_cost: Optional[Decimal] = Field(None, gt=0, description="Estimated repair cost")
    assigned_to_id: Optional[int] = Field(None, description="Staff member to assign repair")


class MendingQueueEntryResponse(BaseModel):
    """Response for a mending queue entry."""
    id: int
    damaged_item_record_id: int
    item_copy_id: Optional[int]
    priority: int
    queue_position: Optional[int]
    repair_type: Optional[str]
    repair_instructions: Optional[str]
    materials_needed: Optional[str]
    estimated_time_hours: Optional[Decimal]
    estimated_cost: Optional[Decimal]
    actual_cost: Optional[Decimal]
    is_in_progress: bool
    is_completed: bool
    added_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    notes: Optional[str]
    completion_notes: Optional[str]
    # Related data
    item_title: Optional[str] = None
    assigned_to_name: Optional[str] = None

    class Config:
        from_attributes = True


class CompleteRepairRequest(StrictInputSchema):
    """Request to complete a repair."""
    mending_entry_id: int = Field(..., description="ID of the mending queue entry")
    actual_cost: Optional[Decimal] = Field(None, ge=0, description="Actual repair cost")
    completion_notes: Optional[str] = Field(None, description="Notes about completed repair")
    new_condition: str = Field("good", description="Condition after repair: new, good, fair")


class RepairCompletionResponse(BaseModel):
    """Response from completing a repair."""
    success: bool
    message: str
    damaged_item_record: Optional[DamagedItemRecordResponse] = None
    item_restored: bool = False
    actual_cost: Decimal = Decimal("0.00")


class WithdrawDamagedItemRequest(StrictInputSchema):
    """Request to withdraw a damaged item."""
    damage_record_id: int = Field(..., description="ID of the damage record")
    withdrawal_reason: Optional[str] = Field(None, description="Reason for withdrawal")
    charge_patron: bool = Field(False, description="Charge patron replacement cost")
    charge_amount: Optional[Decimal] = Field(None, gt=0, description="Amount to charge")
    send_notification: bool = Field(True, description="Send notification to patron")


class DamagedItemListRequest(StrictInputSchema):
    """Request parameters for listing damaged items."""
    status: Optional[str] = None
    severity: Optional[str] = None
    patron_id: Optional[int] = None
    is_patron_responsible: Optional[bool] = None
    days_ago: Optional[int] = None
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)


class DamagedItemListResponse(BaseModel):
    """Response for damaged item list."""
    items: List[DamagedItemRecordResponse]
    total: int
    limit: int
    offset: int


class MendingQueueListRequest(StrictInputSchema):
    """Request parameters for listing mending queue."""
    include_completed: bool = Field(False, description="Include completed repairs")
    assigned_to_id: Optional[int] = None
    priority: Optional[int] = None
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)


class MendingQueueListResponse(BaseModel):
    """Response for mending queue list."""
    items: List[MendingQueueEntryResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Claims Returned Schemas
# ============================================================================

class FileClaimRequest(StrictInputSchema):
    """Request to file a claims returned dispute."""
    checkout_id: int = Field(..., description="ID of the checkout")
    patron_statement: str = Field(..., min_length=10, description="Patron's statement about returning the item")
    claimed_return_date: Optional[date] = Field(None, description="Date patron claims they returned item")
    claimed_return_location: Optional[str] = Field(None, description="Location patron claims they returned to")
    send_notification: bool = Field(True, description="Send notification to staff")


class ClaimsReturnedDisputeResponse(BaseModel):
    """Response for a claims returned dispute."""
    id: int
    lost_item_record_id: int
    item_copy_id: Optional[int]
    checkout_id: Optional[int]
    patron_id: Optional[int]
    status: str
    patron_statement: str
    claimed_return_date: Optional[date]
    claimed_return_location: Optional[str]
    investigation_notes: Optional[str]
    search_locations: Optional[List[str]]
    resolution: Optional[str]
    resolution_reason: Optional[str]
    credit_amount: Optional[Decimal]
    patron_previous_claims_count: int
    filed_at: datetime
    reviewed_at: Optional[datetime]
    resolved_at: Optional[datetime]
    # Related data
    patron_name: Optional[str] = None
    item_title: Optional[str] = None
    reviewer_name: Optional[str] = None

    class Config:
        from_attributes = True


class ClaimsReturnedWorkflowResponse(BaseModel):
    """Response from claims returned workflow operations."""
    success: bool
    message: str
    dispute: Optional[ClaimsReturnedDisputeResponse] = None
    notification_sent: bool = False


class StartReviewRequest(StrictInputSchema):
    """Request to start reviewing a dispute."""
    dispute_id: int = Field(..., description="ID of the dispute")
    initial_notes: Optional[str] = Field(None, description="Initial review notes")


class StartSearchRequest(StrictInputSchema):
    """Request to start searching for claimed returned item."""
    dispute_id: int = Field(..., description="ID of the dispute")
    search_locations: List[str] = Field(..., min_length=1, description="Locations to search")
    search_notes: Optional[str] = Field(None, description="Search notes")


class ResolveClaimRequest(StrictInputSchema):
    """Request to resolve a claims returned dispute."""
    dispute_id: int = Field(..., description="ID of the dispute")
    approved: bool = Field(..., description="Approve or deny the claim")
    resolution_reason: str = Field(..., min_length=10, description="Reason for resolution")
    item_found: bool = Field(False, description="Was the item found")
    credit_amount: Optional[Decimal] = Field(None, ge=0, description="Credit amount if applicable")
    send_notification: bool = Field(True, description="Send notification to patron")


class ClaimResolutionResponse(BaseModel):
    """Response from resolving a dispute."""
    success: bool
    message: str
    dispute: Optional[ClaimsReturnedDisputeResponse] = None
    credit_amount: Decimal = Decimal("0.00")
    item_found: bool = False
    notification_sent: bool = False


class PatronClaimsHistoryResponse(BaseModel):
    """Response for patron claims history."""
    patron_id: int
    total_claims: int
    claims_this_year: int
    approved_claims: int
    denied_claims: int
    pending_claims: int
    items_later_found: int
    is_at_risk: bool
    max_claims_allowed: int


class ClaimsListRequest(StrictInputSchema):
    """Request parameters for listing claims."""
    status: Optional[str] = None
    patron_id: Optional[int] = None
    days_ago: Optional[int] = None
    unresolved_only: bool = Field(False, description="Show only unresolved claims")
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)


class ClaimsListResponse(BaseModel):
    """Response for claims list."""
    items: List[ClaimsReturnedDisputeResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Reports Schemas
# ============================================================================

class FinancialSummaryResponse(BaseModel):
    """Financial summary for lost/damaged items."""
    total_charges: Decimal
    total_collected: Decimal
    total_outstanding: Decimal
    total_waived: Decimal
    total_credits: Decimal
    collection_rate: float
    period_start: datetime
    period_end: datetime


class ChargesByTypeResponse(BaseModel):
    """Charges broken down by type."""
    lost_item_charges: Decimal
    damaged_item_charges: Decimal
    processing_fees: Decimal
    total: Decimal


class FinancialDetailResponse(BaseModel):
    """Financial detail for a lost item."""
    lost_record_id: int
    patron_name: str
    item_title: str
    charge_date: datetime
    charge_amount: Decimal
    amount_paid: Decimal
    amount_waived: Decimal
    balance: Decimal
    status: str
    is_found: bool


class InventorySummaryResponse(BaseModel):
    """Inventory summary for lost/damaged items."""
    total_lost: int
    lost_by_patron: int
    lost_in_transit: int
    claims_returned: int
    total_damaged: int
    damaged_repairable: int
    damaged_withdrawn: int
    in_mending: int
    items_found: int
    period_start: datetime
    period_end: datetime


class LostByCategoryResponse(BaseModel):
    """Lost items by category."""
    item_type: str
    count: int
    total_value: Decimal
    percentage_of_total: float


class LostByLocationResponse(BaseModel):
    """Lost items by location."""
    location: str
    count: int
    total_value: Decimal
    percentage_of_total: float


class TrendDataResponse(BaseModel):
    """Trend data for a period."""
    period: str
    lost_count: int
    damaged_count: int
    charges: Decimal
    credits: Decimal
    net: Decimal


class PatronRiskReportResponse(BaseModel):
    """Patron risk report entry."""
    patron_id: int
    patron_name: str
    patron_email: Optional[str]
    lost_item_count: int
    damaged_item_count: int
    claims_returned_count: int
    total_charges: Decimal
    outstanding_balance: Decimal
    risk_score: int


class ReportDateRangeRequest(StrictInputSchema):
    """Request with date range for reports."""
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    location: Optional[str] = None


# ============================================================================
# Settings Schemas
# ============================================================================

class LostDamagedSettingsResponse(BaseModel):
    """Response for lost/damaged settings."""
    id: Optional[int] = None
    branch_id: Optional[int] = None
    branch_location: Optional[str] = None  # deprecated; use branch_id
    lost_item_processing_fee: Decimal
    default_replacement_cost: Decimal
    overdue_to_lost_days: int
    auto_convert_overdue_enabled: bool
    found_item_full_credit: bool
    found_item_credit_percentage: Decimal
    found_item_grace_period_days: int
    minor_damage_charge_percentage: Decimal
    moderate_damage_charge_percentage: Decimal
    severe_damage_charge_percentage: Decimal
    total_loss_charge_percentage: Decimal
    claims_returned_review_days: int
    max_claims_per_patron_year: int
    notify_patron_on_lost: bool
    notify_patron_on_damaged_charge: bool
    notify_patron_on_found: bool
    notify_staff_on_claims: bool
    is_active: bool

    class Config:
        from_attributes = True


class UpdateSettingsRequest(StrictInputSchema):
    """Request to update lost/damaged settings."""
    lost_item_processing_fee: Optional[Decimal] = Field(None, ge=0)
    default_replacement_cost: Optional[Decimal] = Field(None, ge=0)
    overdue_to_lost_days: Optional[int] = Field(None, ge=1, le=365)
    auto_convert_overdue_enabled: Optional[bool] = None
    found_item_full_credit: Optional[bool] = None
    found_item_credit_percentage: Optional[Decimal] = Field(None, ge=0, le=100)
    found_item_grace_period_days: Optional[int] = Field(None, ge=0)
    minor_damage_charge_percentage: Optional[Decimal] = Field(None, ge=0, le=100)
    moderate_damage_charge_percentage: Optional[Decimal] = Field(None, ge=0, le=100)
    severe_damage_charge_percentage: Optional[Decimal] = Field(None, ge=0, le=100)
    total_loss_charge_percentage: Optional[Decimal] = Field(None, ge=0, le=100)
    claims_returned_review_days: Optional[int] = Field(None, ge=1, le=365)
    max_claims_per_patron_year: Optional[int] = Field(None, ge=1, le=100)
    notify_patron_on_lost: Optional[bool] = None
    notify_patron_on_damaged_charge: Optional[bool] = None
    notify_patron_on_found: Optional[bool] = None
    notify_staff_on_claims: Optional[bool] = None
