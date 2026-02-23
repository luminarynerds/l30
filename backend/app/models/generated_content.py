"""
Generated Marketing Content Models

Stores AI-generated marketing materials created via the Marketing Hub.
Supports social posts, newsletter content, flyers, program promos, and event promos.
"""

from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    JSON,
    Boolean,
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ContentType(str, Enum):
    """Types of marketing content that can be generated."""
    SOCIAL_POST = "social_post"
    NEWSLETTER = "newsletter"
    FLYER = "flyer"
    PROGRAM_PROMO = "program_promo"
    EVENT_PROMO = "event_promo"


class GeneratedContent(Base):
    """
    AI-generated marketing content.

    Stores the generated text along with metadata about how it was created
    (prompt, system prompt, temperature, model) and what library data it
    references (reading program, event, campaign).
    """
    __tablename__ = "generated_marketing_content"

    id = Column(Integer, primary_key=True, index=True)

    # Content
    content_type = Column(
        SQLEnum(ContentType, name="marketing_content_type", create_type=False),
        nullable=False,
        index=True,
    )
    title = Column(String(200), nullable=True)
    generated_text = Column(Text, nullable=False)

    # Generation metadata
    user_prompt = Column(Text, nullable=False)
    system_prompt = Column(Text, nullable=True)
    model_used = Column(String(100), nullable=True)
    temperature = Column(Float, default=0.7)
    generation_time_ms = Column(Integer, nullable=True)

    # Source references (what library data was used as context)
    program_id = Column(Integer, nullable=True, index=True)
    event_id = Column(Integer, nullable=True, index=True)
    campaign_id = Column(
        Integer,
        ForeignKey("marketing_campaigns.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Context data snapshot (the program/event data at generation time)
    context_data = Column(JSON, nullable=True)

    # User actions
    is_favorite = Column(Boolean, default=False, nullable=False)
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    created_by = relationship("User")
    campaign = relationship("MarketingCampaign")

    __table_args__ = (
        Index("ix_gen_content_type_created", "content_type", "created_at"),
        Index("ix_gen_content_user_created", "created_by_id", "created_at"),
    )
