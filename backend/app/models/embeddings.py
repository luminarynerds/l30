"""
Vector Embedding Models for AI-Powered Semantic Search

Supports:
- Text embeddings with pgvector storage
- Embedding metadata tracking
- Semantic search caching
- Batch embedding generation tracking
"""

from datetime import datetime
from enum import Enum
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from ..core.database import Base


class EntityType(str, Enum):
    """Types of entities that can have embeddings."""
    CATALOG_ITEM_TITLE = "catalog_item_title"
    CATALOG_ITEM_AUTHOR = "catalog_item_author"
    CATALOG_ITEM_DESCRIPTION = "catalog_item_description"
    CATALOG_ITEM_COMBINED = "catalog_item_combined"
    REVIEW_TEXT = "review_text"
    ANNOTATION = "annotation"
    SEARCH_QUERY = "search_query"


class SearchType(str, Enum):
    """Types of semantic search."""
    SEMANTIC = "semantic"
    HYBRID = "hybrid"
    KEYWORD = "keyword"


class EmbeddingStatus(str, Enum):
    """Status of embedding generation."""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    PARTIAL = "partial"


class TextEmbedding(Base):
    """
    Stores vector embeddings for text content.

    Uses pgvector for efficient similarity search on high-dimensional embeddings.
    """
    __tablename__ = "text_embeddings"

    id = Column(Integer, primary_key=True, index=True)

    # Entity reference
    entity_type = Column(String(50), nullable=False, index=True)
    entity_id = Column(Integer, nullable=False, index=True)

    # Text content
    text_content = Column(Text, nullable=False)
    text_hash = Column(String(64), nullable=False, index=True)  # SHA256

    # Vector embedding
    embedding = Column(UUID(as_uuid=False), nullable=True)  # pgvector column
    embedding_model = Column(String(100), nullable=False, default="claude-3-small")
    embedding_dimension = Column(Integer, nullable=False, default=1536)

    # Status tracking
    is_generated = Column(Boolean, nullable=False, default=False, index=True)
    generated_at = Column(DateTime(timezone=True), nullable=True)
    error_message = Column(Text, nullable=True)
    retry_count = Column(Integer, nullable=False, default=0)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("entity_type", "entity_id", "text_hash", name="unique_entity_embedding"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "text_content": self.text_content,
            "is_generated": self.is_generated,
            "generated_at": self.generated_at,
            "embedding_model": self.embedding_model,
            "embedding_dimension": self.embedding_dimension,
        }


class EmbeddingMetadata(Base):
    """
    Tracks embedding generation progress for batch operations.

    Monitors progress, failures, and status of embedding generation
    across different entity types.
    """
    __tablename__ = "embedding_metadata"

    id = Column(Integer, primary_key=True, index=True)

    # Entity type being embedded
    entity_type = Column(String(50), nullable=False, index=True, unique=True)

    # Progress tracking
    total_count = Column(Integer, nullable=False)
    embedded_count = Column(Integer, nullable=False, default=0)
    failed_count = Column(Integer, nullable=False, default=0)
    last_processed_id = Column(Integer, nullable=True)

    # Status
    status = Column(String(20), nullable=False, default="pending", index=True)

    # Timing
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    error_message = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    @property
    def progress_percent(self) -> float:
        """Calculate progress percentage."""
        if self.total_count == 0:
            return 0.0
        return round((self.embedded_count / self.total_count) * 100, 2)

    def to_dict(self):
        return {
            "id": self.id,
            "entity_type": self.entity_type,
            "total_count": self.total_count,
            "embedded_count": self.embedded_count,
            "failed_count": self.failed_count,
            "progress_percent": self.progress_percent,
            "status": self.status,
            "started_at": self.started_at,
            "completed_at": self.completed_at,
        }


class SemanticSearchCache(Base):
    """
    Caches semantic search results for performance.

    Reduces latency for repeated queries and embedding API calls.
    Cache entries expire after 24 hours by default.
    """
    __tablename__ = "semantic_search_cache"

    id = Column(Integer, primary_key=True, index=True)

    # Query information
    query_hash = Column(String(64), nullable=False, index=True)  # SHA256
    query_text = Column(Text, nullable=False)
    search_type = Column(String(20), nullable=False, default="semantic")

    # Results
    results_count = Column(Integer, nullable=False)
    results_json = Column(JSON, nullable=False)
    search_time_ms = Column(Float, nullable=False)

    # Cache management
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    hit_count = Column(Integer, nullable=False, default=0)

    # Timestamp
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("query_hash", "search_type", name="unique_search_query_cache"),
    )

    def is_expired(self) -> bool:
        """Check if cache entry has expired."""
        return datetime.utcnow() > self.expires_at

    def to_dict(self):
        return {
            "id": self.id,
            "query_text": self.query_text,
            "search_type": self.search_type,
            "results_count": self.results_count,
            "search_time_ms": self.search_time_ms,
            "hit_count": self.hit_count,
        }
