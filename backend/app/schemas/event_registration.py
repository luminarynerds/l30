from pydantic import BaseModel, EmailStr
from datetime import datetime


class RegistrationCreate(BaseModel):
    patron_name: str
    patron_email: EmailStr
    patron_phone: str | None = None


class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    user_id: int | None
    patron_name: str
    patron_email: str
    patron_phone: str | None
    registered_at: datetime
    status: str

    class Config:
        from_attributes = True


class MyEventRegistrationResponse(BaseModel):
    """Registration with event details for the patron's 'My Events' view."""
    id: int
    event_id: int
    status: str
    registered_at: datetime
    reminder_requested: bool = False
    event_title: str
    event_start_time: datetime
    event_end_time: datetime | None = None
    event_location: str | None = None
    event_category: str | None = None

    class Config:
        from_attributes = True


class RegistrationListResponse(BaseModel):
    registrations: list[RegistrationResponse]
    total: int
    spots_remaining: int | None
