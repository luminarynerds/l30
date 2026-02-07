"""
Semantic Search API Endpoints

Provides AI-powered semantic search using vector embeddings:
- Pure semantic search using embeddings
- Hybrid search combining semantic and keyword
- Finding similar items
- Embedding management endpoints
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...schemas.embeddings import (
    SemanticSearchResponse,
    HybridSearchResponse,
    SemanticSuggestionsResponse,
    SimilarItemsResponse,
    EmbeddingProgress,
    EmbeddingStats,
    EmbeddingStatusResponse,
)
from ...services.semantic_search_service import get_semantic_search_service

router = APIRouter(prefix="/search", tags=["semantic-search"])


class SemanticSearchRequest(BaseModel):
    """Request for semantic search."""
    query: str
    limit: int = 50
    offset: int = 0
    entity_types: Optional[list[str]] = None


class HybridSearchRequest(BaseModel):
    """Request for hybrid search."""
    query: str
    limit: int = 50
    offset: int = 0
    semantic_weight: float = 0.6
    keyword_weight: float = 0.4


class EmbeddingGenerationRequest(BaseModel):
    """Request to generate embeddings."""
    entity_types: list[str]
    batch_size: int = 100
    skip_existing: bool = True


# ==================== Semantic Search Endpoints ====================


@router.get("/semantic", response_model=SemanticSearchResponse)
async def semantic_search(
    q: str = Query(..., min_length=1, max_length=500, description="Search query"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    entity_types: Optional[str] = Query(
        None,
        description="Comma-separated entity types to search"
    ),
    db: AsyncSession = Depends(get_db),
):
    """
    Search using semantic/vector similarity.

    Uses Claude embeddings to find semantically similar items.
    Great for natural language queries that don't require exact keyword matches.

    **Examples:**
    - `/search/semantic?q=fantasy+adventure+books` - Natural language query
    - `/search/semantic?q=sad+ending+novels&entity_types=catalog_item_title` - Specific entity type
    """
    service = get_semantic_search_service(db)

    # Parse entity types
    entity_type_list = None
    if entity_types:
        entity_type_list = [e.strip() for e in entity_types.split(",")]

    result = await service.search_semantic(
        query=q,
        limit=limit,
        offset=offset,
        entity_types=entity_type_list,
    )

    return SemanticSearchResponse(
        query=q,
        search_type="semantic",
        total_results=result.get("total_results", 0),
        results=result.get("results", []),
        search_time_ms=result.get("search_time_ms", 0),
        was_cached=result.get("was_cached", False),
        has_more=result.get("total_results", 0) > offset + limit,
    )


@router.get("/hybrid", response_model=HybridSearchResponse)
async def hybrid_search(
    q: str = Query(..., min_length=1, max_length=500),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    semantic_weight: float = Query(0.6, ge=0.0, le=1.0),
    keyword_weight: float = Query(0.4, ge=0.0, le=1.0),
    db: AsyncSession = Depends(get_db),
):
    """
    Hybrid search combining semantic and keyword approaches.

    Uses reciprocal rank fusion to intelligently merge results from
    both semantic and traditional keyword search for best of both worlds.

    **Query Weights:**
    - `semantic_weight`: How much to favor semantic results (default 0.6)
    - `keyword_weight`: How much to favor keyword results (default 0.4)
    """
    service = get_semantic_search_service(db)

    result = await service.search_hybrid(
        query=q,
        limit=limit,
        offset=offset,
        semantic_weight=semantic_weight,
        keyword_weight=keyword_weight,
    )

    return HybridSearchResponse(
        query=q,
        total_results=result.get("total_results", 0),
        semantic_results=result.get("semantic_results", []),
        keyword_results=result.get("keyword_results", []),
        merged_results=result.get("results", []),
        search_time_ms=result.get("search_time_ms", 0),
        semantic_time_ms=result.get("semantic_time_ms", 0),
        keyword_time_ms=result.get("keyword_time_ms", 0),
        merge_strategy="reciprocal_rank_fusion",
        has_more=result.get("total_results", 0) > offset + limit,
    )


@router.get("/similar/{source}/{source_id}", response_model=SimilarItemsResponse)
async def find_similar_items(
    source: str,
    source_id: str,
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """
    Find items similar to a given item using semantic search.

    Uses the item's title, author, and description to find semantically
    similar items in the catalog.

    **Example:**
    - `/search/similar/local/123?limit=10` - Find 10 items similar to item 123
    """
    service = get_semantic_search_service(db)

    try:
        item_id = int(source_id)
    except ValueError:
        return SimilarItemsResponse(
            item_id=source_id,
            item_title="",
            similar_items=[],
            similarity_metric="cosine_similarity",
            search_time_ms=0,
        )

    result = await service.find_similar_items(item_id=item_id, limit=limit)

    if "error" in result:
        return SimilarItemsResponse(
            item_id=source_id,
            item_title="",
            similar_items=[],
            similarity_metric="cosine_similarity",
            search_time_ms=0,
        )

    return SimilarItemsResponse(
        item_id=source_id,
        item_title=result.get("item_title", ""),
        similar_items=result.get("similar_items", []),
        similarity_metric="cosine_similarity",
        search_time_ms=0,
    )


@router.get("/semantic/suggestions", response_model=SemanticSuggestionsResponse)
async def semantic_suggestions(
    q: str = Query(..., min_length=2, max_length=100),
    limit: int = Query(10, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    """
    Get semantic search suggestions (autocomplete).

    Returns lightweight suggestions for search-as-you-type interfaces
    using semantic similarity.
    """
    service = get_semantic_search_service(db)

    result = await service.search_semantic(
        query=q,
        limit=limit,
        offset=0,
    )

    # Convert to suggestions format
    suggestions = [
        {
            "id": r.get("id"),
            "title": r.get("title"),
            "author": r.get("author"),
            "format": r.get("format"),
            "source": r.get("source"),
            "similarity_score": r.get("similarity_score", 0),
            "cover_url": r.get("cover_url"),
        }
        for r in result.get("results", [])[:limit]
    ]

    return SemanticSuggestionsResponse(
        query=q,
        suggestions=suggestions,
        search_time_ms=result.get("search_time_ms", 0),
        was_cached=result.get("was_cached", False),
    )


# ==================== Embedding Management Endpoints ====================


@router.post("/embeddings/generate")
async def generate_embeddings(
    request: EmbeddingGenerationRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """
    Trigger embedding generation for catalog items.

    Generates vector embeddings in the background for semantic search.
    Can be run periodically or on demand.

    **Entity Types:**
    - `catalog_item_title` - Embed catalog item titles
    - `catalog_item_description` - Embed catalog item descriptions
    - `catalog_item_combined` - Embed title + author + description

    **Response:**
    - `request_id`: Unique ID for this generation request
    - `status`: Current status (pending, in_progress, completed, failed)
    - `progress`: Progress details including percentage complete
    """
    service = get_semantic_search_service(db)

    # Start embedding generation in background
    for entity_type in request.entity_types:
        background_tasks.add_task(
            service.generate_embeddings_batch,
            entity_type=entity_type,
            batch_size=request.batch_size,
            skip_existing=request.skip_existing,
        )

    return {
        "message": f"Started embedding generation for {len(request.entity_types)} entity types",
        "entity_types": request.entity_types,
        "status": "pending",
    }


@router.get("/embeddings/progress/{entity_type}")
async def embedding_progress(
    entity_type: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Get progress of embedding generation for an entity type.

    Returns detailed progress information including counts and percentages.
    """
    service = get_semantic_search_service(db)

    from ...models.embeddings import EmbeddingMetadata
    from sqlalchemy import select

    stmt = select(EmbeddingMetadata).where(EmbeddingMetadata.entity_type == entity_type)
    result = await db.execute(stmt)
    metadata = result.scalar_one_or_none()

    if not metadata:
        return {
            "entity_type": entity_type,
            "status": "not_started",
            "progress": None,
        }

    return {
        "entity_type": entity_type,
        "status": metadata.status,
        "progress": {
            "total_count": metadata.total_count,
            "embedded_count": metadata.embedded_count,
            "failed_count": metadata.failed_count,
            "progress_percent": metadata.progress_percent,
            "started_at": metadata.started_at,
            "completed_at": metadata.completed_at,
        },
    }


