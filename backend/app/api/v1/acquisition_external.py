"""
Acquisition - External Catalog Search API Endpoints

Provides endpoints for:
- Searching Open Library
- Searching Google Books
"""
import logging

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from ...models.acquisition import SelectionSource
from ...models.user import User, UserRole
from ...schemas.acquisition import ExternalSearchResponse, ExternalSearchResult
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/acquisition", tags=["acquisition-external"])


def require_staff(user: User):
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")


@router.get("/external-search", response_model=ExternalSearchResponse)
async def search_external_catalogs(
    q: str = Query(..., min_length=2),
    source: SelectionSource = Query(SelectionSource.OPEN_LIBRARY),
    current_user: User = Depends(get_current_user),
):
    """Search external catalogs (Open Library, Google Books)"""
    require_staff(current_user)

    results = []

    if source == SelectionSource.OPEN_LIBRARY:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    "https://openlibrary.org/search.json",
                    params={"q": q, "limit": 20},
                    timeout=10.0,
                )
                if response.status_code == 200:
                    data = response.json()
                    for doc in data.get("docs", [])[:20]:
                        results.append(
                            ExternalSearchResult(
                                source=SelectionSource.OPEN_LIBRARY,
                                source_id=doc.get("key", ""),
                                title=doc.get("title", "Unknown"),
                                author=", ".join(doc.get("author_name", [])[:3]),
                                isbn=(
                                    doc.get("isbn", [None])[0]
                                    if doc.get("isbn")
                                    else None
                                ),
                                cover_url=(
                                    f"https://covers.openlibrary.org/b/id/{doc.get('cover_i')}-M.jpg"
                                    if doc.get("cover_i")
                                    else None
                                ),
                                publisher=(
                                    doc.get("publisher", [None])[0]
                                    if doc.get("publisher")
                                    else None
                                ),
                                publication_year=doc.get("first_publish_year"),
                            )
                        )
            except httpx.TimeoutException:
                logger.warning(f"Open Library API timeout for query: {q}")
            except httpx.RequestError as e:
                logger.warning(f"Open Library API request error: {e}")
            except Exception as e:
                logger.error(f"Unexpected error searching Open Library: {e}")

    elif source == SelectionSource.GOOGLE_BOOKS:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    "https://www.googleapis.com/books/v1/volumes",
                    params={"q": q, "maxResults": 20},
                    timeout=10.0,
                )
                if response.status_code == 200:
                    data = response.json()
                    for item in data.get("items", [])[:20]:
                        vol = item.get("volumeInfo", {})
                        isbn = None
                        for ident in vol.get("industryIdentifiers", []):
                            if ident.get("type") == "ISBN_13":
                                isbn = ident.get("identifier")
                                break

                        results.append(
                            ExternalSearchResult(
                                source=SelectionSource.GOOGLE_BOOKS,
                                source_id=item.get("id", ""),
                                title=vol.get("title", "Unknown"),
                                author=", ".join(vol.get("authors", [])[:3]),
                                isbn=isbn,
                                cover_url=vol.get("imageLinks", {}).get("thumbnail"),
                                publisher=vol.get("publisher"),
                                publication_year=(
                                    int(vol.get("publishedDate", "0")[:4])
                                    if vol.get("publishedDate")
                                    else None
                                ),
                                description=(
                                    vol.get("description", "")[:500]
                                    if vol.get("description")
                                    else None
                                ),
                            )
                        )
            except httpx.TimeoutException:
                logger.warning(f"Google Books API timeout for query: {q}")
            except httpx.RequestError as e:
                logger.warning(f"Google Books API request error: {e}")
            except Exception as e:
                logger.error(f"Unexpected error searching Google Books: {e}")

    return ExternalSearchResponse(
        query=q,
        total_results=len(results),
        results=results,
    )
