# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime
from typing import Optional, Dict, Any

from pydantic import BaseModel

from ..models.circulation import CheckoutStatus, HoldStatus


class CheckoutCreate(BaseModel):
    item_id: int


class CheckoutResponse(BaseModel):
    id: int
    user_id: int
    item_id: int
    status: CheckoutStatus
    checked_out_at: datetime
    due_date: datetime
    returned_at: datetime | None = None
    renewal_count: int = 0
    renewals_remaining: int = 0  # Number of remaining renewals (max_renewals - renewal_count)

    # Include item details for convenience
    item_title: str | None = None
    item_author: str | None = None

    class Config:
        from_attributes = True


class CheckoutReturn(BaseModel):
    checkout_id: int


class HoldCreate(BaseModel):
    item_id: int
    pickup_location_id: int | None = None


class HoldCancel(BaseModel):
    reason: str = ""


class HoldResponse(BaseModel):
    id: int
    user_id: int
    item_id: int
    status: HoldStatus
    position: int | None = None
    queue_position: int | None = None  # Queue position for pending holds, None otherwise
    pickup_location_id: int | None = None
    created_at: datetime | None = None
    notified_at: datetime | None = None
    expires_at: datetime | None = None

    # Cancellation metadata
    cancelled_at: datetime | None = None
    cancellation_reason: str | None = None
    cancelled_by: str | None = None

    # Smart hold shelf fields
    shelf_slot: str | None = None
    patron_on_way: bool = False
    qr_pickup_code: str | None = None
    no_show_count: int = 0

    # Include item details for convenience
    item_title: str | None = None
    item_author: str | None = None

    class Config:
        from_attributes = True


class CirculationStats(BaseModel):
    active_checkouts: int
    pending_holds: int
    overdue_items: int


class HoldAgingBracket(BaseModel):
    """Count of holds in a specific time bracket."""
    bracket_label: str  # e.g., "0-7 days", "7-14 days", "14-30 days", "30+ days"
    min_days: int
    max_days: int | None  # None for unbounded (30+ days)
    count: int


class HoldAgingReport(BaseModel):
    """Overall metrics and breakdown of hold wait times."""
    total_pending_holds: int
    average_wait_days: float
    longest_wait_days: int
    brackets: list[HoldAgingBracket]

    # Optional filter information
    filtered_by_item_id: int | None = None
    filtered_by_location: str | None = None
    filtered_by_date_from: datetime | None = None
    filtered_by_date_to: datetime | None = None


class PullListItem(BaseModel):
    """Individual item in the pull list for staff to retrieve from shelves."""

    hold_id: int
    item_id: int
    item_title: str
    item_author: str | None = None
    call_number: str | None = None
    shelf_location: str | None = None
    barcode: str | None = None
    patron_name: str
    patron_initials: str  # Initials only (e.g., "JD" for John Doe)
    patron_library_card: str | None = None
    hold_expires_at: datetime | None = None
    hold_created_at: datetime
    days_until_expiry: int | None = None  # Days remaining to pickup
    shelf_slot: str | None = None
    patron_on_way: bool = False
    qr_pickup_code: str | None = None
    no_show_count: int = 0

    class Config:
        from_attributes = True


class LocationGroup(BaseModel):
    """Group of pull list items by location."""

    location: str
    items: list[PullListItem]
    item_count: int


class PullListResponse(BaseModel):
    """Response containing pull list items grouped by location."""

    locations: list[LocationGroup]
    total_items: int
    generated_at: datetime


class ProblemResolutionRequest(BaseModel):
    """Request to resolve a checkout problem with an action."""

    problem_type: str  # e.g., "on_hold", "fine_balance", "card_expired"
    action_type: str  # e.g., "override", "waive", "pay", "swap_item"
    input_data: Optional[Dict[str, Any]] = None  # Action-specific input (amount, reason, etc.)


class ProblemResolutionResponse(BaseModel):
    """Response after executing a problem resolution action."""

    success: bool
    message: str
    action_type: str
    problem_type: str
    additional_data: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


# =============================================================================
# Smart Hold Shelf Schemas
# =============================================================================


