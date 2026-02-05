"""Knowledge Base models for library staff expertise sharing and staff knowledge base."""

from enum import Enum
from sqlalchemy import (JSON, Boolean, Column, DateTime, ForeignKey, Index,
                        Integer, String, Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ContentType(str, Enum):
    """Types of content in the staff knowledge base."""
    POLICY = "policy"
    PROCEDURE = "procedure"
    HOW_TO = "how_to"
    DECISION_TREE = "decision_tree"
    VIDEO_TUTORIAL = "video_tutorial"
    ONBOARDING = "onboarding"
    FAQ = "faq"


class FlagStatus(str, Enum):
    """Status for content flags."""
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"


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


class StaffKnowledgeArticle(Base):
    """
    Staff Knowledge Base Article - searchable policies, procedures, and how-to guides.
    """

    __tablename__ = "staff_knowledge_articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(250), nullable=False, index=True)
    description = Column(String(500), nullable=True)
    content = Column(Text, nullable=False)
    content_type = Column(String(30), nullable=False, index=True)  # Uses ContentType enum

    # Categorization
    category = Column(String(100), nullable=False, index=True)
    subcategory = Column(String(100), nullable=True)
    tags = Column(String(500), nullable=True)  # comma-separated for search

    # Metadata
    is_published = Column(Boolean, default=True, nullable=False)
    current_version = Column(Integer, default=1, nullable=False)

    # Author and audit
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=False)

    # Engagement metrics
    view_count = Column(Integer, default=0, nullable=False)
    bookmark_count = Column(Integer, default=0, nullable=False)
    helpful_count = Column(Integer, default=0, nullable=False)
    unhelpful_count = Column(Integer, default=0, nullable=False)

    # Relationships
    versions = relationship(
        "ArticleVersion",
        back_populates="article",
        cascade="all, delete-orphan",
        lazy="joined"
    )
    bookmarks = relationship(
        "ArticleBookmark",
        back_populates="article",
        cascade="all, delete-orphan"
    )
    flags = relationship(
        "ContentFlag",
        back_populates="article",
        cascade="all, delete-orphan"
    )
    qa_entries = relationship(
        "StaffQA",
        back_populates="related_article",
        cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<StaffKnowledgeArticle(title='{self.title}', type='{self.content_type}')>"


class ArticleVersion(Base):
    """
    Version history for staff knowledge articles - tracks policy changes.
    """

    __tablename__ = "article_versions"

    id = Column(Integer, primary_key=True, index=True)
    article_id = Column(
        Integer, ForeignKey("staff_knowledge_articles.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    version_number = Column(Integer, nullable=False)
    title = Column(String(250), nullable=False)
    content = Column(Text, nullable=False)
    change_notes = Column(Text, nullable=True)

    # Author and audit
    changed_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    article = relationship("StaffKnowledgeArticle", back_populates="versions")

    def __repr__(self) -> str:
        return f"<ArticleVersion(article_id={self.article_id}, version={self.version_number})>"


class DecisionTree(Base):
    """
    Decision trees for common staff situations.
    """

    __tablename__ = "decision_trees"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(250), nullable=False, index=True)
    description = Column(String(500), nullable=True)
    category = Column(String(100), nullable=False, index=True)

    # Structure is JSON - nodes with yes/no branches leading to outcomes
    tree_data = Column(JSON, nullable=False)

    is_published = Column(Boolean, default=True, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=False)

    view_count = Column(Integer, default=0, nullable=False)

    def __repr__(self) -> str:
        return f"<DecisionTree(title='{self.title}')>"


class VideoTutorial(Base):
    """
    Video tutorials for complex tasks.
    """

    __tablename__ = "video_tutorials"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(250), nullable=False, index=True)
    description = Column(String(500), nullable=True)
    category = Column(String(100), nullable=False, index=True)

    # Video URL and metadata
    video_url = Column(String(500), nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    # Transcript or supplementary content
    transcript = Column(Text, nullable=True)
    related_article_ids = Column(JSON, default=[])  # Array of staff article IDs

    is_published = Column(Boolean, default=True, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=False)

    view_count = Column(Integer, default=0, nullable=False)

    def __repr__(self) -> str:
        return f"<VideoTutorial(title='{self.title}')>"


class OnboardingChecklist(Base):
    """
    New staff onboarding checklists with tasks and status tracking.
    """

    __tablename__ = "onboarding_checklists"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(250), nullable=False)
    description = Column(Text, nullable=True)

    # Template for the checklist (JSON with tasks)
    # Format: [{"id": "task_id", "title": "...", "description": "...", "due_days": 7, "completed": false, "completed_at": null}]
    checklist_items = Column(JSON, nullable=False)

    # Status tracking
    is_completed = Column(Boolean, default=False, nullable=False)
    start_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_date = Column(DateTime(timezone=True), nullable=True)
    assigned_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=False)

    def __repr__(self) -> str:
        return f"<OnboardingChecklist(user_id={self.user_id}, title='{self.title}')>"


