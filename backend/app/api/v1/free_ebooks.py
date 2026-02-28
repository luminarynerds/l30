"""Unified Free Ebooks catalog endpoint.

Provides a single entry point to search across all free ebook sources:
- Project Gutenberg (70,000+ public domain ebooks)
- Open Library / Internet Archive (millions of free reads)
- Standard Ebooks (~900 beautifully formatted classics)
- LibriVox (18,000+ public domain audiobooks)
- Feedbooks (10,000+ public domain ebooks)
- ManyBooks (50,000+ curated free ebooks)
"""

import logging
from enum import Enum as PyEnum

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from .auth import get_current_user_optional
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/free-ebooks", tags=["free-ebooks"])


class FreeEbookSource(str, PyEnum):
    """Available free ebook sources."""
    GUTENBERG = "gutenberg"
    OPEN_LIBRARY = "open_library"
    STANDARD_EBOOKS = "standard_ebooks"
    LIBRIVOX = "librivox"
    FEEDBOOKS = "feedbooks"
    MANYBOOKS = "manybooks"
    ALL = "all"


class UnifiedBookResult(BaseModel):
    """A book result from any free ebook source."""
    source: str
    source_id: str  # Source-specific identifier
    title: str
    author: str | None = None
    cover_url: str | None = None
    language: str | None = None
    media_type: str = "ebook"  # ebook, audiobook
    detail_url: str  # API URL for full details
    formats: list[str] = []  # Available formats


class UnifiedSearchResponse(BaseModel):
    """Combined search results across all sources."""
    query: str | None
    total_results: int
    sources_searched: list[str]
    sources_failed: list[str] = []
    results: list[UnifiedBookResult]


class FreeEbooksOverview(BaseModel):
    """Overview of all free ebook sources."""
    sources: list[dict]
    total_cached_books: int
    total_cached_audiobooks: int


