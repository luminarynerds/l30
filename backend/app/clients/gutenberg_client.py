# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Project Gutenberg API client using Gutendex.

Gutendex is a free, open JSON API for Project Gutenberg ebook metadata.
API documentation: https://gutendex.com/

This client provides methods to search and fetch book metadata from
Project Gutenberg's catalog of 70,000+ free public domain ebooks.
"""

import json
import logging
from dataclasses import dataclass
from datetime import datetime
from typing import Any

import httpx

logger = logging.getLogger(__name__)

# Gutendex API base URL
GUTENDEX_BASE_URL = "https://gutendex.com"


class GutenbergClientError(Exception):
    """Base exception for Gutenberg client errors."""

    def __init__(self, message: str, status_code: int | None = None):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class GutenbergRateLimitError(GutenbergClientError):
    """Rate limit exceeded on Gutenberg API."""
    pass


class GutenbergNotFoundError(GutenbergClientError):
    """Resource not found on Gutenberg API."""
    pass


@dataclass
class GutenbergAuthor:
    """Author information from Gutenberg."""
    name: str
    birth_year: int | None = None
    death_year: int | None = None


@dataclass
class GutenbergBookData:
    """Book data from Gutenberg API."""
    id: int
    title: str
    authors: list[GutenbergAuthor]
    subjects: list[str]
    bookshelves: list[str]
    languages: list[str]
    copyright: bool  # True if copyrighted, False if public domain
    media_type: str
    formats: dict[str, str]  # mime_type -> url
    download_count: int

    @property
    def cover_url(self) -> str | None:
        """Get cover image URL if available."""
        # Try different image format keys
        for key in ["image/jpeg", "image/png"]:
            if key in self.formats:
                return self.formats[key]
        return None

    @property
    def epub_url(self) -> str | None:
        """Get EPUB download URL if available."""
        for key in ["application/epub+zip", "application/epub"]:
            if key in self.formats:
                return self.formats[key]
        return None

    @property
    def kindle_url(self) -> str | None:
        """Get Kindle download URL if available."""
        for key in ["application/x-mobipocket-ebook"]:
            if key in self.formats:
                return self.formats[key]
        return None

    @property
    def html_url(self) -> str | None:
        """Get HTML read online URL if available."""
        for key in ["text/html", "text/html; charset=utf-8"]:
            if key in self.formats:
                return self.formats[key]
        return None

    @property
    def text_url(self) -> str | None:
        """Get plain text URL if available."""
        for key in ["text/plain", "text/plain; charset=utf-8", "text/plain; charset=us-ascii"]:
            if key in self.formats:
                return self.formats[key]
        return None

    @property
    def primary_author(self) -> str | None:
        """Get the primary author's name."""
        if self.authors:
            return self.authors[0].name
        return None

    @property
    def primary_language(self) -> str:
        """Get the primary language code."""
        if self.languages:
            return self.languages[0]
        return "en"


@dataclass
class GutenbergSearchResult:
    """Search result containing books and pagination info."""
    count: int  # Total number of results
    next_page: str | None  # URL for next page
    previous_page: str | None  # URL for previous page
    books: list[GutenbergBookData]


