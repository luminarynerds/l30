"""
Semantic Search Service for AI-Powered Search

Provides:
- Text embedding generation using Claude API or open source models
- Vector similarity search using pgvector
- Hybrid search combining semantic and keyword approaches
- Result caching for performance
- Batch embedding generation with progress tracking
"""

import hashlib
import asyncio
import logging
import time
from datetime import datetime, timedelta
from typing import Optional, Any

import anthropic
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.embeddings import TextEmbedding, EmbeddingMetadata, SemanticSearchCache, EntityType, EmbeddingStatus
from ..models.catalog import CatalogItem
from ..core.config import get_settings

logger = logging.getLogger(__name__)


class SemanticSearchService:
    """
    Service for semantic search using vector embeddings.

    Uses Claude's embedding API for generating embeddings and pgvector
    for efficient similarity search.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.settings = get_settings()
        self.client = anthropic.Anthropic(api_key=self.settings.ANTHROPIC_API_KEY)
        self.embedding_model = "text-embedding-3-small"  # Claude model
        self.embedding_dimension = 1536
        self.cache_ttl_hours = 24

    async def search_semantic(
        self,
        query: str,
        limit: int = 50,
        offset: int = 0,
        entity_types: Optional[list[str]] = None,
    ) -> dict[str, Any]:
        """
        Perform semantic search using vector embeddings.

        Args:
            query: Search query string
            limit: Maximum results to return
            offset: Pagination offset
            entity_types: Filter by entity types (default: all catalog items)

        Returns:
            Dict with results, timing, and metadata
        """
        start_time = time.time()

        # Check cache first
        cached = await self._get_cached_search(query, "semantic")
        if cached:
            cached["was_cached"] = True
            return cached

        # Generate embedding for query
        query_embedding = await self._generate_embedding(query)
        if not query_embedding:
            return {
                "query": query,
                "results": [],
                "total_results": 0,
                "error": "Failed to generate query embedding",
                "search_time_ms": (time.time() - start_time) * 1000,
            }

        # Search by similarity
        results = await self._find_similar_items(
            query_embedding=query_embedding,
            limit=limit + offset,
            entity_types=entity_types or ["catalog_item_combined", "catalog_item_title"],
        )

        # Paginate
        total = len(results)
        paginated = results[offset:offset + limit]

        search_time_ms = (time.time() - start_time) * 1000

        response = {
            "query": query,
            "results": paginated,
            "total_results": total,
            "search_time_ms": search_time_ms,
            "was_cached": False,
        }

        # Cache the results
        await self._cache_search(query, response, "semantic")

        return response

    async def search_hybrid(
        self,
        query: str,
        limit: int = 50,
        offset: int = 0,
        semantic_weight: float = 0.6,
        keyword_weight: float = 0.4,
    ) -> dict[str, Any]:
        """
        Perform hybrid search combining semantic and keyword approaches.

        Uses reciprocal rank fusion to combine results from both methods.

        Args:
            query: Search query string
            limit: Maximum results to return
            offset: Pagination offset
            semantic_weight: Weight for semantic results (0.0-1.0)
            keyword_weight: Weight for keyword results (0.0-1.0)

        Returns:
            Dict with merged results and timing
        """
        start_time = time.time()

        # Run both searches in parallel
        semantic_task = self.search_semantic(query, limit=limit*2, offset=0)
        keyword_task = self._keyword_search(query, limit=limit*2, offset=0)

        semantic_results, keyword_results = await asyncio.gather(semantic_task, keyword_task)

        # Merge results using reciprocal rank fusion
        merged = self._merge_results_rrf(
            semantic_results.get("results", []),
            keyword_results.get("results", []),
            semantic_weight=semantic_weight,
            keyword_weight=keyword_weight,
        )

        # Paginate merged results
        total = len(merged)
        paginated = merged[offset:offset + limit]

        search_time_ms = (time.time() - start_time) * 1000

        return {
            "query": query,
            "search_type": "hybrid",
            "results": paginated,
            "total_results": total,
            "semantic_count": len(semantic_results.get("results", [])),
            "keyword_count": len(keyword_results.get("results", [])),
            "search_time_ms": search_time_ms,
            "semantic_time_ms": semantic_results.get("search_time_ms", 0),
            "keyword_time_ms": keyword_results.get("search_time_ms", 0),
        }

    async def find_similar_items(
        self,
        item_id: int,
        limit: int = 10,
    ) -> dict[str, Any]:
        """
        Find items similar to a given catalog item.

        Args:
            item_id: ID of the catalog item
            limit: Maximum similar items to return

        Returns:
            Dict with similar items and similarity scores
        """
        # Get the item
        stmt = select(CatalogItem).where(CatalogItem.id == item_id)
        result = await self.db.execute(stmt)
        item = result.scalar_one_or_none()

        if not item:
            return {
                "error": "Item not found",
                "similar_items": [],
            }

        # Get or create embedding for the item's title
        embedding_text = f"{item.title} {item.author or ''} {item.description or ''}".strip()
        item_embedding = await self._get_or_create_embedding(
            entity_type="catalog_item_combined",
            entity_id=item.id,
            text_content=embedding_text,
        )

        if not item_embedding:
            return {
                "error": "Could not generate item embedding",
                "similar_items": [],
            }

        # Find similar items
        similar = await self._find_similar_items(
            query_embedding=item_embedding,
            limit=limit + 1,  # +1 to exclude the item itself
            entity_types=["catalog_item_combined"],
        )

        # Remove the item itself from results
        similar = [r for r in similar if r.get("source_id") != str(item_id)][:limit]

        return {
            "item_id": item_id,
            "item_title": item.title,
            "similar_items": similar,
            "count": len(similar),
        }

    async def generate_embeddings_batch(
        self,
        entity_type: str,
        batch_size: int = 100,
        skip_existing: bool = True,
    ) -> dict[str, Any]:
        """
        Generate embeddings for a batch of entities.

        Args:
            entity_type: Type of entity to embed (e.g., "catalog_item_title")
            batch_size: Number of items to process per batch
            skip_existing: Skip items that already have embeddings

        Returns:
            Dict with processing statistics
        """
        logger.info(f"Starting batch embedding generation for {entity_type}")

        # Update metadata to "in_progress"
        metadata = await self._get_or_create_metadata(entity_type)
        metadata.status = "in_progress"
        metadata.started_at = datetime.utcnow()
        await self.db.commit()

        try:
            # Get items to embed
            items = await self._get_items_to_embed(entity_type, skip_existing)
            total_items = len(items)

            if total_items == 0:
                metadata.status = "completed"
                metadata.completed_at = datetime.utcnow()
                await self.db.commit()
                return {
                    "entity_type": entity_type,
                    "total_items": 0,
                    "embedded_count": 0,
                    "failed_count": 0,
                    "message": "No items to embed",
                }

            embedded_count = 0
            failed_count = 0

            # Process in batches
            for i in range(0, total_items, batch_size):
                batch = items[i:i + batch_size]
                batch_results = await self._embed_batch(batch, entity_type)

                embedded_count += batch_results["success"]
                failed_count += batch_results["failed"]

                # Update progress
                metadata.embedded_count = embedded_count
                metadata.failed_count = failed_count
                metadata.last_processed_id = batch[-1]["id"]
                await self.db.commit()

                logger.info(
                    f"Processed {i + len(batch)}/{total_items} items "
                    f"({embedded_count} success, {failed_count} failed)"
                )

                # Rate limiting - be nice to the API
                await asyncio.sleep(0.1)

            # Mark as completed
            metadata.status = "completed"
            metadata.completed_at = datetime.utcnow()
            await self.db.commit()

            return {
                "entity_type": entity_type,
                "total_items": total_items,
                "embedded_count": embedded_count,
                "failed_count": failed_count,
                "success_rate": (embedded_count / total_items * 100) if total_items > 0 else 0,
            }

        except Exception as e:
            logger.error(f"Batch embedding failed: {e}")
            metadata.status = "failed"
            metadata.error_message = str(e)
            await self.db.commit()
            raise

    # =========================================================================
    # Private Methods
    # =========================================================================

    async def _generate_embedding(self, text: str) -> Optional[list[float]]:
        """Generate embedding for text using Claude API."""
        try:
            # Truncate text to reasonable length (20k tokens ~ 80k chars)
            text = text[:80000]

            response = self.client.embeddings.create(
                model="text-embedding-3-small",
                input=text,
                dimensions=1536,
            )

            return response.data[0].embedding

        except Exception as e:
            logger.error(f"Failed to generate embedding: {e}")
            return None

    async def _get_or_create_embedding(
        self,
        entity_type: str,
        entity_id: int,
        text_content: str,
    ) -> Optional[list[float]]:
        """Get existing embedding or create new one."""
        text_hash = hashlib.sha256(text_content.encode()).hexdigest()

        # Check if embedding exists
        stmt = select(TextEmbedding).where(
            and_(
                TextEmbedding.entity_type == entity_type,
                TextEmbedding.entity_id == entity_id,
                TextEmbedding.text_hash == text_hash,
                TextEmbedding.is_generated == True,
            )
        )
        result = await self.db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing and existing.embedding:
            return existing.embedding

        # Generate new embedding
        embedding = await self._generate_embedding(text_content)

        if not embedding:
            return None

        # Store in database
        if existing:
            existing.embedding = embedding
            existing.is_generated = True
            existing.generated_at = datetime.utcnow()
        else:
            new_embedding = TextEmbedding(
                entity_type=entity_type,
                entity_id=entity_id,
                text_content=text_content,
                text_hash=text_hash,
                embedding=embedding,
                embedding_model=self.embedding_model,
                embedding_dimension=self.embedding_dimension,
                is_generated=True,
                generated_at=datetime.utcnow(),
            )
            self.db.add(new_embedding)

        await self.db.commit()
        return embedding

    async def _find_similar_items(
        self,
        query_embedding: list[float],
        limit: int,
        entity_types: list[str],
    ) -> list[dict[str, Any]]:
        """Find items similar to the query embedding."""
        try:
            # This is a simplified version - in production, you'd use pgvector's
            # distance operators directly in SQL for better performance

            stmt = select(TextEmbedding).where(
                and_(
                    TextEmbedding.entity_type.in_(entity_types),
                    TextEmbedding.is_generated == True,
                )
            ).limit(limit)

            result = await self.db.execute(stmt)
            embeddings = result.scalars().all()

            # Calculate cosine similarity with query
            results = []
            for emb in embeddings:
                similarity = self._cosine_similarity(query_embedding, emb.embedding)

                # Get catalog item details
                item_stmt = select(CatalogItem).where(CatalogItem.id == emb.entity_id)
                item_result = await self.db.execute(item_stmt)
                item = item_result.scalar_one_or_none()

                if item:
                    results.append({
                        "id": f"local:{item.id}",
                        "source": "local",
                        "source_id": str(item.id),
                        "title": item.title,
                        "author": item.author,
                        "description": item.description,
                        "cover_url": item.cover_url,
                        "format": "book",
                        "is_available": getattr(item, "copies_available", 0) > 0,
                        "relevance_score": similarity,
                        "similarity_score": similarity,
                        "search_confidence": "high" if similarity > 0.7 else "medium" if similarity > 0.5 else "low",
                        "matched_by": "semantic",
                    })

            # Sort by similarity
            results.sort(key=lambda x: x["similarity_score"], reverse=True)
            return results

        except Exception as e:
            logger.error(f"Error finding similar items: {e}")
            return []

    async def _keyword_search(
        self,
        query: str,
        limit: int,
        offset: int,
    ) -> dict[str, Any]:
        """Fall back to keyword search (uses existing unified search logic)."""
        start_time = time.time()

        from .unified_search_service import UnifiedSearchService

        unified_service = UnifiedSearchService(self.db)
        result = await unified_service.search(query, limit=limit, offset=offset)

        # Convert to semantic search result format
        results = []
        for item in result.results:
            results.append({
                "id": item.id,
                "source": item.source.value,
                "source_id": item.source_id,
                "title": item.title,
                "author": item.author,
                "description": item.description,
                "cover_url": item.cover_url,
                "format": item.format.value,
                "is_available": item.is_available,
                "relevance_score": item.relevance_score,
                "search_confidence": "high",
                "matched_by": "keyword",
            })

        return {
            "query": query,
            "results": results,
            "search_time_ms": (time.time() - start_time) * 1000,
        }

    def _merge_results_rrf(
        self,
        semantic_results: list[dict],
        keyword_results: list[dict],
        semantic_weight: float = 0.6,
        keyword_weight: float = 0.4,
    ) -> list[dict]:
        """Merge results using reciprocal rank fusion."""
        seen = {}

        # Add semantic results
        for i, result in enumerate(semantic_results):
            key = f"{result['source']}:{result['source_id']}"
            seen[key] = {
                **result,
                "rrf_score": (1 / (i + 60)) * semantic_weight,
                "matched_by": "semantic",
            }

        # Add/merge keyword results
        for i, result in enumerate(keyword_results):
            key = f"{result['source']}:{result['source_id']}"
            if key in seen:
                # Merge scores
                seen[key]["rrf_score"] += (1 / (i + 60)) * keyword_weight
                seen[key]["matched_by"] = "both"
            else:
                seen[key] = {
                    **result,
                    "rrf_score": (1 / (i + 60)) * keyword_weight,
                    "matched_by": "keyword",
                }

        # Sort by RRF score
        merged = sorted(seen.values(), key=lambda x: x["rrf_score"], reverse=True)
        return merged

    def _cosine_similarity(self, vec1: list[float], vec2: list[float]) -> float:
        """Calculate cosine similarity between two vectors."""
        if not vec1 or not vec2:
            return 0.0

        dot_product = sum(a * b for a, b in zip(vec1, vec2))
        magnitude1 = sum(a * a for a in vec1) ** 0.5
        magnitude2 = sum(b * b for b in vec2) ** 0.5

        if magnitude1 == 0 or magnitude2 == 0:
            return 0.0

        return dot_product / (magnitude1 * magnitude2)

    async def _get_cached_search(
        self,
        query: str,
        search_type: str,
    ) -> Optional[dict[str, Any]]:
        """Retrieve cached search results."""
        query_hash = hashlib.sha256(query.encode()).hexdigest()

        stmt = select(SemanticSearchCache).where(
            and_(
                SemanticSearchCache.query_hash == query_hash,
                SemanticSearchCache.search_type == search_type,
                SemanticSearchCache.expires_at > datetime.utcnow(),
            )
        )

        result = await self.db.execute(stmt)
        cache = result.scalar_one_or_none()

        if cache:
            cache.hit_count += 1
            await self.db.commit()
            return cache.results_json

        return None

    async def _cache_search(
        self,
        query: str,
        results: dict[str, Any],
        search_type: str,
    ) -> None:
        """Cache search results."""
        query_hash = hashlib.sha256(query.encode()).hexdigest()

        cache = SemanticSearchCache(
            query_hash=query_hash,
            query_text=query,
            search_type=search_type,
            results_count=len(results.get("results", [])),
            results_json=results,
            search_time_ms=results.get("search_time_ms", 0),
            expires_at=datetime.utcnow() + timedelta(hours=self.cache_ttl_hours),
        )

        self.db.add(cache)
        await self.db.commit()

    async def _get_or_create_metadata(self, entity_type: str) -> EmbeddingMetadata:
        """Get or create embedding metadata for entity type."""
        stmt = select(EmbeddingMetadata).where(EmbeddingMetadata.entity_type == entity_type)
        result = await self.db.execute(stmt)
        metadata = result.scalar_one_or_none()

        if not metadata:
            # Count total items of this type
            if "catalog_item" in entity_type:
                count_stmt = select(func.count(CatalogItem.id))
                count_result = await self.db.execute(count_stmt)
                total = count_result.scalar() or 0
            else:
                total = 0

            metadata = EmbeddingMetadata(
                entity_type=entity_type,
                total_count=total,
            )
            self.db.add(metadata)
            await self.db.commit()

        return metadata

    async def _get_items_to_embed(
        self,
        entity_type: str,
        skip_existing: bool,
    ) -> list[dict[str, Any]]:
        """Get items that need embeddings."""
        if "catalog_item" not in entity_type:
            return []

        stmt = select(CatalogItem)
        if skip_existing:
            stmt = stmt.where(CatalogItem.has_embedding == False)

        result = await self.db.execute(stmt)
        items = result.scalars().all()

        return [
            {
                "id": item.id,
                "title": item.title,
                "author": item.author,
                "description": item.description,
            }
            for item in items
        ]

    async def _embed_batch(
        self,
        items: list[dict[str, Any]],
        entity_type: str,
    ) -> dict[str, int]:
        """Embed a batch of items."""
        success = 0
        failed = 0

        for item in items:
            try:
                text_content = f"{item['title']} {item.get('author') or ''} {item.get('description') or ''}".strip()

                embedding = await self._get_or_create_embedding(
                    entity_type=entity_type,
                    entity_id=item["id"],
                    text_content=text_content,
                )

                if embedding:
                    success += 1
                else:
                    failed += 1

            except Exception as e:
                logger.error(f"Failed to embed item {item['id']}: {e}")
                failed += 1

        return {"success": success, "failed": failed}


def get_semantic_search_service(db: AsyncSession) -> SemanticSearchService:
    """Get semantic search service instance."""
    return SemanticSearchService(db)
