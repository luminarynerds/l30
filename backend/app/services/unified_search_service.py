# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unified Search Service.

Provides server-side unified search across physical catalog and digital collections:
- Local catalog items (physical books, DVDs, etc.)
- Palace Project digital content (ebooks, audiobooks)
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
from enum import Enum
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from ..core.tracing import get_tracer, add_span_attributes
from .catalog_subjects import parse_subjects_field
from app.core.datetime_utils import utc_now
from app.models.catalog import ItemStatus

logger = logging.getLogger(__name__)
tracer = get_tracer(__name__)


class ContentSource(str, Enum):
    """Source of search result."""
    LOCAL = "local"
    PALACE = "palace"
    INDIE = "indie"


class ContentFormat(str, Enum):
    """Content format type.

    Values that overlap with patron-borrowable catalog items must stay in sync
    with `app.models.catalog.ItemType` (lowercase string values). Adding a
    value here without a matching entry in
    `UnifiedSearchService._FORMAT_MAP` lets the format pass API validation
    but never matches any local row (the per-item coercion falls through to
    OTHER). Update both together.
    """
    BOOK = "book"
    EBOOK = "ebook"
    AUDIOBOOK = "audiobook"
    DVD = "dvd"
    BLURAY = "bluray"
    CD = "cd"
    VINYL = "vinyl"
    MAGAZINE = "magazine"
    GAME = "game"
    EQUIPMENT = "equipment"
    KIT = "kit"
    TOOL = "tool"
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

    _FORMAT_MAP = {
        "book": ContentFormat.BOOK,
        "ebook": ContentFormat.EBOOK,
        "audiobook": ContentFormat.AUDIOBOOK,
        "dvd": ContentFormat.DVD,
        "bluray": ContentFormat.BLURAY,
        "cd": ContentFormat.CD,
        "vinyl": ContentFormat.VINYL,
        "magazine": ContentFormat.MAGAZINE,
        "game": ContentFormat.GAME,
        "equipment": ContentFormat.EQUIPMENT,
        "kit": ContentFormat.KIT,
        "tool": ContentFormat.TOOL,
    }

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
        year_min: int | None = None,
        year_max: int | None = None,
        min_lexile: int | None = None,
        max_lexile: int | None = None,
        language: list[str] | None = None,
        sort_by: str | None = None,
        sort_direction: str | None = None,
        is_large_print: bool | None = None,
        publisher: str | None = None,
        location: str | None = None,
        subject_facets: list[str] | None = None,
        author_facets: list[str] | None = None,
        series_facets: list[str] | None = None,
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

            # Indie/MetisLib cannot honor two filters and is dropped entirely
            # when either is active (drop-source rule):
            #  - lexile: MetisLib carries no lexile data at all
            #  - language: MetisLib uses ISO 639-1 codes (e.g. "en"); the API
            #    contract + local BIBFRAME use ISO 639-2/B (e.g. "eng"), so
            #    indie cannot satisfy the documented language filter.
            indie_cannot_filter = (
                bool(is_large_print)
                or bool(publisher)
                or bool(location)
                or min_lexile is not None
                or max_lexile is not None
                or language
            )
            if indie_cannot_filter:
                sources = [s for s in sources if s != ContentSource.INDIE]

            add_span_attributes(**{"search.sources": [s.value for s in sources]})

            # Run searches in parallel
            search_tasks = []

            if ContentSource.LOCAL in sources:
                search_tasks.append(
                    self._search_local_catalog(
                        query, formats, limit + offset,
                        year_min=year_min, year_max=year_max,
                        min_lexile=min_lexile, max_lexile=max_lexile,
                        language=language,
                        available_only=available_only,
                        sort_by=sort_by,
                        sort_direction=sort_direction,
                        is_large_print=is_large_print,
                        publisher=publisher,
                        location=location,
                        subject_facets=subject_facets,
                        author_facets=author_facets,
                        series_facets=series_facets,
                    )
                )

            if ContentSource.INDIE in sources:
                search_tasks.append(
                    self._search_indie_ebooks(
                        query, formats, limit + offset,
                        year_min=year_min, year_max=year_max,
                        language=language,
                    )
                )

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

            for source, results in zip(searched_sources, results_lists):
                source_key = source.value
                sources_searched.append(source_key)
                source_counts[source_key] = len(results)
                all_results.extend(results)

            # Sort by relevance
            all_results.sort(key=lambda r: r.relevance_score, reverse=True)

            # Apply pagination
            paginated = all_results[offset:offset + limit]

            elapsed_ms = (utc_now() - start_time).total_seconds() * 1000

            return UnifiedSearchResponse(
                query=query,
                total_results=len(all_results),
                results=paginated,
                sources_searched=sources_searched,
                source_counts=source_counts,
                search_time_ms=round(elapsed_ms, 1),
                has_more=len(all_results) > offset + limit,
            )

    # =========================================================================
    # Local Catalog Search
    # =========================================================================

    async def _search_local_catalog(
        self,
        query: str,
        formats: list[ContentFormat] | None,
        limit: int,
        *,
        year_min: int | None = None,
        year_max: int | None = None,
        min_lexile: int | None = None,
        max_lexile: int | None = None,
        language: list[str] | None = None,
        available_only: bool = False,
        sort_by: str | None = None,
        sort_direction: str | None = None,
        is_large_print: bool | None = None,
        publisher: str | None = None,
        location: str | None = None,
        subject_facets: list[str] | None = None,
        author_facets: list[str] | None = None,
        series_facets: list[str] | None = None,
    ) -> list[UnifiedSearchResult]:
        """Search the local catalog via the canonical filter-aware helper.

        Delegates to ``_execute_catalog_search`` so year/lexile/language/availability
        (incl. the BIBFRAME language join), anonymous visibility, and
        caching all behave identically to ``/catalog/*``.

        The ``formats`` filter is also pushed down into SQL via
        ``item_types`` so the per_page window does not drop matches that
        the default-relevance ordering puts behind books (see PR #936).
        ContentFormat values that have no ItemType analog (video_streaming,
        music, comic, other) are skipped from the SQL push-down; the
        Python post-filter still catches those should they appear in a
        result row.
        """
        try:
            # Imported inside the method to avoid a circular import (catalog.helpers imports back into services).
            from ..api.v1.catalog.helpers import _execute_catalog_search
            from ..models.catalog import ItemType as _ItemType

            item_types_sql: list[_ItemType] | None = None
            if formats:
                item_types_sql = []
                for f in formats:
                    try:
                        item_types_sql.append(_ItemType(f.value))
                    except ValueError:
                        pass
                item_types_sql = item_types_sql or None

            is_browse = query in ("", "*")
            result = await _execute_catalog_search(
                self.db,
                q=None if is_browse else query,
                item_types=item_types_sql,
                year_min=year_min,
                year_max=year_max,
                min_lexile=min_lexile,
                max_lexile=max_lexile,
                language=language,
                status=ItemStatus.available if available_only else None,
                publisher=publisher,
                location=location,
                subject_facets=subject_facets,
                author_facets=author_facets,
                series_facets=series_facets,
                sort_by=sort_by,
                sort_direction=sort_direction,
                is_large_print=is_large_print,
                page=1,
                per_page=min(limit, 200),  # cap; cross-source pagination drift is a documented known limitation
                current_user=None,  # anonymous: PUBLIC + CATALOGED only
            )
            items = result.get("items", [])

            results: list[UnifiedSearchResult] = []
            for item in items:
                raw_type = item.get("item_type")
                content_format = self._FORMAT_MAP.get(
                    raw_type if isinstance(raw_type, str) else "other",
                    ContentFormat.OTHER,
                )
                # No Python post-filter on `content_format` here: the
                # `formats` filter is now SQL-authoritative via item_types
                # push-down. Keeping a redundant Python check would be a
                # new silent-drop vector if _FORMAT_MAP and ItemType drift
                # apart again (a ContentFormat without a _FORMAT_MAP entry
                # would coerce to OTHER, fail the post-filter, and the row
                # would vanish despite SQL having approved it).

                subjects_val = item.get("subjects")
                if isinstance(subjects_val, list):
                    subjects = subjects_val
                elif isinstance(subjects_val, str) and subjects_val:
                    # Shared parser handles comma, semicolon, and legacy
                    # array-literal shapes -- the previous comma-only split
                    # dropped both semicolon-delimited rows and the
                    # ``"['Fiction','Memoir']"`` shape entirely.
                    subjects = parse_subjects_field(subjects_val)
                else:
                    subjects = []

                isbn = item.get("isbn")
                dedup_key = isbn or hashlib.md5(
                    f"{item.get('title','')}:{item.get('author','') or ''}".lower().encode()
                ).hexdigest()

                results.append(UnifiedSearchResult(
                    id=f"local:{item.get('id')}",
                    source=ContentSource.LOCAL,
                    source_id=str(item.get("id")),
                    title=item.get("title", ""),
                    author=item.get("author"),
                    authors=[item["author"]] if item.get("author") else [],
                    format=content_format,
                    description=item.get("description"),
                    cover_url=item.get("cover_url"),
                    isbn=isbn,
                    publisher=item.get("publisher"),
                    publication_year=item.get("publication_year"),
                    subjects=subjects,
                    is_available=(item.get("status") == "available"),
                    relevance_score=1.0,
                    dedup_key=dedup_key,
                ))
            return results
        except Exception:
            logger.exception("Local catalog search failed for query: %s", query)
            return []


    # =========================================================================
    # Indie Ebook Search (MetisLib)
    # =========================================================================

    async def _search_indie_ebooks(
        self,
        query: str,
        formats: list[ContentFormat] | None,
        limit: int,
        *,
        year_min: int | None = None,
        year_max: int | None = None,
        language: list[str] | None = None,
    ) -> list[UnifiedSearchResult]:
        """Search indie ebooks via MetisLib catalog API."""
        if formats and ContentFormat.EBOOK not in formats:
            return []
        try:
            from ..services.metislib_client import get_metislib_client
            client = get_metislib_client()
            is_browse = query in ("", "*")
            data = await client.search_catalog(
                query=None if is_browse else query,
                per_page=min(limit, 50),
            )
            items = data.get("items", []) if isinstance(data, dict) else []

            results = []
            for item in items:
                title = item.get("title", "")
                author = item.get("author_name") or item.get("author")
                ebook_id = item.get("id", "")
                isbn = item.get("isbn")

                dedup_key = isbn or hashlib.md5(
                    f"{title}:{author or ''}".lower().encode()
                ).hexdigest()

                results.append(UnifiedSearchResult(
                    id=f"indie:{ebook_id}",
                    source=ContentSource.INDIE,
                    source_id=str(ebook_id),
                    title=title,
                    author=author,
                    authors=[author] if author else [],
                    format=ContentFormat.EBOOK,
                    format_details=["epub"],
                    description=item.get("description"),
                    cover_url=item.get("cover_url"),
                    isbn=isbn,
                    publisher=item.get("publisher"),
                    publication_year=item.get("publication_year"),
                    subjects=[],
                    language=item.get("language", "en"),
                    is_available=True,
                    download_formats=["epub"],
                    # MetisLib returns ts_rank when q is set; fall back
                    # to the historical flat 0.9 for browse / older
                    # MetisLib versions that don't expose rank.
                    relevance_score=float(item["rank"]) if item.get("rank") is not None else 0.9,
                    dedup_key=dedup_key,
                ))

            if year_min is not None:
                results = [r for r in results
                           if r.publication_year is not None
                           and r.publication_year >= year_min]
            if year_max is not None:
                results = [r for r in results
                           if r.publication_year is not None
                           and r.publication_year <= year_max]
            return results
        except Exception:
            logger.exception("Indie ebook search failed for query: %s", query)
            return []


def get_unified_search_service(db):
    return UnifiedSearchService(db)
