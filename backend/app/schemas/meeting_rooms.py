"""Meeting Room schemas for patron-facing room booking API."""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


class RoomResponse(BaseModel):
    """Room details for patron viewing."""
    id: int
    name: str
    description: Optional[str] = None
    branch_name: Optional[str] = None
    room_type: str
    capacity: int
    floor: Optional[str] = None
    room_number: Optional[str] = None
    amenities: Optional[List[str]] = []
    requires_approval: bool
    max_duration_minutes: int
    min_duration_minutes: int
    advance_booking_days: int
    image_url: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


class RoomListResponse(BaseModel):
    items: List[RoomResponse]
    total: int


class RoomAvailabilitySlot(BaseModel):
    start_time: datetime
    end_time: datetime
    is_available: bool


class RoomAvailabilityResponse(BaseModel):
    room_id: int
    date: str
    slots: List[RoomAvailabilitySlot]


class BookingCreateRequest(BaseModel):
    room_id: int
    start_time: datetime
    end_time: datetime
    purpose: Optional[str] = Field(None, max_length=500)
    attendee_count: int = Field(1, ge=1)
    equipment_requested: Optional[List[str]] = []
    contact_name: Optional[str] = Field(None, max_length=255)
    contact_email: Optional[str] = Field(None, max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=50)


class BookingResponse(BaseModel):
    id: int
    room_id: int
    patron_id: Optional[int] = None
    start_time: datetime
    end_time: datetime
    status: str
    purpose: Optional[str] = None
    attendee_count: int
    equipment_requested: Optional[List[str]] = []
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    checked_in_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class BookingListResponse(BaseModel):
    items: List[BookingResponse]
    total: int
    page: int
    per_page: int


class BookingApprovalRequest(BaseModel):
    notes: Optional[str] = Field(None, max_length=500)


class BookingDenyRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)
