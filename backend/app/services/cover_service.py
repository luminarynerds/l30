"""Service for fetching book cover images from Open Library and Google Books APIs"""

import logging
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

# Open Library API
OPEN_LIBRARY_COVERS_BASE = "https://covers.openlibrary.org/b/isbn"
OPEN_LIBRARY_API = "https://openlibrary.org/api/books"

# Google Books API
GOOGLE_BOOKS_API = "https://www.googleapis.com/books/v1/volumes"


def get_open_library_cover_url(isbn: str, size: str = "M") -> str:
    """
    Generate Open Library cover URL directly from ISBN.
    Sizes: S (small ~40px), M (medium ~180px), L (large ~480px)
    """
    return f"{OPEN_LIBRARY_COVERS_BASE}/{isbn}-{size}.jpg"


async def check_open_library_cover_exists(isbn: str) -> Optional[str]:
    """
    Check if Open Library has a cover for this ISBN.
    Returns the cover URL if it exists, None otherwise.
    """
    if not isbn:
        return None

    # Clean ISBN (remove hyphens)
    clean_isbn = isbn.replace("-", "").strip()
    if not clean_isbn:
        return None

    cover_url = get_open_library_cover_url(clean_isbn, "M")

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            # HEAD request to check if image exists
            response = await client.head(cover_url, follow_redirects=True)
            # Open Library returns a 1x1 pixel image for missing covers
            # Check Content-Length - real covers are > 1000 bytes
            content_length = response.headers.get("content-length", "0")
            if response.status_code == 200 and int(content_length) > 1000:
                return cover_url
    except httpx.TimeoutException:
        logger.debug(f"Timeout checking Open Library cover for ISBN {isbn}")
    except httpx.RequestError as e:
        logger.debug(f"Error checking Open Library cover for ISBN {isbn}: {e}")
    except ValueError:
        pass

    return None


async def fetch_google_books_cover(
    isbn: Optional[str] = None,
    title: Optional[str] = None,
    author: Optional[str] = None,
) -> Optional[str]:
    """
    Fetch a book cover URL from Google Books API.
    Tries ISBN first, then falls back to title/author search.
    Returns None if not found or on error.
    """
    if not isbn and not title:
        return None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            # Build search query
            if isbn:
                clean_isbn = isbn.replace("-", "").strip()
                query = f"isbn:{clean_isbn}"
            else:
                query = title
                if author:
                    query = f"{title} {author}"

            params = {
                "q": query,
                "maxResults": 1,
                "printType": "books",
            }

            response = await client.get(GOOGLE_BOOKS_API, params=params)
            response.raise_for_status()
            data = response.json()

            items = data.get("items", [])
            if items:
                volume_info = items[0].get("volumeInfo", {})
                image_links = volume_info.get("imageLinks", {})

                # Get thumbnail and enhance quality
                cover_url = image_links.get("thumbnail") or image_links.get(
                    "smallThumbnail"
                )
                if cover_url:
                    # Convert to HTTPS and get larger image
                    cover_url = cover_url.replace("http://", "https://")
                    cover_url = cover_url.replace("&zoom=1", "&zoom=2")
                    # Remove edge curl effect
                    cover_url = cover_url.replace("&edge=curl", "")
                    return cover_url

    except httpx.TimeoutException:
        logger.debug(f"Timeout fetching Google Books cover for {isbn or title}")
    except httpx.RequestError as e:
        logger.debug(f"Error fetching Google Books cover: {e}")
    except (KeyError, ValueError, IndexError) as e:
        logger.debug(f"Could not parse Google Books data: {e}")

    return None


async def get_cover_url(
    isbn: Optional[str] = None,
    title: Optional[str] = None,
    author: Optional[str] = None,
) -> Optional[str]:
    """
    Try to fetch a cover URL from multiple sources.

    Priority:
    1. Open Library (by ISBN) - fastest, direct URL
    2. Google Books (by ISBN) - good quality images
    3. Google Books (by title/author) - fallback when no ISBN

    Args:
        isbn: Book ISBN (10 or 13 digit)
        title: Book title for fallback search
        author: Book author for better search accuracy

    Returns:
        Cover image URL or None if not found
    """
    # Try Open Library first (fastest - direct URL check)
    if isbn:
        cover = await check_open_library_cover_exists(isbn)
        if cover:
            logger.debug(f"Found Open Library cover for ISBN {isbn}")
            return cover

    # Try Google Books with ISBN
    if isbn:
        cover = await fetch_google_books_cover(isbn=isbn)
        if cover:
            logger.debug(f"Found Google Books cover for ISBN {isbn}")
            return cover

    # Fallback to Google Books title search
    if title:
        cover = await fetch_google_books_cover(title=title, author=author)
        if cover:
            logger.debug(f"Found Google Books cover for title: {title}")
            return cover

    return None


async def batch_fetch_covers(
    items: list[dict],
) -> dict[int, Optional[str]]:
    """
    Fetch covers for multiple items efficiently.

    Args:
        items: List of dicts with 'id', 'isbn', 'title', 'author' keys

    Returns:
        Dict mapping item ID to cover URL (or None if not found)
    """
    results = {}

    for item in items:
        item_id = item.get("id")
        if item_id is None:
            continue

        cover_url = await get_cover_url(
            isbn=item.get("isbn"),
            title=item.get("title"),
            author=item.get("author"),
        )
        results[item_id] = cover_url

    return results
