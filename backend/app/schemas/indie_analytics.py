"""Pydantic schemas for indie author analytics (engagement platform)."""
from typing import Optional
from decimal import Decimal
from pydantic import BaseModel


class TimeseriesPoint(BaseModel):
    date: str
    count: int = 0


class BorrowTimeseries(BaseModel):
    period: str
    timeseries: list[TimeseriesPoint]
    total: int = 0


class FollowerStats(BaseModel):
    total: int = 0
    timeseries: list[TimeseriesPoint] = []


class TopBook(BaseModel):
    ebook_id: int
    title: str
    cover_url: Optional[str] = None
    borrows: int = 0
    favorites: int = 0
    avg_rating: Optional[float] = None
    earnings: float = 0.0


class EngagementSummary(BaseModel):
    favorites: int = 0
    reading_list_appearances: int = 0
    update_reactions: int = 0
    new_followers: int = 0


class EarningsPoint(BaseModel):
    date: str
    amount: float = 0.0


class EarningsTimeseries(BaseModel):
    period: str
    timeseries: list[EarningsPoint]
    total: float = 0.0


class EventPerformance(BaseModel):
    event_id: int
    event_title: str
    start_time: Optional[str] = None
    rsvp_count: int = 0
    questions_count: int = 0
