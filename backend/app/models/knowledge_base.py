"""Knowledge Base model for library staff to share expertise."""
from enum import Enum
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Boolean, Index, Enum as SQLEnum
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
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    added_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    added_by_name = Column(String(100), nullable=True)  # Display name like "Patty"

    # Stats
    view_count = Column(Integer, default=0, nullable=False)
    helpful_count = Column(Integer, default=0, nullable=False)

    def __repr__(self) -> str:
        return f"<KnowledgeEntry(category='{self.category}', title='{self.title}')>"


# Create indexes
Index('idx_knowledge_category_featured', KnowledgeEntry.category, KnowledgeEntry.is_featured)
Index('idx_knowledge_readalike', KnowledgeEntry.if_you_liked, KnowledgeEntry.then_try)


# Staff Knowledge Base Models

class StaffKnowledgeArticle(Base):
    """Staff-written knowledge articles for internal library operations."""
    __tablename__ = "staff_knowledge_articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(100), index=True, nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    is_published = Column(Boolean, default=False, nullable=False)
    view_count = Column(Integer, default=0, nullable=False)


class ArticleVersion(Base):
    """Version history for staff knowledge articles."""
    __tablename__ = "article_versions"

    id = Column(Integer, primary_key=True, index=True)
    article_id = Column(Integer, ForeignKey("staff_knowledge_articles.id"), nullable=False)
    version_number = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)


class DecisionTree(Base):
    """Decision tree for staff troubleshooting guides."""
    __tablename__ = "decision_trees"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    root_node_id = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class VideoTutorial(Base):
    """Video tutorials for staff training."""
    __tablename__ = "video_tutorials"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=True)
    video_url = Column(String(500), nullable=False)
    duration_seconds = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class OnboardingChecklist(Base):
    """Onboarding checklists for new staff."""
    __tablename__ = "onboarding_checklists"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    items = Column(JSON, nullable=False)  # List of checklist items
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class StaffQA(Base):
    """Question and answer knowledge base for staff."""
    __tablename__ = "staff_qa"

    id = Column(Integer, primary_key=True, index=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    category = Column(String(100), index=True, nullable=False)
    asked_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class ArticleBookmark(Base):
    """Staff bookmarks for knowledge articles."""
    __tablename__ = "article_bookmarks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    article_id = Column(Integer, ForeignKey("staff_knowledge_articles.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class KnowledgeContentFlag(Base):
    """Flags for content that needs review or updating."""
    __tablename__ = "knowledge_content_flags"

    id = Column(Integer, primary_key=True, index=True)
    article_id = Column(Integer, ForeignKey("staff_knowledge_articles.id"), nullable=False)
    flag_reason = Column(String(200), nullable=False)
    reported_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
