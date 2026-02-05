from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ...core.database import Base


class AgendaItem(Base):
    __tablename__ = "agenda_items"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(
        Integer,
        ForeignKey("board_meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    parent_item_id = Column(Integer, ForeignKey("agenda_items.id"))

    item_number = Column(String(20), nullable=False)  # e.g., "1", "2.a", "3.b.i"
    title = Column(String(500), nullable=False)
    description = Column(Text)
    presenter = Column(String(200))
    estimated_duration_minutes = Column(Integer)

    sort_order = Column(Integer, nullable=False, default=0)

    requires_action = Column(Boolean, default=False)
    action_type = Column(String(100))  # e.g., "vote", "discussion", "information"
    action_taken = Column(Text)
    vote_result = Column(String(200))

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    meeting = relationship("BoardMeeting", back_populates="agenda_items")
    # Self-referential relationship with lazy loading to prevent circular reference GC issues
    parent_item = relationship(
        "AgendaItem",
        remote_side=[id],
        back_populates="sub_items",
        lazy="select"
    )
    sub_items = relationship(
        "AgendaItem",
        back_populates="parent_item",
        lazy="select"
    )
    created_by = relationship("User")
