"""Site-wide search service - aggregates results across multiple catalogs."""

import logging
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.announcements import Announcement, AnnouncementStatus
from ..models.catalog import CatalogItem, CatalogingStatus
from ..models.event import Event
from ..models.indie_author import IndieAuthor, AuthorVerificationStatus, IndieEbook, EbookSubmissionStatus

logger = logging.getLogger(__name__)


@dataclass
class SiteSearchResult:
    """Normalized result item for site search."""

    id: str
    entity_type: str
    title: str
    snippet: str | None
    url: str
    score: float
    source: str

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "entity_type": self.entity_type,
            "title": self.title,
            "snippet": self.snippet,
            "url": self.url,
            "score": round(self.score, 3),
            "source": self.source,
        }


@dataclass
class SiteSearchResponse:
    """Response payload for site search."""

    query: str
    total_results: int
    results: list[SiteSearchResult]
    page: int
    per_page: int
    has_more: bool

    def to_dict(self) -> dict:
        return {
            "query": self.query,
            "total_results": self.total_results,
            "results": [result.to_dict() for result in self.results],
            "page": self.page,
            "per_page": self.per_page,
            "has_more": self.has_more,
        }


class SiteSearchService:
    """Aggregate search across L30 catalog, MetisLib ebooks, events, and announcements."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def search(
        self,
        query: str,
        *,
        page: int = 1,
        per_page: int = 20,
    ) -> SiteSearchResponse:
        query = query.strip()
        if not query:
            return SiteSearchResponse(
                query=query,
                total_results=0,
                results=[],
                page=page,
                per_page=per_page,
                has_more=False,
            )

        search_term = f"%{query}%"

        catalog_results = await self._search_catalog(search_term, query, limit=per_page * 2)
        ebook_results = await self._search_ebooks(query, limit=per_page)
        indie_author_results = await self._search_indie_authors(search_term, query, limit=per_page)
        indie_ebook_results = await self._search_indie_ebooks(search_term, query, limit=per_page)
        events_results = await self._search_events(search_term, query, limit=per_page)
        announcement_results = await self._search_announcements(search_term, query, limit=per_page)

        merged = [
            *catalog_results,
            *ebook_results,
            *indie_author_results,
            *indie_ebook_results,
            *events_results,
            *announcement_results,
        ]

        # Dedup ebooks by title — same title can appear from both L30 local and MetisLib network
        seen_ebook_titles: dict[str, SiteSearchResult] = {}
        deduped: list[SiteSearchResult] = []
        for item in merged:
            if item.entity_type == "ebook":
                key = (item.title or "").lower()
                if key in seen_ebook_titles:
                    if item.score > seen_ebook_titles[key].score:
                        seen_ebook_titles[key] = item
                else:
                    seen_ebook_titles[key] = item
            else:
                deduped.append(item)
        deduped.extend(seen_ebook_titles.values())
        deduped.sort(key=lambda item: item.score, reverse=True)

        total = len(deduped)
        offset = (page - 1) * per_page
        paginated = deduped[offset: offset + per_page]

        return SiteSearchResponse(
            query=query,
            total_results=total,
            results=paginated,
            page=page,
            per_page=per_page,
            has_more=total > (offset + per_page),
        )

    async def _search_catalog(self, search_term: str, query: str, *, limit: int) -> list[SiteSearchResult]:
        stmt = (
            select(
                CatalogItem.id,
                CatalogItem.title,
                CatalogItem.author,
                CatalogItem.description
            )
            .where(
                and_(
                    CatalogItem.cataloging_status == CatalogingStatus.CATALOGED,
                    or_(
                        CatalogItem.title.ilike(search_term),
                        CatalogItem.author.ilike(search_term),
                        CatalogItem.description.ilike(search_term),
                    ),
                )
            )
            .order_by(CatalogItem.title.asc())
            .limit(limit)
        )
        rows = (await self.db.execute(stmt)).all()

        results: list[SiteSearchResult] = []
        for row in rows:
            snippet = row.description or row.author
            results.append(
                SiteSearchResult(
                    id=f"catalog:{row.id}",
                    entity_type="catalog",
                    title=row.title,
                    snippet=_truncate(snippet),
                    url=f"/catalog/{row.id}",
                    score=0.8 + _score_text(query, row.title, row.description),
                    source="catalog",
                )
            )

        return results

    async def _search_ebooks(self, query: str, *, limit: int) -> list[SiteSearchResult]:
        settings = get_settings()
        if not settings.metislib_enabled:
            return []
        try:
            from .metislib_client import get_metislib_client
            client = get_metislib_client()
            data = await client.search_catalog(query=query, per_page=limit)
            items = data.get("items", [])
        except Exception:
            logger.debug("MetisLib search unavailable, skipping ebooks", exc_info=True)
            return []

        results: list[SiteSearchResult] = []
        for item in items:
            title = item.get("title", "")
            author = item.get("author_name", "")
            desc = item.get("description", "")
            snippet = desc or author
            results.append(
                SiteSearchResult(
                    id=f"ebook:{item.get('id')}",
                    entity_type="ebook",
                    title=title,
                    snippet=_truncate(snippet),
                    url=f"/ebooks/{item.get('id')}",
                    score=0.75 + _score_text(query, title, desc),
                    source="ebooks",
                )
            )
        return results

    async def _search_indie_authors(self, search_term: str, query: str, *, limit: int) -> list[SiteSearchResult]:
        stmt = (
            select(IndieAuthor.id, IndieAuthor.pen_name, IndieAuthor.bio)
            .where(
                and_(
                    IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
                    or_(
                        IndieAuthor.pen_name.ilike(search_term),
                        IndieAuthor.bio.ilike(search_term),
                    )
                )
            )
            .order_by(IndieAuthor.pen_name.asc())
            .limit(limit)
        )
        rows = (await self.db.execute(stmt)).all()
        results: list[SiteSearchResult] = []
        for row in rows:
            slug = re.sub(r'[^a-z0-9]+', '-', (row.pen_name or '').lower()).strip('-')[:50]
            results.append(
                SiteSearchResult(
                    id=f"indie_author:{row.id}",
                    entity_type="indie_author",
                    title=row.pen_name,
                    snippet=_truncate(row.bio),
                    url=f"/indie/author/{slug}-{row.id}",
                    score=0.85 + _score_text(query, row.pen_name, row.bio),
                    source="indie_authors",
                )
            )
        return results

    async def _search_indie_ebooks(self, search_term: str, query: str, *, limit: int) -> list[SiteSearchResult]:
        stmt = (
            select(IndieEbook.id, IndieEbook.title, IndieEbook.description, IndieAuthor.pen_name)
            .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
            .where(
                and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    or_(
                        IndieEbook.title.ilike(search_term),
                        IndieEbook.description.ilike(search_term),
                        IndieAuthor.pen_name.ilike(search_term),
                    )
                )
            )
            .order_by(IndieEbook.title.asc())
            .limit(limit)
        )
        rows = (await self.db.execute(stmt)).all()
        results: list[SiteSearchResult] = []
        for row in rows:
            slug = re.sub(r'[^a-z0-9]+', '-', (row.title or '').lower()).strip('-')[:50]
            results.append(
                SiteSearchResult(
                    id=f"indie_ebook:{row.id}",
                    entity_type="ebook",
                    title=row.title,
                    snippet=_truncate(row.description),
                    url=f"/indie/book/{slug}-{row.id}",
                    score=0.72 + _score_text(query, row.title, row.description),
                    source="ebooks",
                )
            )
        return results

    async def _search_events(self, search_term: str, query: str, *, limit: int) -> list[SiteSearchResult]:
        now = datetime.now(timezone.utc)
        stmt = (
            select(
                Event.id,
                Event.title,
                Event.description,
                Event.location,
                Event.start_time
            )
            .where(
                and_(
                    Event.is_published.is_(True),
                    or_(
                        Event.title.ilike(search_term),
                        Event.description.ilike(search_term),
                        Event.location.ilike(search_term),
                    ),
                    or_(
                        Event.end_time >= now,
                        and_(Event.end_time.is_(None), Event.start_time >= now),
                    ),
                )
            )
            .order_by(Event.start_time.asc())
            .limit(limit)
        )
        rows = (await self.db.execute(stmt)).all()

        results: list[SiteSearchResult] = []
        for row in rows:
            snippet = row.description or row.location
            results.append(
                SiteSearchResult(
                    id=f"event:{row.id}",
                    entity_type="event",
                    title=row.title,
                    snippet=_truncate(snippet),
                    url="/events",
                    score=0.6 + _score_text(query, row.title, row.description),
                    source="events",
                )
            )
        return results

    async def _search_announcements(self, search_term: str, query: str, *, limit: int) -> list[SiteSearchResult]:
        now = datetime.now(timezone.utc)
        stmt = (
            select(
                Announcement.id,
                Announcement.title,
                Announcement.content
            )
            .where(
                and_(
                    Announcement.active.is_(True),
                    Announcement.status == AnnouncementStatus.PUBLISHED,
                    or_(
                        Announcement.starts_at.is_(None),
                        Announcement.starts_at <= now,
                    ),
                    or_(
                        Announcement.ends_at.is_(None),
                        Announcement.ends_at >= now,
                    ),
                    or_(
                        Announcement.title.ilike(search_term),
                        Announcement.content.ilike(search_term),
                    ),
                )
            )
            .order_by(Announcement.updated_at.desc())
            .limit(limit)
        )
        rows = (await self.db.execute(stmt)).all()

        results: list[SiteSearchResult] = []
        for row in rows:
            results.append(
                SiteSearchResult(
                    id=f"announcement:{row.id}",
                    entity_type="announcement",
                    title=row.title,
                    snippet=_truncate(row.content),
                    url="/announcements",
                    score=0.5 + _score_text(query, row.title, row.content),
                    source="announcements",
                )
            )
        return results


def _truncate(value: Optional[str], max_len: int = 180) -> str | None:
    if not value:
        return None
    compact = " ".join(value.split())
    if len(compact) <= max_len:
        return compact
    return f"{compact[: max_len - 1].rstrip()}…"


def get_site_search_service(db: AsyncSession) -> SiteSearchService:
    """Factory for site search service."""
    return SiteSearchService(db)


def _score_text(query: str, title: Optional[str], body: Optional[str]) -> float:
    query_lower = query.lower()
    title_lower = (title or "").lower()
    body_lower = (body or "").lower()

    if query_lower == title_lower:
        return 1.0
    if title_lower.startswith(query_lower):
        return 0.85
    if query_lower in title_lower:
        return 0.7
    if query_lower in body_lower:
        return 0.45
    return 0.2