class ShelfSlotAssignment(BaseModel):
    """Response after assigning a shelf slot to a hold."""
    hold_id: int
    shelf_slot: str
    qr_pickup_code: str


class PatronOnWayRequest(BaseModel):
    """Request from patron indicating they are on their way."""
    hold_id: int


class PatronOnWayResponse(BaseModel):
    """Response after marking patron on way."""
    hold_id: int
    patron_on_way: bool
    extended_expires_at: datetime | None = None
    message: str


class NoShowRecord(BaseModel):
    """No-show tracking record for a patron."""
    patron_id: int
    patron_name: str
    total_no_shows: int
    recent_no_show_holds: list[int]


class ExpiringHoldItem(BaseModel):
    """A hold that is expiring soon, sorted to front of shelf."""
    hold_id: int
    item_id: int
    item_title: str
    item_author: str | None = None
    patron_name: str
    patron_initials: str
    shelf_slot: str | None = None
    expires_at: datetime | None = None
    hours_until_expiry: float | None = None
    patron_on_way: bool = False
    patron_library_card: str | None = None

    class Config:
        from_attributes = True


class ExpiringHoldsResponse(BaseModel):
    """Daily list of holds expiring soon for staff action."""
    holds: list[ExpiringHoldItem]
    total_expiring: int
    generated_at: datetime


class QrPickupRequest(BaseModel):
    """Request to validate a QR-code based self-pickup."""
    qr_code: str


class QrPickupResponse(BaseModel):
    """Response after QR-code validation for self-pickup."""
    valid: bool
    hold_id: int | None = None
    item_title: str | None = None
    patron_name: str | None = None
    shelf_slot: str | None = None
    message: str


class HoldShelfSlipData(BaseModel):
    """Data for printing a one-scan hold shelf slip."""
    hold_id: int
    item_title: str
    item_author: str | None = None
    call_number: str | None = None
    patron_initials: str
    patron_name: str
    shelf_slot: str | None = None
    expires_at: datetime | None = None
    qr_pickup_code: str | None = None
    barcode: str | None = None
    pickup_location: str | None = None


class HoldShelfCapacityAlert(BaseModel):
    """Alert when hold shelf capacity is nearing limits."""
    branch_id: int
    branch_name: str
    ready_holds_count: int
    capacity_limit: int
    capacity_percentage: float
    is_at_capacity: bool
    is_over_warning: bool
    warning_threshold_percentage: float
    available_slots: int
    expiring_today_count: int
    expiring_tomorrow_count: int


class ReQueueResult(BaseModel):
    """Result after re-queuing a hold that wasn't picked up."""
    hold_id: int
    new_position: int
    no_show_count: int
    message: str


class PatronOnWayStatusItem(BaseModel):
    """Status item for a hold the patron is on their way to pick up."""
    hold_id: int
    item_title: str | None = None
    item_author: str | None = None
    shelf_slot: str | None = None
    expires_at: datetime | None = None
    qr_pickup_code: str | None = None
    is_ready: bool
    estimated_wait_time_minutes: int


class PatronOnWayStatusResponse(BaseModel):
    """Response containing real-time shelf readiness for patron's on-way holds."""
    on_way_holds: list[PatronOnWayStatusItem]
    total_on_way_count: int
    all_items_ready: bool


class OnWayCancelResponse(BaseModel):
    """Response after cancelling a patron's on-way signal."""
    hold_id: int
    patron_on_way: bool
    message: str



class ShelfSlotUpdateRequest(BaseModel):
    """Request to manually update a hold's shelf slot assignment."""
    shelf_slot: str | None = None


class ShelfSlotUpdateResponse(BaseModel):
    """Response after updating a hold's shelf slot."""
    hold_id: int
    shelf_slot: str | None = None
    message: str


class FulfillHoldResponse(BaseModel):
    """Response after marking a hold as picked up / fulfilled."""
    hold_id: int
    status: str
    message: str


class StaffPatronOnWayToggleResponse(BaseModel):
    """Response after staff toggles patron-on-way flag."""
    hold_id: int
    patron_on_way: bool
    message: str
