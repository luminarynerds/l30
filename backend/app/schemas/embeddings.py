"""
Pydantic schemas for embedding-related API responses and requests.
"""

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class EmbeddingProgress(BaseModel):
    """Progress information for embedding generation."""
    entity_type: str
    total_count: int
    embedded_count: int
    failed_count: int
    progress_percent: float
    status: str  # pending, in_progress, completed, failed, partial
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    estimated_time_remaining_seconds: Optional[float] = None


class SemanticSearchResult(BaseModel):
    """A single semantic search result."""
    id: str
    source: str
    source_id: str
    title: str
    author: Optional[str] = None
    description: Optional[str] = None
    cover_url: Optional[str] = None
    format: str
    is_available: bool = False
    relevance_score: float = Field(..., ge=0.0, le=1.0)
    similarity_score: Optional[float] = Field(None, ge=0.0, le=1.0)  # Vector similarity (0-1)
    search_confidence: str = Field(...)  # "high", "medium", "low"
    matched_by: str = Field(...)  # "semantic", "keyword", or "both"


class SemanticSearchResponse(BaseModel):
    """Response from semantic search endpoint."""
    query: str
    search_type: str  # "semantic", "hybrid", or "keyword"
    total_results: int
    results: list[SemanticSearchResult]
    search_time_ms: float
    embedding_time_ms: Optional[float] = None
    was_cached: bool = False
    has_more: bool = False

    class Config:
        from_attributes = True


class HybridSearchResponse(BaseModel):
    """Response from hybrid search (semantic + keyword)."""
    query: str
    total_results: int
    semantic_results: list[SemanticSearchResult]
    keyword_results: list[SemanticSearchResult]
    merged_results: list[SemanticSearchResult]
    search_time_ms: float
    semantic_time_ms: float
    keyword_time_ms: float
    merge_strategy: str  # "reciprocal_rank_fusion" or "weighted_average"
    has_more: bool = False


class EmbeddingStats(BaseModel):
    """Statistics about embeddings."""
    total_embeddings: int
    embedded_count: int
    failed_count: int
    pending_count: int
    embedding_coverage_percent: float
    average_embedding_dimension: int
    embedding_model: str
    last_embedding_generated_at: Optional[datetime] = None


class EmbeddingRequest(BaseModel):
    """Request to generate embeddings."""
    entity_types: list[str] = Field(...)  # e.g., ["catalog_item_title", "catalog_item_description"]
    batch_size: int = Field(default=100, ge=1, le=1000)
    skip_existing: bool = Field(default=True)


class EmbeddingStatusResponse(BaseModel):
    """Response with embedding generation status."""
    request_id: str
    started_at: datetime
    status: str  # "pending", "in_progress", "completed", "failed"
    progress: EmbeddingProgress
    message: Optional[str] = None


class SemanticSuggestion(BaseModel):
    """Suggestion from semantic search."""
    id: str
    title: str
    author: Optional[str] = None
    format: str
    source: str
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    cover_url: Optional[str] = None


class SemanticSuggestionsResponse(BaseModel):
    """Response from semantic autocomplete suggestions."""
    query: str
    suggestions: list[SemanticSuggestion]
    search_time_ms: float
    was_cached: bool = False


class SimilarItemsResponse(BaseModel):
    """Response for finding similar items."""
    item_id: str
    item_title: str
    similar_items: list[SemanticSearchResult]
    similarity_metric: str  # "cosine_similarity"
    search_time_ms: float


class SearchTypeSelectorResponse(BaseModel):
    """Information about search type options."""
    available_types: list[dict[str, Any]]
    recommended_type: str
    explanation: str

    class Config:
        from_attributes = True
