from pydantic import BaseModel
from datetime import datetime


class EventBase(BaseModel):
    title: str
    description: str | None = None
    start_time: datetime
    end_time: datetime | None = None
    location: str | None = None
    is_virtual: bool | None = False
    virtual_link: str | None = None
    audience: str | None = None
    category: str | None = None
    max_attendees: int | None = None
    registration_required: bool = False
    image_url: str | None = None


class EventCreate(EventBase):
    pass


class EventResponse(EventBase):
    id: int
    is_published: bool
    created_at: datetime

    class Config:
        from_attributes = True
