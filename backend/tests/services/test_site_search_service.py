# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for SiteSearchService — new indie sources and dedup logic."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.site_search_service import SiteSearchService, SiteSearchResult


@pytest.fixture
def mock_db():
    db = AsyncMock()
    return db


@pytest.fixture
def service(mock_db):
    return SiteSearchService(mock_db)


def _make_result(id, entity_type, title, score, url="/test", source="test"):
    return SiteSearchResult(
        id=id, entity_type=entity_type, title=title,
        snippet=None, url=url, score=score, source=source,
    )


# ==================== _search_indie_authors ====================

class TestSearchIndieAuthors:
    @pytest.mark.asyncio
    async def test_returns_verified_authors_matching_pen_name(self, service, mock_db):
        row = MagicMock()
        row.id = 7
        row.pen_name = "Margaux Vane"
        row.bio = "A writer of dark fiction."
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))

        results = await service._search_indie_authors("%margaux%", "margaux", limit=20)

        assert len(results) == 1
        assert results[0].entity_type == "indie_author"
        assert results[0].url == "/indie/author/margaux-vane-7"
        assert results[0].source == "indie_authors"
        assert results[0].score >= 0.85

    @pytest.mark.asyncio
    async def test_returns_empty_when_no_match(self, service, mock_db):
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[])))

        results = await service._search_indie_authors("%zzznomatch%", "zzznomatch", limit=20)

        assert results == []

    @pytest.mark.asyncio
    async def test_slug_strips_special_chars(self, service, mock_db):
        row = MagicMock()
        row.id = 3
        row.pen_name = "J.K. Test-Author"
        row.bio = None
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))

        results = await service._search_indie_authors("%test%", "test", limit=20)

        assert results[0].url == "/indie/author/j-k-test-author-3"

    @pytest.mark.asyncio
    async def test_handles_none_bio(self, service, mock_db):
        row = MagicMock()
        row.id = 5
        row.pen_name = "No Bio Author"
        row.bio = None
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))

        results = await service._search_indie_authors("%no bio%", "no bio", limit=20)

        assert results[0].snippet is None


# ==================== _search_indie_ebooks ====================

class TestSearchIndieEbooks:
    @pytest.mark.asyncio
    async def test_returns_approved_ebooks_matching_title(self, service, mock_db):
        row = MagicMock()
        row.id = 12
        row.title = "The Summer Garden"
        row.description = "A novel about growth."
        row.pen_name = "Amara Osei"
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))

        results = await service._search_indie_ebooks("%summer%", "summer", limit=20)

        assert len(results) == 1
        assert results[0].entity_type == "ebook"
        assert results[0].url == "/indie/book/the-summer-garden-12"
        assert results[0].source == "ebooks"
        assert results[0].score >= 0.72

    @pytest.mark.asyncio
    async def test_score_below_metislib_network_score(self, service, mock_db):
        row = MagicMock()
        row.id = 1
        row.title = "exact match"
        row.description = None
        row.pen_name = "Author"
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))

        results = await service._search_indie_ebooks("%exact match%", "exact match", limit=20)

        # Base score 0.72 + up to 1.0 delta; MetisLib network base is 0.75
        # On exact title match, delta = 1.0, so score = 1.72.
        # What we verify: base score is 0.72, not 0.75 or higher.
        assert results[0].score == pytest.approx(0.72 + 1.0, abs=0.01)

    @pytest.mark.asyncio
    async def test_returns_empty_when_no_match(self, service, mock_db):
        mock_db.execute = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[])))

        results = await service._search_indie_ebooks("%zzznomatch%", "zzznomatch", limit=20)

        assert results == []


# ==================== Dedup logic ====================

class TestEbookDedup:
    @pytest.mark.asyncio
    async def test_deduplicates_ebooks_by_title_keeps_higher_score(self, service, mock_db):
        """Same title from local indie catalog and MetisLib network — keep higher score."""
        low = _make_result("indie_ebook:5", "ebook", "The Garden", 0.82, "/indie/book/the-garden-5", "ebooks")
        high = _make_result("ebook:99", "ebook", "The Garden", 0.95, "/ebooks/99", "ebooks")

        mock_db.execute = AsyncMock(return_value=MagicMock(
            all=MagicMock(return_value=[]),
            scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))),
        ))

        with patch.object(service, "_search_catalog", return_value=[]):
            with patch.object(service, "_search_ebooks", return_value=[low, high]):
                with patch.object(service, "_search_indie_authors", return_value=[]):
                    with patch.object(service, "_search_indie_ebooks", return_value=[]):
                        with patch.object(service, "_search_events", return_value=[]):
                            with patch.object(service, "_search_announcements", return_value=[]):
                                response = await service.search("garden")

        ebook_results = [r for r in response.results if r.entity_type == "ebook"]
        assert len(ebook_results) == 1
        assert ebook_results[0].score == pytest.approx(0.95, abs=0.01)

    @pytest.mark.asyncio
    async def test_different_ebook_titles_both_kept(self, service, mock_db):
        a = _make_result("ebook:1", "ebook", "Alpha Book", 0.9, "/ebooks/1", "ebooks")
        b = _make_result("indie_ebook:2", "ebook", "Beta Book", 0.8, "/indie/book/beta-book-2", "ebooks")

        with patch.object(service, "_search_catalog", return_value=[]):
            with patch.object(service, "_search_ebooks", return_value=[a, b]):
                with patch.object(service, "_search_indie_authors", return_value=[]):
                    with patch.object(service, "_search_indie_ebooks", return_value=[]):
                        with patch.object(service, "_search_events", return_value=[]):
                            with patch.object(service, "_search_announcements", return_value=[]):
                                response = await service.search("book")

        ebook_results = [r for r in response.results if r.entity_type == "ebook"]
        assert len(ebook_results) == 2

    @pytest.mark.asyncio
    async def test_non_ebook_results_not_deduped(self, service, mock_db):
        author1 = _make_result("indie_author:1", "indie_author", "Same Name", 0.9, "/indie/author/same-name-1", "indie_authors")
        author2 = _make_result("indie_author:2", "indie_author", "Same Name", 0.8, "/indie/author/same-name-2", "indie_authors")

        with patch.object(service, "_search_catalog", return_value=[]):
            with patch.object(service, "_search_ebooks", return_value=[]):
                with patch.object(service, "_search_indie_authors", return_value=[author1, author2]):
                    with patch.object(service, "_search_indie_ebooks", return_value=[]):
                        with patch.object(service, "_search_events", return_value=[]):
                            with patch.object(service, "_search_announcements", return_value=[]):
                                response = await service.search("same name")

        author_results = [r for r in response.results if r.entity_type == "indie_author"]
        assert len(author_results) == 2
