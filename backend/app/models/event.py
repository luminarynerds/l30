from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.sql import func

from ..core.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=True)

    location = Column(String(255), nullable=True)
    is_virtual = Column(Boolean, default=False)
    virtual_link = Column(String(500), nullable=True)

    audience = Column(
        String(100), nullable=True
    )  # e.g., "All ages", "Adults", "Children"
    category = Column(
        String(100), nullable=True
    )  # e.g., "Book Club", "Story Time", "Workshop"

    # Tags for granular filtering (e.g., "crafts", "stem", "music", "outdoor")
    tags = Column(ARRAY(String(50)), nullable=True, default=list)

    max_attendees = Column(Integer, nullable=True)
    registration_required = Column(Boolean, default=False)

    image_url = Column(String(500), nullable=True)
    is_published = Column(Boolean, default=True)

    # Featured events support - displayed prominently at the top
    is_featured = Column(Boolean, default=False, index=True)

    # Series/recurring events grouping
    # Events with the same series_id are grouped together (e.g., "Summer Reading Week 1, 2, 3")
    series_id = Column(String(100), nullable=True, index=True)
    series_name = Column(String(255), nullable=True)  # Display name for the series

    # Social sharing metrics
    share_count = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
