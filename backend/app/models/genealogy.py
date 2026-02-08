"""Genealogy Research models for Little Schitt Creek Library.

Genealogy research resources, databases, and patron research tracking.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum as SQLEnum, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class ResearchType(str, enum.Enum):
    """Types of genealogy research."""
    ANCESTORS = "ancestors"
    DESCENDANTS = "descendants"
    COLLATERAL = "collateral"
    NAME_RESEARCH = "name_research"
    MIGRATION_PATTERNS = "migration_patterns"
    DNA = "dna"


class ResearchStatus(str, enum.Enum):
    """Status of research projects."""
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class GenealogyResearchProject(Base, TimestampMixin):
    """Patron genealogy research projects and tracking."""
    __tablename__ = "genealogy_research_projects"

    id = Column(Integer, primary_key=True, index=True)

    # Patron and project info
    patron_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    project_name = Column(String(255), nullable=False)
    description = Column(Text)

    # Research details
    research_type = Column(
        SQLEnum(ResearchType, name='research_type_enum', native_enum=False),
        nullable=False
    )
    status = Column(
        SQLEnum(ResearchStatus, name='research_status_enum', native_enum=False),
        default=ResearchStatus.ACTIVE,
        nullable=False
    )

    # Focus individuals
    primary_surname = Column(String(100), index=True)
    geographic_focus = Column(String(255))
    time_period = Column(String(100))

    # Progress tracking
    notes = Column(Text)
    sources_consulted = Column(Integer, default=0)
    last_updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id])
