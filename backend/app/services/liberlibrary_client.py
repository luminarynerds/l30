"""LiberLibrary platform API client with Redis caching."""
import json
import hashlib
import asyncio
import logging
from typing import Optional

import httpx

try:
    import redis.asyncio as aioredis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False

from ..core.config import get_settings
from .liberlibrary_errors import (
    LiberLibraryError, LiberLibraryUnavailable, LiberLibraryTimeout,
    LiberLibraryNotFound, LiberLibraryAuthError, LiberLibraryValidationError
)

logger = logging.getLogger(__name__)

from ..core.cache_strategies import CacheTTL

# Cache TTLs - using centralized tiers from cache_strategies
CACHE_TTL_SHORT = CacheTTL.MEDIUM    # 5 min - catalog, trending, discovery
CACHE_TTL_MEDIUM = CacheTTL.STANDARD # 10 min - ebook detail, author, genres
CACHE_TTL_LONG = CacheTTL.HALF_HOUR  # 30 min - sitemap

MAX_RETRIES = 1
RETRY_DELAY = 1.0
RETRYABLE_STATUS_CODES = {502, 503, 504}


class LiberLibraryClient:
    """Async client for LiberLibrary platform API."""

    def __init__(self):
        settings = get_settings()
        self._base_url = settings.liberlibrary_base_url.rstrip("/")
        self._api_key = settings.liberlibrary_api_key
        self._library_id = settings.liberlibrary_library_id
        self._timeout = float(settings.liberlibrary_timeout_seconds)
        self._http_client: Optional[httpx.AsyncClient] = None
        self._redis_client: Optional[aioredis.Redis] = None

    async def _get_http_client(self) -> httpx.AsyncClient:
        if self._http_client is None or self._http_client.is_closed:
            self._http_client = httpx.AsyncClient(
                base_url=self._base_url,
                timeout=httpx.Timeout(self._timeout),
                headers={
                    "Authorization": f"Bearer {self._api_key}",
                    "X-Library-Id": self._library_id,
                    "Accept": "application/json",
                },
            )
        return self._http_client

    async def _get_redis(self) -> Optional[aioredis.Redis]:
        if not REDIS_AVAILABLE:
            return None
        if self._redis_client is None:
            try:
                settings = get_settings()
                self._redis_client = await aioredis.from_url(
                    settings.redis_url, decode_responses=True
                )
            except Exception as e:
                logger.warning(f"Redis connection failed: {e}")
                return None
        return self._redis_client

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict | None = None,
        json_body: dict | None = None,
        patron_hash: str | None = None,
        patron_email: str | None = None,
        timeout: float | None = None,
        extra_headers: dict | None = None,
    ) -> dict:
        client = await self._get_http_client()
        headers = {}
        if patron_hash:
            headers["X-Patron-Ref"] = patron_hash
        if patron_email:
            headers["X-Patron-Email"] = patron_email
        if extra_headers:
            headers.update(extra_headers)

        for attempt in range(MAX_RETRIES + 1):
            try:
                response = await client.request(
                    method, path,
                    params=params,
                    json=json_body,
                    headers=headers,
                    timeout=timeout or self._timeout,
                )
                if response.status_code in RETRYABLE_STATUS_CODES and attempt < MAX_RETRIES:
                    await asyncio.sleep(RETRY_DELAY)
                    continue

                if response.status_code == 401 or response.status_code == 403:
                    raise LiberLibraryAuthError("API key rejected", response.status_code)
                if response.status_code == 404:
                    raise LiberLibraryNotFound("Resource not found", 404)
                if response.status_code == 400:
                    detail = response.json().get("detail", "Validation error")
                    raise LiberLibraryValidationError(str(detail), 400)
                if response.status_code >= 500:
                    raise LiberLibraryError(f"Server error: {response.status_code}", response.status_code)

                return response.json()

            except httpx.ConnectError:
                if attempt < MAX_RETRIES:
                    await asyncio.sleep(RETRY_DELAY)
                    continue
                raise LiberLibraryUnavailable("LiberLibrary is unreachable")
            except httpx.TimeoutException:
                if attempt < MAX_RETRIES:
                    await asyncio.sleep(RETRY_DELAY)
                    continue
                raise LiberLibraryTimeout("Request timed out")
            except (LiberLibraryError,):
                raise
            except Exception as e:
                raise LiberLibraryError(f"Unexpected error: {e}")

    async def _cached_get(
        self, cache_key: str, path: str, *, params: dict | None = None, ttl: int = CACHE_TTL_SHORT
    ) -> dict:
        redis = await self._get_redis()
        cached = None
        if redis:
            try:
                cached = await redis.get(cache_key)
                if cached:
                    return json.loads(cached)
            except Exception:
                logger.debug("LiberLibrary Redis cache read failed", exc_info=True)

        try:
            data = await self._request("GET", path, params=params)
        except LiberLibraryUnavailable:
            if cached:
                return json.loads(cached)
            raise

        if redis:
            try:
                await redis.setex(cache_key, int(ttl), json.dumps(data, default=str))
            except Exception:
                logger.debug("LiberLibrary Redis cache write failed", exc_info=True)

        return data

    async def _invalidate(self, *patterns: str):
        redis = await self._get_redis()
        if not redis:
            return
        for pattern in patterns:
            try:
                keys = []
                async for key in redis.scan_iter(match=pattern):
                    keys.append(key)
                if keys:
                    await redis.delete(*keys)
            except Exception:
                logger.debug("LiberLibrary Redis cache invalidation failed", exc_info=True)

    def _hash_params(self, **kwargs) -> str:
        raw = json.dumps(kwargs, sort_keys=True, default=str)
        return hashlib.md5(raw.encode()).hexdigest()[:12]

    # ---- Catalog & Discovery ----

    async def search_catalog(self, query: str | None = None, filters: dict | None = None, page: int = 1, per_page: int = 20, q: str | None = None) -> dict:
        query = query or q
        params = {"page": page, "limit": per_page}
        if query:
            params["q"] = query
        if filters:
            params.update(filters)
        key = f"liberlibrary:catalog:{self._hash_params(**params)}"
        return await self._cached_get(key, "/catalog", params=params)

    async def get_ebook(self, ebook_id: int) -> dict:
        key = f"liberlibrary:ebook:{ebook_id}"
        return await self._cached_get(key, f"/catalog/{ebook_id}", ttl=CACHE_TTL_MEDIUM)

    async def get_featured(self) -> dict:
        return await self._cached_get("liberlibrary:featured", "/catalog", params={"featured": True, "limit": 10})

    async def get_popular_ebooks(self, limit: int = 20) -> dict:
        key = f"liberlibrary:popular:{limit}"
        return await self._cached_get(key, "/analytics/popular", params={"limit": limit})

    async def list_genres(self) -> list[dict]:
        data = await self._cached_get("liberlibrary:genres", "/catalog", params={"genres_only": True}, ttl=CACHE_TTL_MEDIUM)
        return data if isinstance(data, list) else data.get("items", [])

    async def get_collections(self, include_library: bool = True) -> dict:
        params = {}
        if include_library:
            params["include_library"] = True
        return await self._cached_get("liberlibrary:collections", "/collections", params=params)

    # ---- Lending ----

    async def checkout(self, ebook_id: int, patron_hash: str) -> dict:
        result = await self._request(
            "POST", "/access/checkout",
            json_body={"ebook_id": ebook_id},
            patron_hash=patron_hash,
        )
        await self._invalidate(f"liberlibrary:ebook:{ebook_id}", "liberlibrary:trending:*")
        return result

    async def return_ebook(self, access_id: int, patron_hash: str, rating: int | None = None) -> dict:
        body = {"access_id": access_id}
        if rating is not None:
            body["rating"] = rating
        result = await self._request(
            "POST", f"/access/return/{access_id}",
            json_body=body,
            patron_hash=patron_hash,
        )
        await self._invalidate("liberlibrary:ebook:*", "liberlibrary:trending:*")
        return result

    async def get_download_url(self, access_id: int, patron_hash: str, patron_email: str | None = None) -> dict:
        return await self._request(
            "GET", f"/access/download/{access_id}",
            patron_hash=patron_hash,
            patron_email=patron_email,
        )

    async def get_patron_checkouts(self, patron_hash: str) -> list[dict]:
        try:
            data = await self._request("GET", "/access", patron_hash=patron_hash, params={"active": True})
            return data if isinstance(data, list) else data.get("items", [])
        except LiberLibraryNotFound:
            return []

    # ---- Holds ----

    async def place_hold(self, ebook_id: int, patron_hash: str) -> dict:
        return await self._request(
            "POST", "/holds",
            json_body={"ebook_id": ebook_id},
            patron_hash=patron_hash,
        )

    async def cancel_hold(self, hold_id: int, patron_hash: str) -> dict:
        return await self._request("DELETE", f"/holds/{hold_id}", patron_hash=patron_hash)

    # ---- Orders (Staff Procurement) ----

    async def create_order(self, ebook_id: int, copies: int, po_number: str | None = None) -> dict:
        body = {"ebook_id": ebook_id, "copies": copies}
        if po_number:
            body["po_number"] = po_number
        return await self._request("POST", "/orders/create", json_body=body)

    async def confirm_order(self, order_number: str) -> dict:
        return await self._request(
            "POST", "/orders/confirm",
            json_body={"order_number": order_number, "stripe_payment_id": "pending_stripe_integration"},
        )

    async def get_order_history(self, page: int = 1, page_size: int = 20) -> dict:
        return await self._request(
            "GET", "/orders/history",
            params={"page": page, "page_size": page_size},
        )

    # ---- Analytics ----

    async def get_library_usage(self, days: int = 30) -> dict:
        key = f"liberlibrary:usage:{days}"
        return await self._cached_get(key, "/analytics/usage", params={"days": days})

    # ---- Indie Lending (L30 → LiberLibrary) ----

    async def borrow_indie(self, liberlibrary_ebook_id: int, patron_hash: str) -> dict:
        """Notify LiberLibrary about an indie ebook borrow."""
        result = await self._request(
            "POST", f"/access/indie/{liberlibrary_ebook_id}/borrow",
            patron_hash=patron_hash,
        )
        await self._invalidate(f"liberlibrary:ebook:{liberlibrary_ebook_id}", "liberlibrary:trending:*")
        return result

    async def return_indie(self, liberlibrary_borrow_id: int, patron_hash: str) -> dict:
        """Notify LiberLibrary about an indie ebook return."""
        result = await self._request(
            "POST", f"/access/indie/{liberlibrary_borrow_id}/return",
            patron_hash=patron_hash,
        )
        await self._invalidate("liberlibrary:ebook:*", "liberlibrary:trending:*")
        return result

    # ---- Indie Publish (L30 → LiberLibrary) ----

    async def register_or_get_author(self, pen_name: str, email: str, bio: str | None = None) -> dict:
        """Register an indie author in LiberLibrary or get existing. Returns author data with token."""
        try:
            # Try to register
            data = await self._request("POST", "/author/register", json_body={
                "email": email,
                "password": email,  # LiberLibrary will hash it; author won't use this login
                "display_name": pen_name,
                "pen_name": pen_name,
                "bio": bio or "",
            })
            return data
        except Exception:
            # Author may already exist — try to login
            try:
                data = await self._request("POST", "/author/login", json_body={
                    "email": email,
                    "password": email,
                })
                return data
            except Exception as e:
                logger.error("Failed to register/login author in LiberLibrary: %s", e)
                raise

    async def publish_ebook(
        self,
        author_token: str,
        title: str,
        description: str,
        genre: str | None = None,
        language: str = "en",
        isbn: str | None = None,
        publication_year: int | None = None,
        cover_url: str | None = None,
        content_warnings: list[str] | None = None,
        purchase_url: str | None = None,
    ) -> dict:
        """Submit ebook metadata to LiberLibrary. Returns ebook data with id."""
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                f"{self._base_url}/content/submit",
                json={
                    "title": title,
                    "description": description or "",
                    "genre": genre,
                    "language": language,
                    "isbn": isbn,
                    "publication_year": publication_year,
                    "cover_url": cover_url,
                    "content_warnings": content_warnings or [],
                    "purchase_url": purchase_url,
                },
                headers={"Authorization": f"Bearer {author_token}"},
            )
            response.raise_for_status()
            return response.json()

    async def upload_ebook_file(
        self,
        author_token: str,
        liberlibrary_ebook_id: int,
        file_content: bytes,
        filename: str,
    ) -> dict:
        """Upload ebook file to LiberLibrary."""
        async with httpx.AsyncClient(timeout=max(self._timeout, 30)) as client:
            response = await client.post(
                f"{self._base_url}/content/{liberlibrary_ebook_id}/upload",
                files={"file": (filename, file_content, "application/octet-stream")},
                headers={"Authorization": f"Bearer {author_token}"},
            )
            response.raise_for_status()
            return response.json()

    async def submit_for_review(self, author_token: str, liberlibrary_ebook_id: int) -> dict:
        """Submit ebook for review in LiberLibrary."""
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                f"{self._base_url}/content/{liberlibrary_ebook_id}/submit-for-review",
                headers={"Authorization": f"Bearer {author_token}"},
            )
            response.raise_for_status()
            return response.json()

    # ---- AMA ----

    async def ama_list_sessions(self, status=None, page=1, limit=20) -> dict:
        params = {"page": page, "limit": limit}
        if status:
            params["status"] = status
        return await self._request("GET", "/ama/sessions", params=params)

    async def ama_get_session(self, session_id: int) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}")

    async def ama_get_session_detail(self, session_id: int, patron_hash=None) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}", patron_hash=patron_hash)

    async def ama_create_session(self, data: dict, staff_name=None) -> dict:
        return await self._request(
            "POST", "/ama/sessions", json_body=data,
            extra_headers={"X-Staff-Name": staff_name} if staff_name else None,
        )

    async def ama_update_session(self, session_id: int, data: dict) -> dict:
        return await self._request("PUT", f"/ama/sessions/{session_id}", json_body=data)

    async def ama_transition_status(self, session_id: int, status: str) -> dict:
        return await self._request("PUT", f"/ama/sessions/{session_id}/status", json_body={"status": status})

    async def ama_delete_session(self, session_id: int) -> None:
        await self._request("DELETE", f"/ama/sessions/{session_id}")

    async def ama_submit_question(self, session_id: int, patron_hash: str, question_text: str, display_name=None) -> dict:
        body = {"question_text": question_text}
        if display_name:
            body["display_name"] = display_name
        return await self._request("POST", f"/ama/sessions/{session_id}/questions", json_body=body, patron_hash=patron_hash)

    async def ama_toggle_upvote(self, question_id: int, patron_hash: str) -> dict:
        return await self._request("POST", f"/ama/questions/{question_id}/upvote", patron_hash=patron_hash)

    async def ama_get_my_questions(self, session_id: int, patron_hash: str) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}/my-questions", patron_hash=patron_hash)

    async def ama_get_moderation_queue(self, session_id: int) -> dict:
        return await self._request("GET", f"/ama/sessions/{session_id}/moderate")

    async def ama_moderate_question(self, question_id: int, action: str, staff_name: str, reason=None) -> dict:
        body = {"action": action}
        if reason:
            body["reason"] = reason
        return await self._request(
            "POST", f"/ama/questions/{question_id}/moderate",
            json_body=body, extra_headers={"X-Staff-Name": staff_name},
        )

    async def ama_answer_question(self, question_id: int, answer_text: str, author_token: str) -> dict:
        return await self._request(
            "POST", f"/ama/questions/{question_id}/answer",
            json_body={"answer_text": answer_text},
            extra_headers={"X-Author-Token": author_token},
        )

    async def ama_toggle_feature(self, question_id: int) -> dict:
        return await self._request("POST", f"/ama/questions/{question_id}/feature")

    async def ama_reorder_question(self, question_id: int, display_order: int) -> dict:
        return await self._request("PUT", f"/ama/questions/{question_id}/order", json_body={"display_order": display_order})

    # ---- Cleanup ----

    async def close(self):
        if self._http_client and not self._http_client.is_closed:
            await self._http_client.aclose()
        if self._redis_client:
            await self._redis_client.close()


# Singleton
_client: LiberLibraryClient | None = None
_mock_client = None


def get_liberlibrary_client():
    """Return LiberLibrary client - mock or real based on config."""
    settings = get_settings()
    if settings.liberlibrary_mock:
        global _mock_client
        if _mock_client is None:
            from .liberlibrary_mock import LiberLibraryMockClient
            _mock_client = LiberLibraryMockClient()
            logger.info("Using LiberLibrary MOCK client (demo mode)")
        return _mock_client

    global _client
    if _client is None:
        _client = LiberLibraryClient()
    return _client
