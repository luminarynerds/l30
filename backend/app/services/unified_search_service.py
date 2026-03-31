"""
Unified Search Service.

Provides server-side unified search across physical catalog and digital collections:
- Local catalog items (physical books, DVDs, etc.)
- Palace Project digital content (ebooks, audiobooks)
- Streaming services (Kanopy)
- Indie ebooks

Features:
- Parallel search across all sources
- Result deduplication by ISBN
- Unified availability display
- Relevance scoring and sorting
"""
import asyncio
import hashlib
import logging
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.tracing import get_tracer, add_span_attributes
from ..models.catalog import CatalogItem, ItemStatus
from ..models.indie_author import IndieEbook, IndieAuthor, EbookSubmissionStatus, AuthorVerificationStatus
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
tracer = get_tracer(__name__)


class ContentSource(str, Enum):
    """Source of search result."""
    LOCAL = "local"
    PALACE = "palace"
    KANOPY = "kanopy"
    INDIE = "indie"


class ContentFormat(str, Enum):
    """Content format type."""
    BOOK = "book"
    EBOOK = "ebook"
    AUDIOBOOK = "audiobook"
    DVD = "dvd"
    BLURAY = "bluray"
    CD = "cd"
    MAGAZINE = "magazine"
    VIDEO_STREAMING = "video_streaming"
    MUSIC = "music"
    COMIC = "comic"
    OTHER = "other"


@dataclass
class UnifiedSearchResult:
    """Unified search result across all sources."""
    # Identification
    id: str  # Unique ID (source:source_id)
    source: ContentSource
    source_id: str  # ID in source system

    # Core metadata
    title: str
    author: str | None = None
    authors: list[str] = field(default_factory=list)
    format: ContentFormat = ContentFormat.OTHER
    format_details: list[str] = field(default_factory=list)  # Specific formats available

    # Descriptive metadata
    description: str | None = None
    cover_url: str | None = None
    isbn: str | None = None
    publisher: str | None = None
    publication_year: int | None = None
    subjects: list[str] = field(default_factory=list)
    language: str | None = None

    # Availability
    is_available: bool = False
    copies_available: int | None = None
    copies_total: int | None = None
    hold_count: int | None = None
    estimated_wait_days: int | None = None

    # For digital content
    download_formats: list[str] = field(default_factory=list)

    # Scoring
    relevance_score: float = 1.0

    # Deduplication
    dedup_key: str | None = None  # ISBN or title+author hash for dedup

    # Related items (for grouped results)
    related_sources: list[dict[str, Any]] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        """Convert to dictionary."""
        return {
            "id": self.id,
            "source": self.source.value,
            "source_id": self.source_id,
            "title": self.title,
            "author": self.author,
            "authors": self.authors,
            "format": self.format.value,
            "format_details": self.format_details,
            "description": self.description,
            "cover_url": self.cover_url,
            "isbn": self.isbn,
            "publisher": self.publisher,
            "publication_year": self.publication_year,
            "subjects": self.subjects,
            "language": self.language,
            "is_available": self.is_available,
            "copies_available": self.copies_available,
            "copies_total": self.copies_total,
            "hold_count": self.hold_count,
            "estimated_wait_days": self.estimated_wait_days,
            "download_formats": self.download_formats,
            "relevance_score": self.relevance_score,
            "related_sources": self.related_sources,
        }


@dataclass
class UnifiedSearchResponse:
    """Response from unified search."""
    query: str
    total_results: int
    results: list[UnifiedSearchResult]
    sources_searched: list[str]
    source_counts: dict[str, int]
    search_time_ms: float
    has_more: bool = False

    def to_dict(self) -> dict[str, Any]:
        return {
            "query": self.query,
            "total_results": self.total_results,
            "results": [r.to_dict() for r in self.results],
            "sources_searched": self.sources_searched,
            "source_counts": self.source_counts,
            "search_time_ms": self.search_time_ms,
            "has_more": self.has_more,
        }


