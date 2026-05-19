# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from ._base import StrictInputSchema

from ..models.fine import (
    FineStatus,
    FineType,
    PaymentMethod,
    PaymentPlanFrequency,
    PaymentPlanStatus,
)
from ..models.fine_waiver import FineWaiverStatus


class FineBase(BaseModel):
    fine_type: FineType = FineType.overdue
    amount: Decimal = Field(..., gt=0, description="Fine amount in dollars")
    description: str | None = Field(None, max_length=1000)


class FineCreate(StrictInputSchema, FineBase):
    user_id: int
    checkout_id: int | None = None
    notes: str | None = Field(None, max_length=2000)


class FineUpdate(StrictInputSchema):
    description: str | None = Field(None, max_length=1000)
    notes: str | None = Field(None, max_length=2000)


class FinePayment(StrictInputSchema):
    amount: Decimal = Field(..., gt=0, description="Payment amount")
    payment_method: PaymentMethod = PaymentMethod.cash
    notes: str | None = Field(None, max_length=1000)


class FineWaive(StrictInputSchema):
    """Request to waive part or all of a fine.

    The existing minimum reason length stayed at 1 char for back-compat with
    callers that have already shipped. Front-end enforces 5+; the per-fine
    waiver UI surfaces a friendlier error before the server is asked.
    """

    reason: str = Field(
        ..., min_length=1, max_length=2000, description="Reason for waiving the fine"
    )
    amount: Decimal | None = Field(
        None,
        gt=0,
        description="Amount to waive (defaults to full outstanding balance)",
    )
    requires_approval: bool = Field(
        False,
        description="Force the waiver into pending_approval regardless of amount",
    )


class FineWaiverResponse(BaseModel):
    """Result of a waive request — describes the waiver record, not the fine."""

    model_config = ConfigDict(from_attributes=True)

    waiver_id: int
    fine_id: int
    amount_waived: Decimal
    remaining_balance: Decimal
    status: FineWaiverStatus
    waived_by: int | None
    waived_at: datetime | None
    approved_by: int | None = None
    approved_at: datetime | None = None
    reason: str


class FineWaiverListItem(BaseModel):
    """Row for the pending-waivers approval queue."""

    model_config = ConfigDict(from_attributes=True)

    waiver_id: int
    fine_id: int
    patron_id: int | None
    patron_name: str | None = None
    fine_amount: Decimal
    amount_waived: Decimal
    reason: str
    status: FineWaiverStatus
    waived_by_user_id: int | None
    waived_by_name: str | None = None
    waived_at: datetime | None
    requested_at: datetime


class FineWaiverListResponse(BaseModel):
    waivers: list[FineWaiverListItem]
    total_count: int


class FineWaiverDecision(StrictInputSchema):
    """Approver's optional note when approving or rejecting."""

    notes: str | None = Field(None, max_length=2000)


class FineResponse(BaseModel):
    id: int
    user_id: int
    checkout_id: int | None
    fine_type: FineType
    status: str
    amount: Decimal
    amount_paid: Decimal
    balance: Decimal
    description: str | None
    notes: str | None
    created_at: datetime | None = None
    paid_at: datetime | None
    waived_at: datetime | None
    waived_by_id: int | None

    patron_name: str | None = None
    patron_email: str | None = None
    patron_library_card: str | None = None

    class Config:
        from_attributes = True


class FineListResponse(BaseModel):
    fines: list[FineResponse]
    total_count: int
    total_unpaid: Decimal


class FineSummary(BaseModel):
    total_outstanding: Decimal
    total_paid: Decimal
    outstanding_count: int
    paid_count: int


# ==================== Payment History Schemas ====================


class PaymentHistoryCreate(StrictInputSchema):
    """Schema for recording a payment."""
    amount: Decimal = Field(..., gt=0, description="Payment amount")
    payment_method: PaymentMethod = PaymentMethod.cash
    notes: str | None = Field(None, max_length=1000)


class PaymentHistoryResponse(BaseModel):
    """Response schema for payment history records."""
    id: int
    fine_id: int
    user_id: int | None
    amount: Decimal
    payment_method: PaymentMethod
    notes: str | None
    receipt_number: str | None
    processed_by_id: int | None
    processed_by_name: str | None = None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class PaymentHistoryListResponse(BaseModel):
    """List response for payment history."""
    payments: list[PaymentHistoryResponse]
    total_count: int
    total_amount: Decimal


# ==================== Partial Payment Schemas ====================


class PartialPaymentRequest(StrictInputSchema):
    """Request schema for making a partial payment on a fine."""
    amount: Decimal = Field(..., gt=0, description="Payment amount")
    payment_method: PaymentMethod = PaymentMethod.cash
    notes: str | None = Field(None, max_length=1000)


class PartialPaymentResponse(BaseModel):
    """Response schema for partial payment including updated fine and receipt."""
    fine: FineResponse
    payment: PaymentHistoryResponse
    receipt_number: str


# ==================== Payment Plan Schemas ====================


