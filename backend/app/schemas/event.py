from datetime import datetime

from pydantic import BaseModel, Field


class EventBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: str | None = Field(None, max_length=10000)
    start_time: datetime
    end_time: datetime | None = None
    location: str | None = Field(None, max_length=500)
    is_virtual: bool | None = False
    virtual_link: str | None = Field(None, max_length=2048)
    audience: str | None = Field(None, max_length=255)
    category: str | None = Field(None, max_length=100)
    max_attendees: int | None = None
    registration_required: bool = False
    image_url: str | None = Field(None, max_length=2048)


class EventCreate(EventBase):
    pass


class EventResponse(EventBase):
    id: int
    is_published: bool
    created_at: datetime

    class Config:
        from_attributes = True
