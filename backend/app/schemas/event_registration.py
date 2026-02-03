from datetime import datetime

from pydantic import BaseModel


class RegistrationCreate(BaseModel):
    patron_name: str
    patron_email: str
    patron_phone: str | None = None
    reminder_requested: bool = False


class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    patron_name: str
    patron_email: str
    patron_phone: str | None
    registered_at: datetime
    status: str
    reminder_requested: bool = False
    waitlist_position: int | None = None  # Position on waitlist (1-based), None if confirmed

    class Config:
        from_attributes = True


class RegistrationListResponse(BaseModel):
    registrations: list[RegistrationResponse]
    total: int
    waitlist_count: int = 0
    spots_remaining: int | None