@router.get("/search", response_model=UnifiedSearchResponse)
async def unified_search(
    q: str = Query(..., min_length=1, description="Search query"),
    sources: str = Query("all", description="Comma-separated sources or 'all'"),
    page: int = Query(1, ge=1),
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Search across all free ebook sources simultaneously.

    Sources: gutenberg, open_library, standard_ebooks, librivox, feedbooks, manybooks, all
    """
    # Determine which sources to search
    if sources == "all":
        active_sources = [s for s in FreeEbookSource if s != FreeEbookSource.ALL]
    else:
        active_sources = []
        for s in sources.split(","):
            s = s.strip()
            try:
                active_sources.append(FreeEbookSource(s))
            except ValueError:
                pass

    results: list[UnifiedBookResult] = []
    sources_searched: list[str] = []
    sources_failed: list[str] = []

    # Search each source
    for source in active_sources:
        try:
            source_results = await _search_source(source, q, page, db)
            results.extend(source_results)
            sources_searched.append(source.value)
        except Exception as e:
            logger.warning(f"Failed to search {source.value}: {e}")
            sources_failed.append(source.value)

    return UnifiedSearchResponse(
        query=q,
        total_results=len(results),
        sources_searched=sources_searched,
        sources_failed=sources_failed,
        results=results,
    )


async def _search_source(
    source: FreeEbookSource,
    query: str,
    page: int,
    db: AsyncSession,
) -> list[UnifiedBookResult]:
    """Search a single source and return unified results."""
    results: list[UnifiedBookResult] = []

    if source == FreeEbookSource.GUTENBERG:
        from ...services.gutenberg_service import GutenbergService
        service = GutenbergService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="gutenberg",
                    source_id=str(book.gutenberg_id),
                    title=book.title,
                    author=book.primary_author,
                    cover_url=book.cover_url,
                    language=book.languages,
                    detail_url=f"/api/v1/gutenberg/books/{book.id}",
                    formats=["epub", "kindle", "html", "txt", "pdf"],
                ))
        finally:
            await service.close()

    elif source == FreeEbookSource.OPEN_LIBRARY:
        from ...services.open_library_service import OpenLibraryService
        service = OpenLibraryService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="open_library",
                    source_id=book.ol_work_id,
                    title=book.title,
                    author=book.primary_author,
                    cover_url=book.cover_url,
                    language=book.languages,
                    detail_url=f"/api/v1/open-library/books/{book.id}",
                    formats=["read_online", "epub", "pdf"],
                ))
        finally:
            await service.close()

    elif source == FreeEbookSource.STANDARD_EBOOKS:
        from ...services.standard_ebooks_service import StandardEbooksService
        service = StandardEbooksService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="standard_ebooks",
                    source_id=book.se_identifier,
                    title=book.title,
                    author=book.primary_author,
                    cover_url=book.cover_url,
                    language=book.language,
                    detail_url=f"/api/v1/standard-ebooks/books/{book.id}",
                    formats=["epub", "azw3", "kepub"],
                ))
        finally:
            await service.close()

    elif source == FreeEbookSource.LIBRIVOX:
        from ...services.librivox_service import LibriVoxService
        service = LibriVoxService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="librivox",
                    source_id=str(book.librivox_id),
                    title=book.title,
                    author=book.primary_author,
                    language=book.language,
                    media_type="audiobook",
                    detail_url=f"/api/v1/librivox/audiobooks/{book.id}",
                    formats=["mp3", "ogg"],
                ))
        finally:
            await service.close()

    elif source == FreeEbookSource.FEEDBOOKS:
        from ...services.feedbooks_service import FeedbooksService
        service = FeedbooksService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="feedbooks",
                    source_id=book.feedbooks_id,
                    title=book.title,
                    author=book.primary_author,
                    cover_url=book.cover_url,
                    language=book.language,
                    detail_url=f"/api/v1/feedbooks/books/{book.id}",
                    formats=["epub", "mobi", "pdf"],
                ))
        finally:
            await service.close()

    elif source == FreeEbookSource.MANYBOOKS:
        from ...services.manybooks_service import ManyBooksService
        service = ManyBooksService(db)
        try:
            search_result = await service.search_local(query=query, page=page)
            for book in search_result.books:
                results.append(UnifiedBookResult(
                    source="manybooks",
                    source_id=book.manybooks_id,
                    title=book.title,
                    author=book.primary_author,
                    cover_url=book.cover_url,
                    language=book.language,
                    detail_url=f"/api/v1/manybooks/books/{book.id}",
                    formats=["epub", "mobi", "pdf"],
                ))
        finally:
            await service.close()

    return results


@router.get("/overview", response_model=FreeEbooksOverview)
async def get_overview(
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get an overview of all available free ebook sources and their catalog sizes."""
    from sqlalchemy import func, select
    from ...models.gutenberg import GutenbergBook
    from ...models.open_library import OpenLibraryBook
    from ...models.standard_ebooks import StandardEbook
    from ...models.librivox import LibriVoxAudiobook
    from ...models.feedbooks import FeedbooksBook
    from ...models.manybooks import ManyBooksBook

    counts = {}
    for model, name in [
        (GutenbergBook, "gutenberg"),
        (OpenLibraryBook, "open_library"),
        (StandardEbook, "standard_ebooks"),
        (LibriVoxAudiobook, "librivox"),
        (FeedbooksBook, "feedbooks"),
        (ManyBooksBook, "manybooks"),
    ]:
        try:
            result = await db.execute(select(func.count(model.id)))
            counts[name] = result.scalar() or 0
        except Exception:
            counts[name] = 0

    sources = [
        {
            "name": "Project Gutenberg",
            "key": "gutenberg",
            "description": "70,000+ public domain ebooks via Gutendex API",
            "cached_count": counts.get("gutenberg", 0),
            "media_type": "ebook",
            "api_prefix": "/api/v1/gutenberg",
        },
        {
            "name": "Open Library",
            "key": "open_library",
            "description": "Millions of free ebooks from the Internet Archive",
            "cached_count": counts.get("open_library", 0),
            "media_type": "ebook",
            "api_prefix": "/api/v1/open-library",
        },
        {
            "name": "Standard Ebooks",
            "key": "standard_ebooks",
            "description": "~900 beautifully formatted public domain classics",
            "cached_count": counts.get("standard_ebooks", 0),
            "media_type": "ebook",
            "api_prefix": "/api/v1/standard-ebooks",
        },
        {
            "name": "LibriVox",
            "key": "librivox",
            "description": "18,000+ free public domain audiobooks",
            "cached_count": counts.get("librivox", 0),
            "media_type": "audiobook",
            "api_prefix": "/api/v1/librivox",
        },
        {
            "name": "Feedbooks",
            "key": "feedbooks",
            "description": "10,000+ public domain ebooks via OPDS catalog",
            "cached_count": counts.get("feedbooks", 0),
            "media_type": "ebook",
            "api_prefix": "/api/v1/feedbooks",
        },
        {
            "name": "ManyBooks",
            "key": "manybooks",
            "description": "50,000+ curated free ebooks with community ratings",
            "cached_count": counts.get("manybooks", 0),
            "media_type": "ebook",
            "api_prefix": "/api/v1/manybooks",
        },
    ]

    ebook_count = sum(
        counts.get(k, 0) for k in ["gutenberg", "open_library", "standard_ebooks", "feedbooks", "manybooks"]
    )
    audiobook_count = counts.get("librivox", 0)

    return FreeEbooksOverview(
        sources=sources,
        total_cached_books=ebook_count,
        total_cached_audiobooks=audiobook_count,
    )
