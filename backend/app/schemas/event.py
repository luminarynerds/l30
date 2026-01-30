from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field, field_validator, model_validator


def ensure_timezone_aware(dt: datetime) -> datetime:
    """Ensure datetime is timezone-aware, assuming UTC if naive."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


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
    tags: list[str] | None = Field(None, description="Tags for granular filtering")
    max_attendees: int | None = Field(None, gt=0)
    registration_required: bool = False
    image_url: str | None = Field(None, max_length=2048)
    is_featured: Optional[bool] = Field(default=False, description="Whether the event is featured")
    series_id: str | None = Field(None, max_length=100)
    series_name: str | None = Field(None, max_length=255)

    @field_validator("start_time", mode="after")
    @classmethod
    def validate_start_time_tz(cls, v: datetime) -> datetime:
        return ensure_timezone_aware(v)

    @field_validator("end_time", mode="after")
    @classmethod
    def validate_end_time_tz(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return v
        return ensure_timezone_aware(v)

    @model_validator(mode="after")
    def validate_times(self) -> "EventBase":
        if self.end_time is not None and self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class EventCreate(EventBase):
    pass


class EventUpdate(EventBase):
    """Schema for updating events - same validation as create."""

    pass


class EventResponse(EventBase):
    id: int
    is_published: bool
    created_at: datetime

    class Config:
        from_attributes = True
