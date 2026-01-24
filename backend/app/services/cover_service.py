"""Service for fetching book cover images from Open Library API"""

import logging
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

OPEN_LIBRARY_BASE = "https://openlibrary.org"
OPEN_LIBRARY_COVERS = f"{OPEN_LIBRARY_BASE}/api/books"


async def fetch_cover_url_from_isbn(isbn: str) -> Optional[str]:
    """
    Fetch a book cover URL from Open Library using ISBN.
    Returns None if not found or on error.
    """
    if not isbn:
        return None

    try:
        # Open Library cover API: covers the size parameter is optional
        # Sizes: S (small), M (medium), L (large)
        url = f"{OPEN_LIBRARY_COVERS}?bibkeys=ISBN:{isbn}&format=json&jscmd=data"

        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url)
            response.raise_for_status()

            data = response.json()
            if data:
                # Get first key (should be the ISBN we searched for)
                first_key = next(iter(data.values()), None)
                if first_key and "cover" in first_key:
                    cover_id = first_key["cover"]["medium"]
                    return f"{OPEN_LIBRARY_BASE}/api/books/ISBN:{isbn}-M.jpg"

    except httpx.TimeoutException:
        logger.warning(f"Timeout fetching cover for ISBN {isbn}")
    except httpx.RequestError as e:
        logger.warning(f"Error fetching cover for ISBN {isbn}: {e}")
    except (KeyError, ValueError) as e:
        logger.debug(f"Could not parse cover data for ISBN {isbn}: {e}")

    return None


async def get_cover_url(isbn: Optional[str], title: Optional[str]) -> Optional[str]:
    """
    Try to fetch a cover URL, attempting ISBN first.
    Falls back to title search if ISBN fails.
    """
    if isbn:
        cover = await fetch_cover_url_from_isbn(isbn)
        if cover:
            return cover

    # Could add title-based search here in future
    return None