class PaymentPlanCreate(StrictInputSchema):
    """Schema for creating a payment plan."""
    total_amount: Decimal = Field(..., gt=0, description="Total amount to be paid")
    installment_amount: Decimal = Field(..., gt=0, description="Amount per installment")
    frequency: PaymentPlanFrequency = PaymentPlanFrequency.monthly
    reminder_enabled: bool = True
    notes: str | None = Field(None, max_length=2000)


class PaymentPlanUpdate(StrictInputSchema):
    """Schema for updating a payment plan."""
    installment_amount: Decimal | None = Field(None, gt=0)
    frequency: PaymentPlanFrequency | None = None
    reminder_enabled: bool | None = None
    status: PaymentPlanStatus | None = None
    notes: str | None = Field(None, max_length=2000)


class PaymentPlanResponse(BaseModel):
    """Response schema for payment plans."""
    id: int
    user_id: int
    total_amount: Decimal
    installment_amount: Decimal
    frequency: PaymentPlanFrequency
    status: PaymentPlanStatus
    amount_paid: Decimal
    remaining_balance: Decimal
    payments_made: int
    total_payments_expected: int
    progress_percentage: float
    start_date: datetime
    next_payment_date: datetime | None
    completed_at: datetime | None
    reminder_enabled: bool
    last_reminder_sent: datetime | None
    notes: str | None
    created_by_id: int | None
    created_by_name: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None

    class Config:
        from_attributes = True


class PaymentPlanListResponse(BaseModel):
    """List response for payment plans."""
    payment_plans: list[PaymentPlanResponse]
    total_count: int


# ==================== Receipt Schemas ====================


class ReceiptData(BaseModel):
    """Schema for receipt generation."""
    receipt_number: str
    payment_date: datetime
    payment_amount: Decimal
    payment_method: PaymentMethod

    # Patron info
    patron_id: int
    patron_name: str
    patron_email: str | None
    patron_library_card: str | None

    # Fine details
    fine_id: int
    fine_type: FineType
    fine_description: str | None
    original_fine_amount: Decimal
    amount_paid_before: Decimal
    amount_paid_now: Decimal
    remaining_balance: Decimal

    # Staff info
    staff_id: int
    staff_name: str

    # Library info
    library_name: str = "Lone Star Collective"
    library_address: str | None = None
    library_phone: str | None = None


# ==================== Fine Analytics Schemas ====================


class FineAnalyticsByType(BaseModel):
    """Fine breakdown by type."""
    fine_type: FineType
    count: int
    total_amount: Decimal
    percentage: float


class FineAccumulationPoint(BaseModel):
    """Data point for fine accumulation over time."""
    date: str  # YYYY-MM format
    amount: Decimal
    count: int


class PatronFinePatterns(BaseModel):
    """Identified patterns in patron fine history."""
    frequent_late_returns: bool
    average_days_overdue: float | None
    most_common_fine_type: FineType | None
    total_lifetime_fines: Decimal
    total_lifetime_paid: Decimal
    average_fine_amount: Decimal | None


class FineAnalyticsResponse(BaseModel):
    """Complete fine analytics for a patron."""
    patron_id: int
    patron_name: str

    # Summary
    current_balance: Decimal
    total_fines_count: int
    unpaid_fines_count: int

    # Breakdown by type
    breakdown_by_type: list[FineAnalyticsByType]

    # Accumulation over time (last 12 months)
    accumulation_history: list[FineAccumulationPoint]

    # Pattern analysis
    patterns: PatronFinePatterns

    # Comparison to average
    average_patron_balance: Decimal
    comparison_to_average: str  # "above", "below", "average"


class FineHistoryResponse(BaseModel):
    """Full fine history for a patron."""
    patron_id: int
    patron_name: str
    fines: list[FineResponse]
    payments: list[PaymentHistoryResponse]
    total_count: int
    total_fines_amount: Decimal
    total_paid_amount: Decimal
    current_balance: Decimal


# ==================== Fine Detail Schemas ====================


class FinePaymentDetail(BaseModel):
    id: int
    amount: Decimal
    payment_method: str
    notes: str | None = None
    receipt_number: str | None = None
    processed_by_name: str | None = None
    created_at: datetime | None = None
    model_config = ConfigDict(from_attributes=True)


class FineDetailItem(BaseModel):
    """A fine with full context — item, checkout timeline, payments, explanation."""
    id: int
    fine_type: str
    status: str
    amount: Decimal
    amount_paid: Decimal
    balance: Decimal
    description: str | None = None
    notes: str | None = None
    created_at: datetime | None = None
    paid_at: datetime | None = None
    waived_at: datetime | None = None
    waived_by_name: str | None = None
    # Item context
    item_title: str | None = None
    item_author: str | None = None
    item_type: str | None = None
    item_barcode: str | None = None
    # Checkout timeline
    checked_out_at: datetime | None = None
    due_date: datetime | None = None
    returned_at: datetime | None = None
    # Computed
    explanation: str
    # Expandable detail
    payments: list[FinePaymentDetail] = []

    model_config = ConfigDict(from_attributes=True)


class FineDetailResponse(BaseModel):
    patron_id: int
    patron_name: str
    patron_email: str | None = None
    total_fines: int
    total_outstanding: Decimal
    fines: list[FineDetailItem]
