from datetime import datetime

from pydantic import BaseModel, EmailStr


class RegistrationCreate(BaseModel):
    patron_name: str
    patron_email: EmailStr
    patron_phone: str | None = None


class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    patron_name: str
    patron_email: str
    patron_phone: str | None
    registered_at: datetime
    status: str

    class Config:
        from_attributes = True


class RegistrationListResponse(BaseModel):
    registrations: list[RegistrationResponse]
    total: int
    waitlist_count: int = 0
    spots_remaining: int | None
