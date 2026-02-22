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


class HoldResponse(BaseModel):
    id: int
    user_id: int
    item_id: int
    status: HoldStatus
    position: int
    pickup_location_id: int | None = None
    created_at: datetime
    notified_at: datetime | None = None
    expires_at: datetime | None = None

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
