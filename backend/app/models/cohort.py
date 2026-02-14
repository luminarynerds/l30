from enum import Enum

from app.models.mixins import TimestampMixin
from sqlalchemy import Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class CohortMemberRole(str, Enum):
    MEMBER = "member"
    LEAD = "lead"
    ADMIN = "admin"


class CohortMemberStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    PENDING = "pending"


class Cohort(Base):
    __tablename__ = "cohorts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    tags = Column(JSONB, default=list, nullable=False)
    created_by = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    # DISABLED: creator = relationship("User", foreign_keys=[created_by])
    # DISABLED: members = relationship(
        "CohortMember", back_populates="cohort", cascade="all, delete-orphan"
    )
    # DISABLED: trainings = relationship(
        "CohortTraining", back_populates="cohort", cascade="all, delete-orphan"
    )


class CohortMember(Base):
    __tablename__ = "cohort_members"

    id = Column(Integer, primary_key=True, index=True)
    cohort_id = Column(
        Integer, ForeignKey("cohorts.id", ondelete="CASCADE"), nullable=False
    )
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    role = Column(
        SQLEnum(CohortMemberRole), default=CohortMemberRole.MEMBER, nullable=False
    )
    status = Column(
        SQLEnum(CohortMemberStatus), default=CohortMemberStatus.ACTIVE, nullable=False
    )
    joined_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: cohort = relationship("Cohort", back_populates="members")
    # DISABLED: user = relationship("User")


class CohortTraining(Base):
    __tablename__ = "cohort_trainings"

    id = Column(Integer, primary_key=True, index=True)
    cohort_id = Column(
        Integer, ForeignKey("cohorts.id", ondelete="CASCADE"), nullable=False
    )
    course_id = Column(
        Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    due_date = Column(DateTime(timezone=True), nullable=True)
    assigned_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    # DISABLED: cohort = relationship("Cohort", back_populates="trainings")
    # DISABLED: course = relationship("Course")
