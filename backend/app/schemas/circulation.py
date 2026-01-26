from datetime import datetime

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

    # Include item details for convenience
    item_title: str | None = None
    item_author: str | None = None

    class Config:
        from_attributes = True


class CheckoutReturn(BaseModel):
    checkout_id: int


class HoldCreate(BaseModel):
    item_id: int


class HoldResponse(BaseModel):
    id: int
    user_id: int
    item_id: int
    status: HoldStatus
    position: int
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