class StaffQA(Base):
    """
    Internal Q&A system - "Ask a colleague" feature with upvoting.
    """

    __tablename__ = "staff_qa"

    id = Column(Integer, primary_key=True, index=True)
    question = Column(Text, nullable=False)
    category = Column(String(100), nullable=False, index=True)
    tags = Column(String(500), nullable=True)  # comma-separated

    # Author
    asked_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    related_article_id = Column(Integer, ForeignKey("staff_knowledge_articles.id"), nullable=True)

    # Status
    is_answered = Column(Boolean, default=False, nullable=False)
    is_closed = Column(Boolean, default=False, nullable=False)

    answer = Column(Text, nullable=True)
    answered_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    answer_upvotes = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    answered_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    related_article = relationship("StaffKnowledgeArticle", back_populates="qa_entries")

    def __repr__(self) -> str:
        return f"<StaffQA(question='{self.question[:50]}...', is_answered={self.is_answered})>"


class ArticleBookmark(Base):
    """
    Staff bookmarks for frequently used articles.
    """

    __tablename__ = "article_bookmarks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    article_id = Column(
        Integer, ForeignKey("staff_knowledge_articles.id", ondelete="CASCADE"),
        nullable=False, index=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    article = relationship("StaffKnowledgeArticle", back_populates="bookmarks")

    def __repr__(self) -> str:
        return f"<ArticleBookmark(user_id={self.user_id}, article_id={self.article_id})>"


class ContentFlag(Base):
    """
    Flag outdated or problematic content for review.
    """

    __tablename__ = "content_flags"

    id = Column(Integer, primary_key=True, index=True)
    article_id = Column(
        Integer, ForeignKey("staff_knowledge_articles.id", ondelete="CASCADE"),
        nullable=False, index=True
    )

    reason = Column(String(100), nullable=False)  # "outdated", "incorrect", "unclear", etc.
    description = Column(Text, nullable=False)

    status = Column(String(20), default="pending", nullable=False)  # Uses FlagStatus enum
    flagged_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewer_notes = Column(Text, nullable=True)

    # Relationships
    article = relationship("StaffKnowledgeArticle", back_populates="flags")

    def __repr__(self) -> str:
        return f"<ContentFlag(article_id={self.article_id}, status='{self.status}')>"


# Create indexes
Index(
    "idx_knowledge_category_featured",
    KnowledgeEntry.category,
    KnowledgeEntry.is_featured,
)
Index("idx_knowledge_readalike", KnowledgeEntry.if_you_liked, KnowledgeEntry.then_try)
Index("idx_article_search", StaffKnowledgeArticle.title, StaffKnowledgeArticle.category)
Index("idx_bookmark_user_article", ArticleBookmark.user_id, ArticleBookmark.article_id)
Index("idx_flag_article_status", ContentFlag.article_id, ContentFlag.status)