class UnifiedSearchService:
    """
    Service for searching across all library content sources.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    # =========================================================================
    # Main Search Method
    # =========================================================================

    async def search(
        self,
        query: str,
        sources: list[ContentSource] | None = None,
        formats: list[ContentFormat] | None = None,
        available_only: bool = False,
        limit: int = 50,
        offset: int = 0,
        deduplicate: bool = True,
    ) -> UnifiedSearchResponse:
        """
        Perform unified search across all content sources.

        Args:
            query: Search query string
            sources: Filter to specific sources (default: all)
            formats: Filter to specific formats
            available_only: Only return available items
            limit: Maximum results to return
            offset: Pagination offset
            deduplicate: Merge results with same ISBN

        Returns:
            UnifiedSearchResponse with merged results
        """
        with tracer.start_as_current_span("unified_search.search"):
            add_span_attributes(
                **{"search.query": query, "search.limit": limit, "search.offset": offset,
                   "search.available_only": available_only, "search.deduplicate": deduplicate}
            )
            start_time = utc_now()

            # Default to all sources
            if sources is None:
                sources = [ContentSource.LOCAL, ContentSource.INDIE]

            add_span_attributes(**{"search.sources": [s.value for s in sources]})

            # Run searches in parallel
            search_tasks = []

            if ContentSource.LOCAL in sources:
                search_tasks.append(self._search_local_catalog(query, formats, limit + offset))

            if ContentSource.INDIE in sources:
                search_tasks.append(self._search_indie_ebooks(query, formats, limit + offset))

            # Execute all searches concurrently
            # Each search method handles its own errors and returns [] on failure
            with tracer.start_as_current_span("unified_search.parallel_sources"):
                results_lists = await asyncio.gather(*search_tasks)

            # Collect results
            all_results: list[UnifiedSearchResult] = []
            source_counts: dict[str, int] = {}
            sources_searched: list[str] = []

            # Build list of which sources were actually searched (in task order)
            searched_sources: list[ContentSource] = []
            if ContentSource.LOCAL in sources:
                searched_sources.append(ContentSource.LOCAL)
            if ContentSource.INDIE in sources:
                searched_sources.append(ContentSource.INDIE)

            for i, results in enumerate(results_lists):
                source = searched_sources[i]
                sources_searched.append(source.value)

                all_results.extend(results)
                source_counts[source.value] = len(results)

            # Deduplicate by ISBN if requested
            if deduplicate:
                pre_dedup_count = len(all_results)
                with tracer.start_as_current_span("unified_search.deduplicate"):
                    all_results = self._deduplicate_results(all_results)
                add_span_attributes(**{
                    "search.pre_dedup_count": pre_dedup_count,
                    "search.post_dedup_count": len(all_results),
                })

            # Filter for availability if requested
            if available_only:
                all_results = [r for r in all_results if r.is_available]

            # Sort by relevance
            all_results.sort(key=lambda r: r.relevance_score, reverse=True)

            # Paginate
            total = len(all_results)
            paginated = all_results[offset : offset + limit]

            elapsed_ms = (utc_now() - start_time).total_seconds() * 1000

            add_span_attributes(**{
                "search.total_results": total,
                "search.returned_results": len(paginated),
                "search.elapsed_ms": round(elapsed_ms, 2),
            })

            return UnifiedSearchResponse(
                query=query,
                total_results=total,
                results=paginated,
                sources_searched=sources_searched,
                source_counts=source_counts,
                search_time_ms=round(elapsed_ms, 2),
                has_more=total > offset + limit,
            )

    # =========================================================================
    # Source-Specific Search Methods
    # =========================================================================

    async def _search_local_catalog(
        self,
        query: str,
        formats: list[ContentFormat] | None,
        limit: int,
    ) -> list[UnifiedSearchResult]:
        """Search local catalog database."""
        with tracer.start_as_current_span("unified_search.local_catalog"):
            add_span_attributes(**{"search.source": "local", "search.query": query})
            try:
                # Build search query
                safe_query = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
                search_filter = or_(
                    CatalogItem.title.ilike(f"%{safe_query}%"),
                    CatalogItem.author.ilike(f"%{safe_query}%"),
                    CatalogItem.isbn.ilike(f"%{safe_query}%"),
                    CatalogItem.description.ilike(f"%{safe_query}%"),
                )

                # Apply format filter at SQL level to avoid limit/filter interaction bug
                if formats:
                    format_item_types = self._get_item_types_for_formats(formats)
                    if format_item_types:
                        stmt = (
                            select(CatalogItem)
                            .where(search_filter, CatalogItem.item_type.in_(format_item_types))
                            .limit(limit)
                        )
                    else:
                        return []
                else:
                    stmt = (
                        select(CatalogItem)
                        .where(search_filter)
                        .limit(limit)
                    )

                result = await self.db.execute(stmt)
                items = result.scalars().all()

                results = []
                for item in items:
                    # Map item type to format
                    format_type = self._map_local_format(item.item_type)

                    # Calculate relevance (simple title match scoring)
                    relevance = self._calculate_relevance(query, item.title, item.author)

                    result = UnifiedSearchResult(
                        id=f"local:{item.id}",
                        source=ContentSource.LOCAL,
                        source_id=str(item.id),
                        title=item.title or "Unknown Title",
                        author=item.author,
                        authors=[item.author] if item.author else [],
                        format=format_type,
                        format_details=[item.item_type] if item.item_type else [],
                        description=item.description,
                        cover_url=item.cover_url,
                        isbn=item.isbn,
                        publisher=item.publisher,
                        publication_year=item.publication_year,
                        subjects=item.subjects if isinstance(item.subjects, list) else [],
                        language=getattr(item, "language", None),
                        is_available=item.status == ItemStatus.available if item.status else False,
                        copies_available=getattr(item, "copies_available", None),
                        copies_total=getattr(item, "copies_total", None),
                        hold_count=getattr(item, "hold_count", None),
                        relevance_score=relevance,
                        dedup_key=self._generate_dedup_key(item.isbn, item.title, item.author),
                    )
                    results.append(result)

                add_span_attributes(**{"search.local_result_count": len(results)})
                return results

            except Exception as e:
                logger.error(f"Local catalog search error: {e}")
                return []

    async def _search_indie_ebooks(
        self,
        query: str,
        formats: list[ContentFormat] | None,
        limit: int,
    ) -> list[UnifiedSearchResult]:
        """Search indie ebook catalog."""
        with tracer.start_as_current_span("unified_search.indie_ebooks"):
            add_span_attributes(**{"search.source": "indie", "search.query": query})
            try:
                # Skip if format filter excludes ebooks
                if formats and ContentFormat.EBOOK not in formats:
                    return []

                # Build search query
                safe_query = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
                search_filter = or_(
                    IndieEbook.title.ilike(f"%{safe_query}%"),
                    IndieEbook.description.ilike(f"%{safe_query}%"),
                    IndieEbook.isbn.ilike(f"%{safe_query}%"),
                    IndieAuthor.pen_name.ilike(f"%{safe_query}%"),
                )

                stmt = (
                    select(IndieEbook)
                    .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
                    .options(selectinload(IndieEbook.author))
                    .where(
                        search_filter,
                        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                        IndieEbook.lending_enabled == True,
                    )
                    .limit(limit)
                )

                result = await self.db.execute(stmt)
                items = result.scalars().all()

                results = []
                for item in items:
                    author_name = item.author.pen_name if item.author else None

                    # Calculate relevance
                    relevance = self._calculate_relevance(query, item.title, author_name)

                    # Availability
                    available_copies = item.available_copies
                    is_available = available_copies > 0

                    result = UnifiedSearchResult(
                        id=f"indie:{item.id}",
                        source=ContentSource.INDIE,
                        source_id=str(item.id),
                        title=item.title or "Unknown Title",
                        author=author_name,
                        authors=[author_name] if author_name else [],
                        format=ContentFormat.EBOOK,
                        format_details=[item.file_format.value] if item.file_format else [],
                        description=item.description,
                        cover_url=item.cover_url,
                        isbn=item.isbn,
                        publication_year=item.publication_year,
                        subjects=item.subjects if isinstance(item.subjects, list) else [],
                        language=item.language,
                        is_available=is_available,
                        copies_available=available_copies,
                        copies_total=item.total_copies,
                        download_formats=[item.file_format.value] if item.file_format else [],
                        relevance_score=relevance,
                        dedup_key=self._generate_dedup_key(item.isbn, item.title, author_name),
                    )
                    results.append(result)

                add_span_attributes(**{"search.indie_result_count": len(results)})
                return results

            except Exception as e:
                logger.error(f"Indie ebook search error: {e}")
                return []

    # =========================================================================
    # Deduplication
    # =========================================================================

    def _deduplicate_results(
        self, results: list[UnifiedSearchResult]
    ) -> list[UnifiedSearchResult]:
        """
        Deduplicate results by ISBN or title+author.

        When duplicates are found, merge them into a single result with
        information about all available sources.
        """
        seen: dict[str, UnifiedSearchResult] = {}

        for result in results:
            key = result.dedup_key
            if not key:
                # No dedup key, keep as-is with unique key
                key = f"unique:{result.id}"

            if key in seen:
                # Merge with existing result
                existing = seen[key]

                # Prefer indie source over local catalog — indie has richer data and correct links
                if result.source.value == 'indie' and existing.source.value == 'local':
                    # Swap: make indie the primary, demote local to related
                    result.related_sources.append({
                        "source": existing.source.value,
                        "source_id": existing.source_id,
                        "format": existing.format.value,
                        "is_available": existing.is_available,
                        "formats_available": existing.format_details,
                    })
                    seen[key] = result
                    continue

                # Add to related sources
                existing.related_sources.append({
                    "source": result.source.value,
                    "source_id": result.source_id,
                    "format": result.format.value,
                    "is_available": result.is_available,
                    "formats_available": result.format_details,
                })

                # Update availability (available if ANY source has it)
                if result.is_available:
                    existing.is_available = True

                # Keep higher relevance score
                if result.relevance_score > existing.relevance_score:
                    existing.relevance_score = result.relevance_score

                # Merge format details
                existing.format_details = list(
                    set(existing.format_details + result.format_details)
                )

                # Use better metadata if available
                if not existing.description and result.description:
                    existing.description = result.description
                if not existing.cover_url and result.cover_url:
                    existing.cover_url = result.cover_url

            else:
                # First time seeing this item
                seen[key] = result

        return list(seen.values())

    # =========================================================================
    # Helper Methods
    # =========================================================================

    def _generate_dedup_key(
        self, isbn: str | None, title: str | None, author: str | None
    ) -> str:
        """Generate deduplication key from ISBN or title+author."""
        if isbn:
            # Normalize ISBN (remove hyphens, spaces)
            clean_isbn = "".join(c for c in isbn if c.isdigit() or c == "X")
            if len(clean_isbn) >= 10:
                return f"isbn:{clean_isbn}"

        # Fall back to title+author hash
        if title:
            normalized = f"{(title or '').lower().strip()}|{(author or '').lower().strip()}"
            hash_value = hashlib.md5(normalized.encode()).hexdigest()[:12]
            return f"title:{hash_value}"

        return ""

    def _get_item_types_for_formats(self, formats: list[ContentFormat]) -> list[str]:
        """Map ContentFormat values to matching catalog item_type strings for SQL filtering."""
        format_to_types: dict[ContentFormat, list[str]] = {
            ContentFormat.BOOK: ["Book", "book", "Large Print", "large print"],
            ContentFormat.DVD: ["DVD", "dvd"],
            ContentFormat.BLURAY: ["Blu-ray", "blu-ray", "Bluray", "bluray"],
            ContentFormat.CD: ["CD", "cd", "Audio", "audio", "Audiobook", "audiobook"],
            ContentFormat.MAGAZINE: ["Magazine", "magazine", "Periodical", "periodical"],
        }
        item_types: list[str] = []
        for fmt in formats:
            item_types.extend(format_to_types.get(fmt, []))
        return item_types

    def _map_local_format(self, item_type: str | None) -> ContentFormat:
        """Map local catalog item type to ContentFormat."""
        if not item_type:
            return ContentFormat.OTHER

        item_type_lower = item_type.lower()
        if "book" in item_type_lower:
            return ContentFormat.BOOK
        elif "dvd" in item_type_lower:
            return ContentFormat.DVD
        elif "blu" in item_type_lower:
            return ContentFormat.BLURAY
        elif "cd" in item_type_lower or "audio" in item_type_lower:
            return ContentFormat.CD
        elif "magazine" in item_type_lower or "periodical" in item_type_lower:
            return ContentFormat.MAGAZINE

        return ContentFormat.OTHER

    def _calculate_relevance(
        self, query: str, title: str | None, author: str | None
    ) -> float:
        """Calculate simple relevance score."""
        score = 0.5  # Base score

        query_lower = query.lower()
        title_lower = (title or "").lower()
        author_lower = (author or "").lower()

        # Exact title match
        if query_lower == title_lower:
            score = 1.0
        # Title starts with query
        elif title_lower.startswith(query_lower):
            score = 0.9
        # Query in title
        elif query_lower in title_lower:
            score = 0.8
        # Query matches author
        elif query_lower in author_lower:
            score = 0.7

        return round(score, 2)


def get_unified_search_service(db: AsyncSession) -> UnifiedSearchService:
    """Get unified search service instance."""
    return UnifiedSearchService(db)
