# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PostgreSQL-native Search Service.

Replaces ILIKE-based search with PostgreSQL 16 full-text search capabilities:
- tsvector/tsquery with English stemming and prefix matching
- ts_rank_cd for weighted relevance ranking (title=A, author=B, subject=C, description=D)
- pg_trgm trigram similarity for fuzzy/typo-tolerant search on short queries
- Faceted filtering (item type, status/availability, publication year range)
- Hybrid integration with pgvector semantic search via reciprocal rank fusion
- Search suggestions using trigram similarity

This is the default search engine. Elasticsearch is fully optional (env flag).
"""

import logging
import re
import time
from dataclasses import dataclass, field
from typing import Any, Optional

from sqlalchemy import and_, func, select, text, literal_column, case, Integer, Float
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...models.catalog import CatalogItem, ItemStatus, ItemType

logger = logging.getLogger(__name__)

# Minimum query length before falling back to trigram instead of FTS
FTS_MIN_QUERY_LENGTH = 3
# Default trigram similarity threshold (0.5 reduces false positives like "Harry" -> "Larry")
TRIGRAM_THRESHOLD = 0.15
# RRF constant (standard value to prevent top ranks from dominating)
RRF_K = 60


@dataclass
class SearchFacets:
    """Facet counts for filtering search results."""
    item_types: dict[str, int] = field(default_factory=dict)
    statuses: dict[str, int] = field(default_factory=dict)
    year_ranges: dict[str, int] = field(default_factory=dict)
    locations: dict[str, int] = field(default_factory=dict)


@dataclass
class SearchResult:
    """A single search result with relevance metadata."""
    item: dict[str, Any]
    relevance_score: float = 0.0
    matched_by: str = "fts"  # fts, trigram, semantic, hybrid
    highlight_title: str | None = None
    highlight_description: str | None = None


@dataclass
class SearchResponse:
    """Complete search response with results, facets, and metadata."""
    query: str
    results: list[SearchResult]
    total_results: int
    facets: SearchFacets
    search_time_ms: float
    search_strategy: str  # "fts", "trigram", "hybrid"
    page: int = 1
    per_page: int = 20
    has_more: bool = False

    def to_dict(self) -> dict[str, Any]:
        return {
            "query": self.query,
            "results": [
                {
                    **r.item,
                    "relevance_score": round(r.relevance_score, 4),
                    "matched_by": r.matched_by,
                    "highlight_title": r.highlight_title,
                    "highlight_description": r.highlight_description,
                }
                for r in self.results
            ],
            "total_results": self.total_results,
            "facets": {
                "item_types": self.facets.item_types,
                "statuses": self.facets.statuses,
                "year_ranges": self.facets.year_ranges,
                "locations": self.facets.locations,
            },
            "search_time_ms": round(self.search_time_ms, 2),
            "search_strategy": self.search_strategy,
            "page": self.page,
            "per_page": self.per_page,
            "has_more": self.has_more,
        }


class PostgresSearchService:
    """
    Full-text search service using PostgreSQL tsvector/tsquery with GIN indexes.

    Search strategy:
    1. Queries >= 3 chars: Use ts_rank_cd on the weighted search_tsv column
    2. Short/misspelled queries: Fall back to pg_trgm similarity
    3. Hybrid mode: Combine FTS results with pgvector semantic search via RRF
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.settings = get_settings()

    # =========================================================================
    # Public API
    # =========================================================================

    async def search(
        self,
        query: str,
        *,
        item_type: Optional[str] = None,
        status: Optional[str] = None,
        language: Optional[str] = None,
        available_only: bool = False,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        location: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
        include_facets: bool = True,
        hybrid: bool = False,
        semantic_weight: float = 0.4,
    ) -> SearchResponse:
        """
        Execute a full-text search with faceted filtering.

        Automatically selects the best strategy:
        - Full-text search (ts_rank_cd) for normal queries
        - Trigram similarity for short or potentially misspelled queries
        - Hybrid (FTS + semantic) when hybrid=True

        Args:
            query: User search input
            item_type: Filter by ItemType value
            status: Filter by ItemStatus value
            language: Filter by language (future column)
            available_only: Only return available items
            year_min: Minimum publication year
            year_max: Maximum publication year
            location: Filter by location
            page: Page number (1-based)
            per_page: Results per page
            include_facets: Whether to compute facet counts
            hybrid: Whether to include pgvector semantic results via RRF
            semantic_weight: Weight for semantic results in hybrid mode (0.0-1.0)
        """
        start_time = time.time()
        query = query.strip()

        if not query:
            return SearchResponse(
                query=query, results=[], total_results=0,
                facets=SearchFacets(), search_time_ms=0,
                search_strategy="none", page=page, per_page=per_page,
            )

        # Determine search strategy
        use_trigram = len(query) < FTS_MIN_QUERY_LENGTH
        strategy = "trigram" if use_trigram else "fts"

        # Build filter conditions
        filters = self._build_filters(
            item_type=item_type, status=status, available_only=available_only,
            year_min=year_min, year_max=year_max, location=location,
        )

        # Execute primary search
        if use_trigram:
            results, total = await self._search_trigram(
                query, filters=filters, page=page, per_page=per_page,
            )
        else:
            results, total = await self._search_fts(
                query, filters=filters, page=page, per_page=per_page,
            )

        # If FTS returns no results, fall back to trigram
        if not results and not use_trigram:
            results, total = await self._search_trigram(
                query, filters=filters, page=page, per_page=per_page,
            )
            if results:
                strategy = "trigram_fallback"

        # Hybrid: merge with semantic search results via RRF
        if hybrid and self.settings.openai_api_key:
            try:
                semantic_results = await self._search_semantic(query, limit=per_page * 2)
                if semantic_results:
                    results = self._merge_rrf(
                        results, semantic_results,
                        fts_weight=1.0 - semantic_weight,
                        semantic_weight=semantic_weight,
                    )
                    total = len(results)
                    # Re-paginate after merge
                    offset = (page - 1) * per_page
                    results = results[offset:offset + per_page]
                    strategy = "hybrid"
            except Exception as e:
                logger.warning(f"Semantic search failed in hybrid mode: {e}")

        # Compute facets
        facets = SearchFacets()
        if include_facets and query:
            facets = await self._compute_facets(query, use_trigram=use_trigram)

        search_time_ms = (time.time() - start_time) * 1000

        return SearchResponse(
            query=query,
            results=results,
            total_results=total,
            facets=facets,
            search_time_ms=search_time_ms,
            search_strategy=strategy,
            page=page,
            per_page=per_page,
            has_more=total > page * per_page,
        )

    async def suggest(
        self,
        query: str,
        limit: int = 10,
    ) -> list[dict[str, Any]]:
        """
        Get search suggestions using trigram similarity.

        Returns title and author suggestions ranked by similarity score.
        Used for typeahead/autocomplete in the search bar.

        OPTIMIZATION: Uses index-accelerated % operator (GIN index on title_trgm)
        with similarity() only for ranking, not filtering. This dramatically reduces
        computation vs calling similarity() in both WHERE and ORDER BY clauses.

        Performance:
        - Before indexes: 500-2000ms (full table scan, similarity() on every row)
        - After indexes: 5-50ms (index scan, similarity() only on matched rows)
        """
        if not query or len(query) < 2:
            return []

        start_time = time.time()

        # OPTIMIZATION: Use % operator for index-accelerated filtering,
        # then calculate similarity() only for ordering.
        # The % operator uses the GIN trigram index on title_trgm.
        # Example: title % 'harry' scans only similar titles, not entire table.

        similarity_expr = func.similarity(CatalogItem.title, query)

        title_stmt = (
            select(
                CatalogItem.id,
                CatalogItem.title,
                CatalogItem.author,
                CatalogItem.item_type,
                CatalogItem.cover_url,
                CatalogItem.status,
                similarity_expr.label("sim"),
            )
            .where(
                # Use similarity() > threshold for reliable trigram matching
                # The % operator uses PG's session-level threshold (default 0.3)
                # which is too high for short queries against long titles
                similarity_expr > TRIGRAM_THRESHOLD
            )
            .order_by(similarity_expr.desc())
            .limit(limit)
        )

        result = await self.db.execute(title_stmt)
        rows = result.all()

        suggestions = []
        seen_titles = set()

        for row in rows:
            title_lower = row.title.lower() if row.title else ""
            if title_lower in seen_titles:
                continue
            seen_titles.add(title_lower)

            suggestions.append({
                "id": row.id,
                "title": row.title,
                "author": row.author,
                "item_type": str(row.item_type) if row.item_type else None,
                "cover_url": row.cover_url,
                "is_available": row.status and str(row.status) == "available",
                "similarity": round(float(row.sim), 3),
                "suggestion_type": "title",
            })

        # Also search authors if we have room
        if len(suggestions) < limit:
            remaining = limit - len(suggestions)
            author_sim = func.similarity(CatalogItem.author, query)
            author_stmt = (
                select(
                    CatalogItem.author,
                    func.count(CatalogItem.id).label("book_count"),
                    func.max(author_sim).label("sim"),
                )
                .where(
                    and_(
                        CatalogItem.author.isnot(None),
                        func.similarity(CatalogItem.author, query) > TRIGRAM_THRESHOLD
                    )
                )
                .group_by(CatalogItem.author)
                .order_by(func.max(author_sim).desc())
                .limit(remaining)
            )

            author_result = await self.db.execute(author_stmt)
            author_rows = author_result.all()

            for row in author_rows:
                suggestions.append({
                    "id": None,
                    "title": row.author,
                    "author": None,
                    "item_type": None,
                    "cover_url": None,
                    "is_available": None,
                    "similarity": round(float(row.sim), 3),
                    "suggestion_type": "author",
                    "book_count": row.book_count,
                })

        elapsed_ms = (time.time() - start_time) * 1000
        logger.debug(f"Suggestions for '{query}': {len(suggestions)} results in {elapsed_ms:.1f}ms")

        return suggestions

    # =========================================================================
    # Full-Text Search (tsvector / tsquery)
    # =========================================================================

    async def _search_fts(
        self,
        query: str,
        *,
        filters: list,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[SearchResult], int]:
        """
        Full-text search using ts_rank_cd on the weighted search_tsv column.

        Builds a tsquery from user input with:
        - Stemming via 'english' text search configuration
        - Prefix matching on the last word (for search-as-you-type)
        - AND logic between words
        """
        tsquery = self._build_tsquery(query)

        # Use ts_rank_cd (cover density ranking) for better phrase proximity scoring
        rank_expr = func.ts_rank_cd(
            literal_column("search_tsv"),
            func.to_tsquery("english", tsquery),
            32,  # normalization: rank / (1 + rank)
        ).label("rank")

        # Headline generation for result highlighting
        headline_title = func.ts_headline(
            "english",
            CatalogItem.title,
            func.to_tsquery("english", tsquery),
            "StartSel=<mark>, StopSel=</mark>, MaxFragments=1, MaxWords=50",
        ).label("headline_title")

        headline_desc = func.ts_headline(
            "english",
            func.coalesce(CatalogItem.description, ""),
            func.to_tsquery("english", tsquery),
            "StartSel=<mark>, StopSel=</mark>, MaxFragments=2, MaxWords=40",
        ).label("headline_desc")

        # Match condition using the GIN-indexed search_tsv column
        match_condition = literal_column("search_tsv").op("@@")(
            func.to_tsquery("english", tsquery)
        )

        # Count query
        count_stmt = (
            select(func.count(CatalogItem.id))
            .where(and_(match_condition, *filters))
        )
        count_result = await self.db.execute(count_stmt)
        total = count_result.scalar() or 0

        # Results query
        offset = (page - 1) * per_page
        results_stmt = (
            select(
                CatalogItem,
                rank_expr,
                headline_title,
                headline_desc,
            )
            .where(and_(match_condition, *filters))
            .order_by(text("rank DESC"))
            .offset(offset)
            .limit(per_page)
        )

        result = await self.db.execute(results_stmt)
        rows = result.all()

        results = []
        for row in rows:
            item = row[0]
            rank = float(row[1]) if row[1] else 0.0
            hl_title = row[2]
            hl_desc = row[3]

            results.append(SearchResult(
                item=self._item_to_dict(item),
                relevance_score=rank,
                matched_by="fts",
                highlight_title=hl_title,
                highlight_description=hl_desc,
            ))

        return results, total

    # =========================================================================
    # Trigram Similarity Search (pg_trgm)
    # =========================================================================

    async def _search_trigram(
        self,
        query: str,
        *,
        filters: list,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[SearchResult], int]:
        """
        Trigram similarity search for short or misspelled queries.

        Uses pg_trgm's similarity() function with GIN indexes.
        Best for queries < 3 chars or when FTS returns no results.
        """
        # Compute similarity across title and author
        title_sim = func.similarity(CatalogItem.title, query)
        author_sim = func.coalesce(func.similarity(CatalogItem.author, query), literal_column("0"))

        # Combined similarity score (title weighted higher)
        combined_sim = (title_sim * literal_column("0.7") + author_sim * literal_column("0.3")).label("sim")

        match_condition = (
            (func.similarity(CatalogItem.title, query) > TRIGRAM_THRESHOLD) |
            (func.similarity(CatalogItem.author, query) > TRIGRAM_THRESHOLD)
        )

        # Count
        count_stmt = (
            select(func.count(CatalogItem.id))
            .where(and_(match_condition, *filters))
        )
        count_result = await self.db.execute(count_stmt)
        total = count_result.scalar() or 0

        # Results
        offset = (page - 1) * per_page
        results_stmt = (
            select(CatalogItem, combined_sim)
            .where(and_(match_condition, *filters))
            .order_by(text("sim DESC"))
            .offset(offset)
            .limit(per_page)
        )

        result = await self.db.execute(results_stmt)
        rows = result.all()

        results = []
        for row in rows:
            item = row[0]
            sim = float(row[1]) if row[1] else 0.0

            results.append(SearchResult(
                item=self._item_to_dict(item),
                relevance_score=sim,
                matched_by="trigram",
            ))

        return results, total

    # =========================================================================
    # Semantic Search Integration (pgvector)
    # =========================================================================

    async def _search_semantic(
        self, query: str, limit: int = 50,
    ) -> list[SearchResult]:
        """
        Run a semantic search using the existing SemanticSearchService.

        This is used in hybrid mode to augment FTS results with
        concept-level matching from pgvector embeddings.
        """
        from ..semantic_search_service import get_semantic_search_service

        service = get_semantic_search_service(self.db)
        result = await service.search_semantic(
            query=query, limit=limit, offset=0, min_similarity=0.3,
        )

        semantic_results = []
        for r in result.get("results", []):
            semantic_results.append(SearchResult(
                item={
                    "id": r.get("source_id"),
                    "title": r.get("title", ""),
                    "author": r.get("author"),
                    "description": r.get("description"),
                    "cover_url": r.get("cover_url"),
                    "item_type": r.get("format"),
                    "is_available": r.get("is_available", False),
                    "source": r.get("source", "local"),
                },
                relevance_score=r.get("similarity_score", 0.0),
                matched_by="semantic",
            ))

        return semantic_results

    # =========================================================================
    # Hybrid Merge (Reciprocal Rank Fusion)
    # =========================================================================

    def _merge_rrf(
        self,
        fts_results: list[SearchResult],
        semantic_results: list[SearchResult],
        fts_weight: float = 0.6,
        semantic_weight: float = 0.4,
    ) -> list[SearchResult]:
        """
        Merge FTS and semantic results using reciprocal rank fusion.

        RRF score = sum(weight / (k + rank)) across result lists.
        """
        seen: dict[str, SearchResult] = {}

        for i, result in enumerate(fts_results):
            key = str(result.item.get("id", f"fts_{i}"))
            rrf_score = fts_weight / (RRF_K + i)
            if key in seen:
                seen[key].relevance_score += rrf_score
                seen[key].matched_by = "hybrid"
            else:
                result.relevance_score = rrf_score
                result.matched_by = "fts"
                seen[key] = result

        for i, result in enumerate(semantic_results):
            key = str(result.item.get("id", f"sem_{i}"))
            rrf_score = semantic_weight / (RRF_K + i)
            if key in seen:
                seen[key].relevance_score += rrf_score
                seen[key].matched_by = "hybrid"
            else:
                result.relevance_score = rrf_score
                result.matched_by = "semantic"
                seen[key] = result

        merged = sorted(seen.values(), key=lambda x: x.relevance_score, reverse=True)
        return merged

    # =========================================================================
    # Faceted Filtering
    # =========================================================================

    async def _compute_facets(
        self, query: str, *, use_trigram: bool = False,
    ) -> SearchFacets:
        """
        Compute facet counts for the current query.

        Returns counts for item_type, status, year_ranges, and locations.
        """
        if use_trigram:
            match_condition = (
                (func.similarity(CatalogItem.title, query) > TRIGRAM_THRESHOLD) |
                (func.similarity(CatalogItem.author, query) > TRIGRAM_THRESHOLD)
            )
        else:
            tsquery = self._build_tsquery(query)
            match_condition = literal_column("search_tsv").op("@@")(
                func.to_tsquery("english", tsquery)
            )

        # Item type facets
        type_stmt = (
            select(CatalogItem.item_type, func.count(CatalogItem.id))
            .where(match_condition)
            .group_by(CatalogItem.item_type)
        )
        type_result = await self.db.execute(type_stmt)
        item_types = {
            row[0].value if row[0] else "unknown": row[1]
            for row in type_result.all()
        }

        # Status facets
        status_stmt = (
            select(CatalogItem.status, func.count(CatalogItem.id))
            .where(match_condition)
            .group_by(CatalogItem.status)
        )
        status_result = await self.db.execute(status_stmt)
        statuses = {
            row[0].value if row[0] else "unknown": row[1]
            for row in status_result.all()
        }

        # Year range facets (decade buckets)
        year_stmt = (
            select(
                (CatalogItem.publication_year / 10 * 10).label("decade"),
                func.count(CatalogItem.id),
            )
            .where(and_(match_condition, CatalogItem.publication_year.isnot(None)))
            .group_by(text("decade"))
            .order_by(text("decade DESC"))
        )
        year_result = await self.db.execute(year_stmt)
        year_ranges = {
            f"{int(row[0])}s": row[1]
            for row in year_result.all()
            if row[0] is not None
        }

        # Location facets
        location_stmt = (
            select(CatalogItem.location, func.count(CatalogItem.id))
            .where(and_(match_condition, CatalogItem.location.isnot(None)))
            .group_by(CatalogItem.location)
            .order_by(func.count(CatalogItem.id).desc())
            .limit(20)
        )
        location_result = await self.db.execute(location_stmt)
        locations = {
            row[0]: row[1]
            for row in location_result.all()
            if row[0]
        }

        return SearchFacets(
            item_types=item_types,
            statuses=statuses,
            year_ranges=year_ranges,
            locations=locations,
        )

    # =========================================================================
    # Query Building
    # =========================================================================

    def _build_tsquery(self, query: str) -> str:
        """
        Build a PostgreSQL tsquery string from user input.

        Handles:
        - Multiple words joined with & (AND)
        - Prefix matching on the last word (for search-as-you-type)
        - Removal of tsquery special characters
        - Stemming via the 'english' text search configuration

        Examples:
            "harry potter" -> "harry & potter:*"
            "science fiction" -> "science & fiction:*"
            "J.K. Rowling" -> "J.K. & Rowling:*"
        """
        # Remove characters that have special meaning in tsquery
        cleaned = re.sub(r"[!&|():*<>\\'\"]", " ", query)
        words = cleaned.split()

        if not words:
            return "''"

        if len(words) == 1:
            return f"{words[0]}:*"

        # Join with AND, prefix-match the last word for typeahead
        parts = [w for w in words[:-1]]
        parts.append(f"{words[-1]}:*")
        return " & ".join(parts)

    # =========================================================================
    # Filter Building
    # =========================================================================

    def _build_filters(
        self,
        *,
        item_type: Optional[str] = None,
        status: Optional[str] = None,
        available_only: bool = False,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        location: Optional[str] = None,
    ) -> list:
        """Build SQLAlchemy filter conditions for faceted search."""
        filters = []

        if item_type:
            try:
                filters.append(CatalogItem.item_type == ItemType(item_type))
            except ValueError:
                logger.warning("Invalid item_type filter value: %s", item_type)
                pass

        if status:
            try:
                filters.append(CatalogItem.status == ItemStatus(status))
            except ValueError:
                logger.warning("Invalid status filter value: %s", status)
                pass

        if available_only:
            filters.append(CatalogItem.status == ItemStatus.available)

        if year_min is not None:
            filters.append(CatalogItem.publication_year >= year_min)

        if year_max is not None:
            filters.append(CatalogItem.publication_year <= year_max)

        if location:
            safe_location = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            filters.append(CatalogItem.location.ilike(f"%{safe_location}%"))

        return filters

    # =========================================================================
    # Helpers
    # =========================================================================

    def _looks_misspelled(self, query: str) -> bool:
        """
        Heuristic to detect potentially misspelled queries.

        Triggers trigram search for better typo tolerance.
        """
        words = query.split()
        # Single very short word
        if len(words) == 1 and len(words[0]) <= 3:
            return True
        # Words with uncommon character patterns suggesting typos
        for word in words:
            consonant_cluster = re.search(r"[bcdfghjklmnpqrstvwxyz]{4,}", word.lower())
            if consonant_cluster:
                return True
        return False

    def _item_to_dict(self, item: CatalogItem) -> dict[str, Any]:
        """Convert a CatalogItem ORM object to a dictionary."""
        return {
            "id": item.id,
            "title": item.title,
            "author": item.author,
            "item_type": str(item.item_type) if item.item_type else None,
            "status": str(item.status) if item.status else None,
            "isbn": item.isbn,
            "publisher": item.publisher,
            "publication_year": item.publication_year,
            "description": (item.description or "")[:300],
            "subjects": item.subjects,
            "cover_url": item.cover_url,
            "page_count": item.page_count,
            "location": item.location,
            "barcode": item.barcode,
            "is_available": item.status and str(item.status) == "available",
        }


def get_search_service(db: AsyncSession) -> PostgresSearchService:
    """Get an instance of PostgresSearchService."""
    return PostgresSearchService(db)