class GutenbergClient:
    """Async client for the Gutendex API (Project Gutenberg).

    Example usage:
        async with GutenbergClient() as client:
            results = await client.search("pride and prejudice")
            for book in results.books:
                print(f"{book.title} by {book.primary_author}")
    """

    def __init__(
        self,
        base_url: str = GUTENDEX_BASE_URL,
        timeout: float = 30.0,
    ):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self._client: httpx.AsyncClient | None = None

    async def __aenter__(self):
        """Async context manager entry."""
        await self._get_client()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit."""
        await self.close()

    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create the HTTP client."""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                follow_redirects=True,
                base_url=self.base_url,
                timeout=self.timeout,
                headers={
                    "Accept": "application/json",
                    "User-Agent": "L30-Library/1.0 (Library System Catalog Integration)",
                },
            )
        return self._client

    async def close(self) -> None:
        """Close the HTTP client."""
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    async def _make_request(
        self,
        endpoint: str,
        params: dict | None = None,
    ) -> dict[str, Any]:
        """Make a GET request to the Gutendex API.

        Args:
            endpoint: API endpoint path
            params: Query parameters

        Returns:
            Parsed JSON response

        Raises:
            GutenbergClientError: On API errors
        """
        client = await self._get_client()

        try:
            response = await client.get(endpoint, params=params)

            if response.status_code == 429:
                raise GutenbergRateLimitError(
                    "Rate limit exceeded",
                    status_code=response.status_code,
                )

            if response.status_code == 404:
                raise GutenbergNotFoundError(
                    "Resource not found",
                    status_code=response.status_code,
                )

            if response.status_code >= 400:
                raise GutenbergClientError(
                    f"API error: {response.status_code}",
                    status_code=response.status_code,
                )

            return response.json()

        except json.JSONDecodeError as e:
            logger.error(f"Invalid JSON from Gutenberg API: {e}")
            raise GutenbergClientError(f"Invalid response from Gutenberg API: {e}")

        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling Gutenberg API: {e}")
            raise GutenbergClientError(f"Request timeout: {e}")

        except httpx.RequestError as e:
            logger.error(f"Error calling Gutenberg API: {e}")
            raise GutenbergClientError(f"Request failed: {e}")

    def _parse_book(self, data: dict) -> GutenbergBookData:
        """Parse book data from API response."""
        authors = []
        for author_data in data.get("authors", []):
            authors.append(GutenbergAuthor(
                name=author_data.get("name", "Unknown"),
                birth_year=author_data.get("birth_year"),
                death_year=author_data.get("death_year"),
            ))

        return GutenbergBookData(
            id=data.get("id", 0),
            title=data.get("title", "Unknown Title"),
            authors=authors,
            subjects=data.get("subjects", []),
            bookshelves=data.get("bookshelves", []),
            languages=data.get("languages", ["en"]),
            copyright=data.get("copyright", False),
            media_type=data.get("media_type", "Text"),
            formats=data.get("formats", {}),
            download_count=data.get("download_count", 0),
        )

    async def search(
        self,
        query: str | None = None,
        *,
        author: str | None = None,
        title: str | None = None,
        topic: str | None = None,
        languages: list[str] | None = None,
        copyright: bool | None = None,
        ids: list[int] | None = None,
        mime_type: str | None = None,
        sort: str | None = None,  # "ascending", "descending", or "popular" (default)
        page: int = 1,
    ) -> GutenbergSearchResult:
        """Search the Gutenberg catalog.

        Args:
            query: General search query (searches title and author)
            author: Filter by author name
            title: Filter by title
            topic: Filter by subject or bookshelf
            languages: Filter by language codes (e.g., ["en", "fr"])
            copyright: Filter by copyright status (False = public domain only)
            ids: Filter by specific Gutenberg book IDs
            mime_type: Filter by available format (e.g., "text/html")
            sort: Sort order ("ascending", "descending", "popular")
            page: Page number (1-indexed)

        Returns:
            Search result with books and pagination info
        """
        params = {}

        if query:
            params["search"] = query
        if author:
            params["author"] = author
        if title:
            params["title"] = title
        if topic:
            params["topic"] = topic
        if languages:
            params["languages"] = ",".join(languages)
        if copyright is not None:
            params["copyright"] = "true" if copyright else "false"
        if ids:
            params["ids"] = ",".join(str(i) for i in ids)
        if mime_type:
            params["mime_type"] = mime_type
        if sort:
            params["sort"] = sort
        if page > 1:
            params["page"] = page

        response = await self._make_request("/books", params=params)

        books = [self._parse_book(book) for book in response.get("results", [])]

        return GutenbergSearchResult(
            count=response.get("count", 0),
            next_page=response.get("next"),
            previous_page=response.get("previous"),
            books=books,
        )

    async def get_book(self, gutenberg_id: int) -> GutenbergBookData | None:
        """Get a specific book by its Gutenberg ID.

        Args:
            gutenberg_id: The Project Gutenberg book ID

        Returns:
            Book data or None if not found
        """
        try:
            response = await self._make_request(f"/books/{gutenberg_id}")
            return self._parse_book(response)
        except GutenbergNotFoundError:
            return None

    async def get_popular_books(
        self,
        *,
        languages: list[str] | None = None,
        topic: str | None = None,
        page: int = 1,
    ) -> GutenbergSearchResult:
        """Get popular books sorted by download count.

        Args:
            languages: Filter by language codes
            topic: Filter by subject or bookshelf
            page: Page number

        Returns:
            Search result with popular books
        """
        return await self.search(
            languages=languages,
            topic=topic,
            sort="popular",
            page=page,
            copyright=False,  # Only public domain
        )

    async def get_books_by_author(
        self,
        author_name: str,
        *,
        page: int = 1,
    ) -> GutenbergSearchResult:
        """Get all books by a specific author.

        Args:
            author_name: The author's name (partial match supported)
            page: Page number

        Returns:
            Search result with author's books
        """
        return await self.search(author=author_name, page=page)

    async def get_books_by_subject(
        self,
        subject: str,
        *,
        languages: list[str] | None = None,
        page: int = 1,
    ) -> GutenbergSearchResult:
        """Get books by subject/topic.

        Args:
            subject: Subject or bookshelf to filter by
            languages: Filter by language codes
            page: Page number

        Returns:
            Search result with matching books
        """
        return await self.search(topic=subject, languages=languages, page=page)

    async def get_books_by_ids(
        self,
        ids: list[int],
    ) -> GutenbergSearchResult:
        """Get multiple books by their Gutenberg IDs.

        Args:
            ids: List of Gutenberg book IDs

        Returns:
            Search result with requested books
        """
        return await self.search(ids=ids)

    async def iter_all_books(
        self,
        *,
        languages: list[str] | None = None,
        batch_size: int = 32,
        max_pages: int | None = None,
    ):
        """Iterate through all books in the catalog.

        This is useful for syncing the entire catalog to a local database.
        Yields batches of books.

        Args:
            languages: Filter by language codes
            batch_size: Not used directly (Gutendex uses 32 per page)
            max_pages: Maximum number of pages to fetch (None = all)

        Yields:
            Lists of GutenbergBookData
        """
        page = 1
        while True:
            if max_pages and page > max_pages:
                break

            result = await self.search(
                languages=languages,
                copyright=False,  # Only public domain
                page=page,
            )

            if not result.books:
                break

            yield result.books

            if not result.next_page:
                break

            page += 1
