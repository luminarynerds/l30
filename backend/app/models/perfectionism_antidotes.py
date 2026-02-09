"""Perfectionism Antidotes Models"""
from enum import Enum
from app.models.mixins import TimestampMixin
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, Float, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import relationship
from ..core.database import Base

class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class TaskStatus(str, Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    ABANDONED = "abandoned"

class PerfectionismTask(Base):
    __tablename__ = "perfectionism_tasks"
    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(SQLEnum(TaskPriority), default=TaskPriority.MEDIUM)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.ACTIVE, index=True)
    time_limit_minutes = Column(Integer, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now(), server_default=func.now(), index=True)
    # Note: organization_id FK exists but no Organization model defined yet
    user = relationship("User")

class TaskReflection(Base):
    __tablename__ = "task_reflections"
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("perfectionism_tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reflection_text = Column(Text, nullable=False)
    learning_points = Column(JSON, nullable=True)
    would_do_differently = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now(), server_default=func.now())
    user = relationship("User")