@router.get("/embeddings/stats")
async def embedding_stats(
    db: AsyncSession = Depends(get_db),
):
    """
    Get overall embedding statistics.

    Returns aggregate information about embeddings across the catalog.
    """
    from sqlalchemy import select, func
    from ...models.embeddings import TextEmbedding

    # Count embeddings
    total_stmt = select(func.count(TextEmbedding.id))
    total_result = await db.execute(total_stmt)
    total = total_result.scalar() or 0

    embedded_stmt = select(func.count(TextEmbedding.id)).where(TextEmbedding.is_generated == True)
    embedded_result = await db.execute(embedded_stmt)
    embedded = embedded_result.scalar() or 0

    failed_stmt = select(func.count(TextEmbedding.id)).where(TextEmbedding.error_message != None)
    failed_result = await db.execute(failed_stmt)
    failed = failed_result.scalar() or 0

    # Latest embedding
    latest_stmt = select(TextEmbedding).where(
        TextEmbedding.is_generated == True
    ).order_by(TextEmbedding.generated_at.desc()).limit(1)
    latest_result = await db.execute(latest_stmt)
    latest = latest_result.scalar_one_or_none()

    return {
        "total_embeddings": total,
        "embedded_count": embedded,
        "failed_count": failed,
        "pending_count": total - embedded - failed,
        "embedding_coverage_percent": (embedded / total * 100) if total > 0 else 0,
        "average_embedding_dimension": 1536,  # Claude default
        "embedding_model": "claude-3-small",
        "last_embedding_generated_at": latest.generated_at if latest else None,
    }


@router.get("/embeddings/health")
async def embedding_health(
    db: AsyncSession = Depends(get_db),
):
    """
    Health check for semantic search system.

    Returns status of embeddings and ability to perform semantic search.
    """
    from sqlalchemy import select, func
    from ...models.embeddings import TextEmbedding

    # Check if embeddings exist
    stmt = select(func.count(TextEmbedding.id)).where(TextEmbedding.is_generated == True)
    result = await db.execute(stmt)
    embedding_count = result.scalar() or 0

    ready = embedding_count > 100  # Need reasonable coverage

    return {
        "status": "healthy" if ready else "initializing",
        "semantic_search_ready": ready,
        "embeddings_available": embedding_count,
        "minimum_embeddings_required": 100,
        "message": (
            "Semantic search is ready" if ready
            else f"Semantic search initializing ({embedding_count}/100 embeddings generated)"
        ),
    }
