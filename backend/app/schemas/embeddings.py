# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for embedding-related API responses and requests.

Covers:
- Semantic search results with similarity scores
- Hybrid search with RRF fusion details
- Autocomplete suggestions with typo tolerance
- Hidden gem discovery
- Author-to-author similarity
- Embedding management (generation progress, stats)
"""

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ==================== Semantic Search ====================


class SemanticSearchResult(BaseModel):
    """A single semantic search result with similarity scoring."""
    id: str
    source: str  # "local", "gutenberg"
    source_id: str
    title: str
    author: Optional[str] = None
    description: Optional[str] = None
    cover_url: Optional[str] = None
    format: str
    subjects: Optional[Any] = None
    is_available: bool = False
    relevance_score: float = Field(..., ge=0.0, le=1.0)
    similarity_score: Optional[float] = Field(None, ge=0.0, le=1.0)
    search_confidence: str = Field(...)  # "high", "medium", "low"
    matched_by: str = Field(...)  # "semantic", "keyword", "both"


class SemanticSearchResponse(BaseModel):
    """Response from semantic search endpoint."""
    query: str
    search_type: str = "semantic"
    total_results: int
    results: list[SemanticSearchResult]
    search_time_ms: float
    embedding_time_ms: Optional[float] = None
    was_cached: bool = False
    has_more: bool = False

    class Config:
        from_attributes = True


class HybridSearchResponse(BaseModel):
    """Response from hybrid search (semantic + keyword with RRF)."""
    query: str
    total_results: int
    semantic_results: list[SemanticSearchResult] = []
    keyword_results: list[SemanticSearchResult] = []
    merged_results: list[SemanticSearchResult]
    search_time_ms: float
    semantic_time_ms: float = 0
    keyword_time_ms: float = 0
    merge_strategy: str = "reciprocal_rank_fusion"
    has_more: bool = False


class CrossCollectionSearchResponse(BaseModel):
    """Response from cross-collection semantic search."""
    query: str
    total_results: int
    results: list[SemanticSearchResult]
    source_breakdown: dict[str, int] = {}
    search_time_ms: float
    was_cached: bool = False


# ==================== Autocomplete ====================


class AutocompleteSuggestion(BaseModel):
    """A single autocomplete suggestion."""
    id: str
    title: str
    author: Optional[str] = None
    format: str
    source: str
    cover_url: Optional[str] = None
    match_type: str  # "prefix", "fuzzy", "author_fuzzy"
    similarity_score: float = Field(..., ge=0.0, le=1.0)


class AutocompleteResponse(BaseModel):
    """Response from autocomplete endpoint."""
    query: str
    suggestions: list[AutocompleteSuggestion]
    search_time_ms: float
    total_suggestions: int = 0
    strategy: str = "trigram+prefix"


# ==================== Similar Items ====================


class SimilarItemsResponse(BaseModel):
    """Response for finding similar items."""
    item_id: str
    item_title: str
    similar_items: list[SemanticSearchResult]
    similarity_metric: str = "cosine_similarity"
    search_time_ms: float


# ==================== Hidden Gem Discovery ====================


class HiddenGemResult(BaseModel):
    """A single hidden gem recommendation."""
    entity_type: str
    entity_id: int
    source_collection: str
    title: str
    author: Optional[str] = None
    subjects: Optional[list[str]] = None
    gem_score: float = Field(..., ge=0.0)
    avg_similarity_to_popular: float
    popularity_score: float
    circulation_count: int


class HiddenGemsResponse(BaseModel):
    """Response from hidden gem discovery endpoint."""
    gems: list[HiddenGemResult]
    total: int
    filters: dict[str, Any] = {}
    search_time_ms: float


# ==================== Author Similarity ====================


class SimilarAuthor(BaseModel):
    """A similar author with similarity details."""
    author_name: str
    book_count: int
    source_collections: list[str] = []
    genres: list[str] = []
    shared_subjects: list[str] = []
    similarity_score: float = Field(..., ge=0.0, le=1.0)


class SimilarAuthorsResponse(BaseModel):
    """Response from author similarity endpoint."""
    author: str
    author_book_count: int = 0
    author_genres: list[str] = []
    similar_authors: list[SimilarAuthor]
    search_time_ms: float


# ==================== Embedding Management ====================


class EmbeddingProgress(BaseModel):
    """Progress information for embedding generation."""
    entity_type: str
    total_count: int
    embedded_count: int
    failed_count: int
    progress_percent: float
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    estimated_time_remaining_seconds: Optional[float] = None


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


class EmbeddingRequest(StrictInputSchema):
    """Request to generate embeddings."""
    entity_types: list[str] = Field(...)
    batch_size: int = Field(default=100, ge=1, le=1000)
    skip_existing: bool = Field(default=True)


class EmbeddingStatusResponse(BaseModel):
    """Response with embedding generation status."""
    request_id: str
    started_at: datetime
    status: str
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


class SearchTypeSelectorResponse(BaseModel):
    """Information about search type options."""
    available_types: list[dict[str, Any]]
    recommended_type: str
    explanation: str

    class Config:
        from_attributes = True
