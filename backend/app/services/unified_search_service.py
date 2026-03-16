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
from ..models.catalog import CatalogItem
from ..models.indie_author import IndieEbook, IndieAuthor, EbookSubmissionStatus, AuthorVerificationStatus
from ..models.overdrive import OverDriveCatalogLink
from ..services.overdrive_service import OverDriveService, get_overdrive_service
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
tracer = get_tracer(__name__)


class ContentSource(str, Enum):
    """Source of search result."""
    LOCAL = "local"
    OVERDRIVE = "overdrive"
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
        self._overdrive: OverDriveService | None = None

    @property
    def overdrive(self) -> OverDriveService:
        if self._overdrive is None:
            self._overdrive = get_overdrive_service()
        return self._overdrive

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
                sources = [ContentSource.LOCAL, ContentSource.OVERDRIVE, ContentSource.INDIE]

            add_span_attributes(**{"search.sources": [s.value for s in sources]})

            # Run DB-bound searches sequentially (they share the same async session),
            # and external API searches (OverDrive) can run in parallel with them.
            all_results: list[UnifiedSearchResult] = []
            source_counts: dict[str, int] = {}
            sources_searched: list[str] = []

            search_limit = limit + offset

            # External API searches (safe to run in parallel with DB work)
            external_tasks = []
            external_sources = []
            if ContentSource.OVERDRIVE in sources:
                external_tasks.append(self._search_overdrive(query, formats, search_limit))
                external_sources.append(ContentSource.OVERDRIVE)

            # DB-bound searches (must be sequential on same session)
            with tracer.start_as_current_span("unified_search.db_sources"):
                if ContentSource.LOCAL in sources:
                    local_results = await self._search_local_catalog(query, formats, search_limit)
                    all_results.extend(local_results)
                    source_counts[ContentSource.LOCAL.value] = len(local_results)
                    sources_searched.append(ContentSource.LOCAL.value)

                if ContentSource.INDIE in sources:
                    indie_results = await self._search_indie_ebooks(query, formats, search_limit)
                    all_results.extend(indie_results)
                    source_counts[ContentSource.INDIE.value] = len(indie_results)
                    sources_searched.append(ContentSource.INDIE.value)

            # Collect external results
            if external_tasks:
                with tracer.start_as_current_span("unified_search.external_sources"):
                    external_results_lists = await asyncio.gather(*external_tasks)
                for i, results in enumerate(external_results_lists):
                    source = external_sources[i]
                    all_results.extend(results)
                    source_counts[source.value] = len(results)
                    sources_searched.append(source.value)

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
                search_filter = or_(
                    CatalogItem.title.ilike(f"%{query}%"),
                    CatalogItem.author.ilike(f"%{query}%"),
                    CatalogItem.isbn.ilike(f"%{query}%"),
                    CatalogItem.description.ilike(f"%{query}%"),
                    CatalogItem.subjects.ilike(f"%{query}%"),
                )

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

                    # Skip if format filter doesn't match
                    if formats and format_type not in formats:
                        continue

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
                        is_available=str(getattr(item, "status", "")) == "available",
                        relevance_score=relevance,
                        dedup_key=self._generate_dedup_key(item.isbn, item.title, item.author),
                    )
                    results.append(result)

                add_span_attributes(**{"search.local_result_count": len(results)})
                return results

            except Exception as e:
                logger.error(f"Local catalog search error: {e}")
                return []

    async def _search_overdrive(
        self,
        query: str,
        formats: list[ContentFormat] | None,
        limit: int,
    ) -> list[UnifiedSearchResult]:
        """Search OverDrive digital catalog."""
        with tracer.start_as_current_span("unified_search.overdrive"):
            add_span_attributes(**{"search.source": "overdrive", "search.query": query})
            try:
                if not self.overdrive.is_configured:
                    return []

                # Map formats to OverDrive format filter
                format_filter = None
                if formats:
                    if ContentFormat.EBOOK in formats:
                        format_filter = "ebook-epub-adobe"
                    elif ContentFormat.AUDIOBOOK in formats:
                        format_filter = "audiobook-mp3"

                # Search OverDrive
                od_results = await self.overdrive.search_catalog(
                    query=query,
                    limit=limit,
                    format_type=format_filter,
                )

                results = []
                for product in od_results.get("products", []):
                    # Determine format from OverDrive formats
                    od_formats = product.get("formats", [])
                    format_type = self._map_overdrive_format(od_formats)

                    # Calculate relevance
                    title = product.get("title", "")
                    author = product.get("primaryCreator", {}).get("name", "")
                    relevance = self._calculate_relevance(query, title, author)

                    # Get availability
                    availability = product.get("availability", {})
                    copies_available = availability.get("copiesAvailable", 0)
                    copies_owned = availability.get("copiesOwned", 0)
                    holds = availability.get("numberOfHolds", 0)

                    result = UnifiedSearchResult(
                        id=f"overdrive:{product.get('id')}",
                        source=ContentSource.OVERDRIVE,
                        source_id=product.get("id", ""),
                        title=title or "Unknown Title",
                        author=author,
                        authors=[c.get("name") for c in product.get("creators", []) if c.get("name")],
                        format=format_type,
                        format_details=[f.get("id") for f in od_formats],
                        description=product.get("shortDescription") or product.get("fullDescription"),
                        cover_url=product.get("images", {}).get("cover", {}).get("href"),
                        isbn=self._extract_overdrive_isbn(product),
                        publisher=product.get("publisher", {}).get("name"),
                        publication_year=self._parse_year(product.get("publishDate")),
                        subjects=[s.get("name") for s in product.get("subjects", []) if s.get("name")],
                        language=product.get("languages", [{}])[0].get("name") if product.get("languages") else None,
                        is_available=copies_available > 0,
                        copies_available=copies_available,
                        copies_total=copies_owned,
                        hold_count=holds,
                        estimated_wait_days=availability.get("estimatedWaitDays"),
                        download_formats=[f.get("id") for f in od_formats if f.get("id")],
                        relevance_score=relevance,
                        dedup_key=self._generate_dedup_key(
                            self._extract_overdrive_isbn(product), title, author
                        ),
                    )
                    results.append(result)

                add_span_attributes(**{"search.overdrive_result_count": len(results)})
                return results

            except Exception as e:
                logger.error(f"OverDrive search error: {e}")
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
                search_filter = or_(
                    IndieEbook.title.ilike(f"%{query}%"),
                    IndieEbook.description.ilike(f"%{query}%"),
                    IndieEbook.genre.ilike(f"%{query}%"),
                    IndieEbook.isbn.ilike(f"%{query}%"),
                    IndieAuthor.pen_name.ilike(f"%{query}%"),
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

    _LOCAL_FORMAT_MAP: dict[str, ContentFormat] = {
        "ebook": ContentFormat.EBOOK,
        "audiobook": ContentFormat.AUDIOBOOK,
        "book": ContentFormat.BOOK,
        "dvd": ContentFormat.DVD,
        "bluray": ContentFormat.BLURAY,
        "cd": ContentFormat.CD,
        "vinyl": ContentFormat.MUSIC,
        "magazine": ContentFormat.MAGAZINE,
        "game": ContentFormat.OTHER,
        "equipment": ContentFormat.OTHER,
        "kit": ContentFormat.OTHER,
    }

    def _map_local_format(self, item_type: str | None) -> ContentFormat:
        """Map local catalog item type to ContentFormat."""
        if not item_type:
            return ContentFormat.OTHER
        return self._LOCAL_FORMAT_MAP.get(item_type.lower(), ContentFormat.OTHER)

    def _map_overdrive_format(self, formats: list[dict]) -> ContentFormat:
        """Map OverDrive formats to ContentFormat."""
        format_ids = [f.get("id", "").lower() for f in formats]

        if any("audiobook" in f for f in format_ids):
            return ContentFormat.AUDIOBOOK
        elif any("ebook" in f for f in format_ids):
            return ContentFormat.EBOOK
        elif any("magazine" in f for f in format_ids):
            return ContentFormat.MAGAZINE
        elif any("video" in f for f in format_ids):
            return ContentFormat.VIDEO_STREAMING

        return ContentFormat.EBOOK  # Default for OverDrive

    def _extract_overdrive_isbn(self, product: dict) -> str | None:
        """Extract ISBN from OverDrive product."""
        formats = product.get("formats", [])
        for fmt in formats:
            identifiers = fmt.get("identifiers", [])
            for ident in identifiers:
                if ident.get("type") == "ISBN":
                    return ident.get("value")
        return None

    def _parse_year(self, date_str: str | None) -> int | None:
        """Parse year from date string."""
        if not date_str:
            return None
        try:
            # Try to extract 4-digit year
            for i in range(len(date_str) - 3):
                if date_str[i:i+4].isdigit():
                    year = int(date_str[i:i+4])
                    if 1800 <= year <= 2100:
                        return year
        except (ValueError, IndexError) as e:
            logger.warning("Failed to extract year from date string %s: %s", date_str, e)
            pass
        return None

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
