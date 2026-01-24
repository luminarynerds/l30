"""Strategic Planning models for board governance."""

import enum

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Integer, String,
                        Text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class PlanStatus(str, enum.Enum):
    """Strategic plan status."""

    DRAFT = "draft"
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class GoalStatus(str, enum.Enum):
    """Goal progress status."""

    NOT_STARTED = "not_started"
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    DELAYED = "delayed"
    COMPLETED = "completed"


class StrategicPlan(Base):
    """Library strategic plan with mission, vision, and goals."""

    __tablename__ = "strategic_plans"

    id = Column(Integer, primary_key=True, index=True)

    # Plan basics
    title = Column(String(300), nullable=False)
    description = Column(Text)

    # Time period (e.g., 2025-2028)
    period_start = Column(DateTime(timezone=True), nullable=False)
    period_end = Column(DateTime(timezone=True), nullable=False)

    # Strategic framework
    mission = Column(Text)  # Library's mission statement
    vision = Column(Text)  # Future vision
    values = Column(JSONB, default=list)  # Core values as list of strings

    # Status - using String to avoid enum complexity
    status = Column(String(20), default="draft", nullable=False)

    # Review tracking
    last_reviewed = Column(DateTime(timezone=True))
    next_review = Column(DateTime(timezone=True))

    # === NEW: Public display fields ===
    hero_image_url = Column(String(500))  # Hero image for public page
    story_intro = Column(Text)  # Narrative intro for public "Our Story" page
    # History timeline - key moments in library history
    # Format: [{"year": 1952, "title": "Founded", "description": "...", "image_url": "..."}]
    history_timeline = Column(JSONB, default=list)

    # Audit
    created_by_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    goals = relationship(
        "StrategicGoal", back_populates="plan", cascade="all, delete-orphan"
    )
    milestones = relationship(
        "StrategicMilestone", back_populates="plan", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<StrategicPlan {self.title}>"


class StrategicGoal(Base):
    """Individual goal within a strategic plan."""

    __tablename__ = "strategic_goals"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(
        Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False
    )

    # Goal details
    title = Column(String(300), nullable=False)
    description = Column(Text)
    category = Column(
        String(100)
    )  # e.g., "Community Engagement", "Collections", "Technology"

    # Timeline
    target_date = Column(DateTime(timezone=True))
    completed_date = Column(DateTime(timezone=True))

    # Progress - using String to avoid enum complexity
    progress = Column(Integer, default=0)  # 0-100 percentage
    status = Column(String(20), default="not_started", nullable=False)

    # Key metrics (JSON array)
    # Format: [{"name": "Circulation increase", "current": 5000, "target": 7500, "unit": "items/month"}]
    metrics = Column(JSONB, default=list)

    # Progress updates (JSON array for history)
    # Format: [{"date": "2025-01-15", "progress": 25, "note": "Completed phase 1"}]
    updates = Column(JSONB, default=list)

    # Assignment
    owner = Column(String(200))  # Person responsible
    owner_id = Column(Integer, ForeignKey("users.id"))

    # Priority (1=highest)
    priority = Column(Integer, default=3)

    # === NEW: Public and staff fields ===
    public_description = Column(Text)  # Simplified description for public view
    department = Column(
        String(100)
    )  # Which staff department owns this (e.g., "Youth Services", "Technical Services")
    staff_can_update = Column(
        Boolean, default=False
    )  # Allow staff to contribute progress updates
    is_public = Column(Boolean, default=True)  # Show on public page

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    plan = relationship("StrategicPlan", back_populates="goals")
    owner_user = relationship("User", foreign_keys=[owner_id])
    milestones = relationship("StrategicMilestone", back_populates="goal")

    def __repr__(self):
        return f"<StrategicGoal {self.title}>"


class StrategicMilestone(Base):
    """Milestones and achievements to celebrate."""

    __tablename__ = "strategic_milestones"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(
        Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False
    )
    goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="SET NULL"), nullable=True
    )

    # Milestone details
    title = Column(String(300), nullable=False)
    description = Column(Text)
    achieved_date = Column(DateTime(timezone=True))

    # Public celebration content
    celebration_text = Column(
        Text
    )  # Public-facing celebration message (e.g., "We did it!")
    impact_story = Column(Text)  # Community impact narrative
    photo_url = Column(String(500))  # Optional celebration image

    # Display settings
    is_public = Column(Boolean, default=True)  # Show on public page
    is_featured = Column(Boolean, default=False)  # Highlight on homepage
    display_order = Column(Integer, default=0)  # Order in timeline

    # Type of milestone
    milestone_type = Column(
        String(50), default="achievement"
    )  # achievement, anniversary, event, launch

    # Audit
    created_by_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    plan = relationship("StrategicPlan", back_populates="milestones")
    goal = relationship("StrategicGoal", back_populates="milestones")
    created_by = relationship("User", foreign_keys=[created_by_id])

    def __repr__(self):
        return f"<StrategicMilestone {self.title}>"
