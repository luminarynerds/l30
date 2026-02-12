"""Strategic Planning models for board governance."""

import enum

from sqlalchemy import (Boolean, Column, DateTime, Float, ForeignKey, Integer,
                        String, Text)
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

    # Sub-goals hierarchy
    parent_goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="SET NULL"), nullable=True
    )
    display_order = Column(Integer, default=0)  # Order within parent/plan

    # Approval workflow
    approval_status = Column(String(20), default="approved", nullable=False)
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    plan = relationship("StrategicPlan", back_populates="goals")
    owner_user = relationship("User", foreign_keys=[owner_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
    milestones = relationship("StrategicMilestone", back_populates="goal")
    # Self-referential relationship with lazy loading to prevent circular reference GC issues
    parent_goal = relationship(
        "StrategicGoal",
        remote_side="StrategicGoal.id",
        back_populates="sub_goals",
        lazy="select"
    )
    sub_goals = relationship(
        "StrategicGoal",
        back_populates="parent_goal",
        lazy="select"
    )
    comments = relationship(
        "StrategicComment", back_populates="goal", cascade="all, delete-orphan"
    )
    attachments = relationship(
        "StrategicAttachment", back_populates="goal", cascade="all, delete-orphan"
    )
    strategic_metrics = relationship(
        "StrategicMetric", back_populates="goal", cascade="all, delete-orphan"
    )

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

    # Approval workflow
    approval_status = Column(String(20), default="approved", nullable=False)
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)

    # Audit
    created_by_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    plan = relationship("StrategicPlan", back_populates="milestones")
    goal = relationship("StrategicGoal", back_populates="milestones")
    created_by = relationship("User", foreign_keys=[created_by_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
    attachments = relationship(
        "StrategicAttachment", back_populates="milestone", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<StrategicMilestone {self.title}>"


class StrategicComment(Base):
    """Comments and discussions on strategic goals."""

    __tablename__ = "strategic_comments"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="CASCADE"), nullable=False
    )
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    content = Column(Text, nullable=False)
    parent_id = Column(
        Integer, ForeignKey("strategic_comments.id", ondelete="CASCADE"), nullable=True
    )

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    goal = relationship("StrategicGoal", back_populates="comments")
    user = relationship("User", foreign_keys=[user_id])
    # Self-referential relationship with lazy loading to prevent circular reference GC issues
    parent = relationship(
        "StrategicComment",
        remote_side="StrategicComment.id",
        back_populates="replies",
        lazy="select"
    )
    replies = relationship(
        "StrategicComment",
        back_populates="parent",
        cascade="all, delete-orphan",
        lazy="select"
    )

    def __repr__(self):
        return f"<StrategicComment {self.id} on goal {self.goal_id}>"


class StrategicNotification(Base):
    """In-app notifications for strategic planning activities."""

    __tablename__ = "strategic_notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    # Notification content
    notification_type = Column(
        String(50), nullable=False
    )  # goal_risk, deadline, milestone, progress
    title = Column(String(300), nullable=False)
    message = Column(Text)
    link = Column(String(500))  # URL to related item

    # Related entities
    related_goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="SET NULL"), nullable=True
    )
    related_milestone_id = Column(
        Integer, ForeignKey("strategic_milestones.id", ondelete="SET NULL"), nullable=True
    )

    # Status
    is_read = Column(Boolean, default=False, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    related_goal = relationship("StrategicGoal", foreign_keys=[related_goal_id])
    related_milestone = relationship("StrategicMilestone", foreign_keys=[related_milestone_id])

    def __repr__(self):
        return f"<StrategicNotification {self.id} for user {self.user_id}>"


class StrategicAttachment(Base):
    """File attachments for goals and milestones."""

    __tablename__ = "strategic_attachments"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="CASCADE"), nullable=True
    )
    milestone_id = Column(
        Integer, ForeignKey("strategic_milestones.id", ondelete="CASCADE"), nullable=True
    )

    # File details
    filename = Column(String(300), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_type = Column(String(100))  # MIME type
    file_size = Column(Integer)  # Size in bytes

    # Audit
    uploaded_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    goal = relationship("StrategicGoal", back_populates="attachments")
    milestone = relationship("StrategicMilestone", back_populates="attachments")
    uploaded_by = relationship("User", foreign_keys=[uploaded_by_id])

    def __repr__(self):
        return f"<StrategicAttachment {self.filename}>"


class StrategicMetric(Base):
    """Enhanced metrics with tracking capabilities for strategic goals."""

    __tablename__ = "strategic_metrics"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(
        Integer, ForeignKey("strategic_goals.id", ondelete="CASCADE"), nullable=False
    )

    # Metric definition
    name = Column(String(200), nullable=False)
    description = Column(Text)
    unit = Column(String(50))  # e.g., "items/month", "%", "count"

    # Values
    target_value = Column(Float)
    current_value = Column(Float)
    baseline_value = Column(Float)

    # Data tracking
    data_source = Column(String(200))  # Where the data comes from
    update_frequency = Column(String(50))  # daily, weekly, monthly, quarterly
    last_updated = Column(DateTime(timezone=True))

    # Relationships
    goal = relationship("StrategicGoal", back_populates="strategic_metrics")
    history = relationship(
        "StrategicMetricHistory", back_populates="metric", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<StrategicMetric {self.name}>"


class StrategicMetricHistory(Base):
    """Historical tracking of metric values over time."""

    __tablename__ = "strategic_metric_history"

    id = Column(Integer, primary_key=True, index=True)
    metric_id = Column(
        Integer, ForeignKey("strategic_metrics.id", ondelete="CASCADE"), nullable=False
    )

    # Recorded value
    value = Column(Float, nullable=False)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
    recorded_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    metric = relationship("StrategicMetric", back_populates="history")
    recorded_by = relationship("User", foreign_keys=[recorded_by_id])

    def __repr__(self):
        return f"<StrategicMetricHistory {self.metric_id} at {self.recorded_at}>"


class StrategicGoalTemplate(Base):
    """Reusable templates for creating strategic goals."""

    __tablename__ = "strategic_goal_templates"

    id = Column(Integer, primary_key=True, index=True)

    # Template details
    name = Column(String(200), nullable=False)
    description = Column(Text)
    category = Column(String(100))  # e.g., "Community Engagement", "Collections"

    # Default configuration
    default_metrics = Column(JSONB, default=list)  # Pre-defined metrics structure
    suggested_timeline_months = Column(Integer)  # Suggested duration

    # Template type
    is_system_template = Column(Boolean, default=False)  # Built-in vs user-created

    def __repr__(self):
        return f"<StrategicGoalTemplate {self.name}>"


class StrategicAuditLog(Base):
    """Audit trail for all strategic planning changes."""

    __tablename__ = "strategic_audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    # Entity tracking
    entity_type = Column(String(100), nullable=False)  # e.g., "goal", "milestone", "plan"
    entity_id = Column(Integer, nullable=False)

    # Change details
    action = Column(String(50), nullable=False)  # create, update, delete, approve, etc.
    changes = Column(JSONB)  # Before/after values

    # User tracking
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    ip_address = Column(String(45))  # IPv4 or IPv6

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id])

    def __repr__(self):
        return f"<StrategicAuditLog {self.action} on {self.entity_type} {self.entity_id}>"
