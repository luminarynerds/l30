"""Knowledge Base model for library staff to share expertise."""

from sqlalchemy import (JSON, Boolean, Column, DateTime, ForeignKey, Index,
                        Integer, String, Text)
from sqlalchemy.sql import func

from ..core.database import Base


class KnowledgeEntry(Base):
    """
    Knowledge Base Entry - staff-curated information for patrons.

    Categories:
    - read_alike: Book recommendations (if you liked X, try Y)
    - faq: Frequently asked questions
    - community: Local information and resources
    - gardening: Seed library and gardening tips
    - local_history: Community history and stories
    """

    __tablename__ = "knowledge_entries"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(50), index=True, nullable=False)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)

    # Additional structured data (JSON)
    entry_metadata = Column(JSON, nullable=True)

    # For read-alikes specifically
    if_you_liked = Column(String(200), nullable=True)
    if_you_liked_author = Column(String(200), nullable=True)
    then_try = Column(String(200), nullable=True)
    then_try_author = Column(String(200), nullable=True)
    reason = Column(Text, nullable=True)

    # Search and discovery
    tags = Column(String(500), nullable=True)  # comma-separated
    is_featured = Column(Boolean, default=False, nullable=False)

    # Audit fields
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    added_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    added_by_name = Column(String(100), nullable=True)  # Display name like "Patty"

    # Stats
    view_count = Column(Integer, default=0, nullable=False)
    helpful_count = Column(Integer, default=0, nullable=False)

    def __repr__(self) -> str:
        return f"<KnowledgeEntry(category='{self.category}', title='{self.title}')>"


# Create indexes
Index(
    "idx_knowledge_category_featured",
    KnowledgeEntry.category,
    KnowledgeEntry.is_featured,
)
Index("idx_knowledge_readalike", KnowledgeEntry.if_you_liked, KnowledgeEntry.then_try)
