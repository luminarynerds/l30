# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import relationship
from app.models.mixins import TimestampMixin
from sqlalchemy.sql import func

from ..core.database import Base


class Event(Base, TimestampMixin):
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

    # Actual attendance recorded after the event. Nullable on purpose:
    # NULL means "staff hasn't entered a number yet"; 0 means "nobody came".
    # Mirrors Program.actual_attendance for the events path used in PLS/IMLS
    # reporting (see usage_statistics_service.generate_program_statistics).
    attended_count = Column(Integer, nullable=True, default=None)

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

    # Event type — "standard" for regular events, "ama" for Author AMA sessions
    event_type = Column(String(50), nullable=False, default="standard", index=True)

    # MetisLib AMA session reference (only when event_type == "ama")
    metislib_ama_session_id = Column(Integer, nullable=True)

    # Indie author link (engagement platform)
    indie_author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True, index=True)
    indie_author = relationship("IndieAuthor", foreign_keys=[indie_author_id])

    # Branch hosting this event. SET NULL on branch delete so historical
    # events survive a branch closure without cascading deletion.
    branch_id = Column(
        Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True, index=True
    )

    # Accessibility flags — surfaced on the public event detail page so
    # patrons can see what's already provided without contacting staff.
    wheelchair_accessible = Column(Boolean, default=False, nullable=False, server_default="false")
    asl_provided = Column(Boolean, default=False, nullable=False, server_default="false")
    captioning_provided = Column(Boolean, default=False, nullable=False, server_default="false")
    assistive_listening = Column(Boolean, default=False, nullable=False, server_default="false")
    sensory_friendly = Column(Boolean, default=False, nullable=False, server_default="false")
    large_print_available = Column(Boolean, default=False, nullable=False, server_default="false")
    accessibility_notes = Column(Text, nullable=True)
