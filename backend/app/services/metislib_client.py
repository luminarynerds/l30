"""MetisLib platform API client with Redis caching."""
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
from .metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibTimeout,
    MetisLibNotFound, MetisLibAuthError, MetisLibValidationError
)

logger = logging.getLogger(__name__)

# Cache TTLs in seconds
CACHE_TTL_SHORT = 300    # 5 min - catalog, trending, discovery
CACHE_TTL_MEDIUM = 600   # 10 min - ebook detail, author, genres
CACHE_TTL_LONG = 1800    # 30 min - sitemap

MAX_RETRIES = 1
RETRY_DELAY = 1.0
RETRYABLE_STATUS_CODES = {502, 503, 504}


class MetisLibClient:
    """Async client for MetisLib platform API."""

    def __init__(self):
        settings = get_settings()
        self._base_url = settings.metislib_base_url.rstrip("/")
        self._api_key = settings.metislib_api_key
        self._library_id = settings.metislib_library_id
        self._timeout = float(settings.metislib_timeout_seconds)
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
        timeout: float | None = None,
    ) -> dict:
        client = await self._get_http_client()
        headers = {}
        if patron_hash:
            headers["X-Patron-Ref"] = patron_hash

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
                    raise MetisLibAuthError("API key rejected", response.status_code)
                if response.status_code == 404:
                    raise MetisLibNotFound("Resource not found", 404)
                if response.status_code == 400:
                    detail = response.json().get("detail", "Validation error")
                    raise MetisLibValidationError(str(detail), 400)
                if response.status_code >= 500:
                    raise MetisLibError(f"Server error: {response.status_code}", response.status_code)

                return response.json()

            except httpx.ConnectError:
                if attempt < MAX_RETRIES:
                    await asyncio.sleep(RETRY_DELAY)
                    continue
                raise MetisLibUnavailable("MetisLib is unreachable")
            except httpx.TimeoutException:
                if attempt < MAX_RETRIES:
                    await asyncio.sleep(RETRY_DELAY)
                    continue
                raise MetisLibTimeout("Request timed out")
            except (MetisLibError,):
                raise
            except Exception as e:
                raise MetisLibError(f"Unexpected error: {e}")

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
                pass

        try:
            data = await self._request("GET", path, params=params)
        except MetisLibUnavailable:
            if cached:
                return json.loads(cached)
            raise

        if redis:
            try:
                await redis.setex(cache_key, ttl, json.dumps(data, default=str))
            except Exception:
                pass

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
                pass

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
        key = f"metislib:catalog:{self._hash_params(**params)}"
        return await self._cached_get(key, "/catalog", params=params)

    async def get_ebook(self, ebook_id: int) -> dict:
        key = f"metislib:ebook:{ebook_id}"
        return await self._cached_get(key, f"/catalog/{ebook_id}", ttl=CACHE_TTL_MEDIUM)

    async def get_author(self, author_id: int) -> dict:
        key = f"metislib:author:{author_id}"
        return await self._cached_get(key, f"/authors/{author_id}", ttl=CACHE_TTL_MEDIUM)

    async def get_author_books(self, author_id: int, page: int = 1, per_page: int = 20) -> dict:
        params = {"page": page, "limit": per_page}
        key = f"metislib:author:{author_id}:books:{page}"
        return await self._cached_get(key, f"/authors/{author_id}/books", params=params)

    async def get_featured(self) -> dict:
        return await self._cached_get("metislib:featured", "/catalog", params={"featured": True, "limit": 10})

    async def get_trending(self, genre: str | None = None, period: str = "week", limit: int = 20) -> dict:
        params = {"limit": limit}
        if genre:
            params["genre"] = genre
        key = f"metislib:trending:{genre or 'all'}:{period}"
        return await self._cached_get(key, "/analytics/popular", params=params)

    async def list_genres(self) -> list[dict]:
        data = await self._cached_get("metislib:genres", "/catalog", params={"genres_only": True}, ttl=CACHE_TTL_MEDIUM)
        return data if isinstance(data, list) else data.get("items", [])

    async def get_collections(self, include_library: bool = True) -> dict:
        params = {}
        if include_library:
            params["include_library"] = True
        return await self._cached_get("metislib:collections", "/collections", params=params)

    async def get_collection(self, collection_id: int, page: int = 1, per_page: int = 20) -> dict:
        key = f"metislib:collection:{collection_id}:{page}"
        return await self._cached_get(key, f"/collections/{collection_id}", params={"page": page, "limit": per_page})

    # ---- Lending ----

    async def checkout(self, ebook_id: int, patron_hash: str) -> dict:
        result = await self._request(
            "POST", "/access/checkout",
            json_body={"ebook_id": ebook_id},
            patron_hash=patron_hash,
        )
        await self._invalidate(f"metislib:ebook:{ebook_id}", "metislib:trending:*")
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
        await self._invalidate("metislib:ebook:*", "metislib:trending:*")
        return result

    async def get_download_url(self, access_id: int, patron_hash: str) -> dict:
        return await self._request(
            "GET", f"/access/download/{access_id}",
            patron_hash=patron_hash,
        )

    async def get_patron_checkouts(self, patron_hash: str) -> list[dict]:
        data = await self._request("GET", "/access", patron_hash=patron_hash, params={"active": True})
        return data if isinstance(data, list) else data.get("items", [])

    # ---- Holds ----

    async def place_hold(self, ebook_id: int, patron_hash: str) -> dict:
        return await self._request(
            "POST", "/holds/place",
            json_body={"ebook_id": ebook_id},
            patron_hash=patron_hash,
        )

    async def check_hold_status(self, hold_id: int, patron_hash: str) -> dict:
        return await self._request("GET", f"/holds/{hold_id}", patron_hash=patron_hash)

    async def cancel_hold(self, hold_id: int, patron_hash: str) -> dict:
        return await self._request("DELETE", f"/holds/{hold_id}", patron_hash=patron_hash)

    # ---- Vault (Digital Access Cards) ----

    async def create_vault_order(self, ebook_id: int, patron_hash: str) -> dict:
        result = await self._request(
            "POST", "/vault/orders",
            json_body={"ebook_id": ebook_id},
            patron_hash=patron_hash,
        )
        await self._invalidate(f"metislib:ebook:{ebook_id}")
        return result

    async def get_patron_orders(self, patron_hash: str, page: int = 1, per_page: int = 20) -> dict:
        return await self._request(
            "GET", "/vault/orders",
            params={"page": page, "per_page": per_page},
            patron_hash=patron_hash,
        )

    async def get_patron_cards(self, patron_hash: str, page: int = 1, per_page: int = 20) -> dict:
        return await self._request(
            "GET", "/vault/cards",
            params={"page": page, "per_page": per_page},
            patron_hash=patron_hash,
        )

    # ---- Content (Staff) ----

    async def get_pending_reviews(self, page: int = 1, per_page: int = 20) -> dict:
        return await self._request("GET", "/content/pending-reviews", params={"page": page, "per_page": per_page})

    async def review_submission(self, ebook_id: int, decision: str, notes: str = "") -> dict:
        result = await self._request(
            "PUT", f"/content/{ebook_id}/review",
            json_body={"decision": decision, "notes": notes},
        )
        await self._invalidate("metislib:catalog:*", "metislib:featured", "metislib:genres")
        return result

    # ---- MARC ----

    async def get_marc_record(self, ebook_id: int, fmt: str = "json") -> dict:
        return await self._request("GET", f"/marc/{ebook_id}", params={"format": fmt})

    async def export_marc_batch(self, ebook_ids: list[int], fmt: str = "json") -> dict:
        return await self._request("POST", "/marc/batch-export", json_body={"ebook_ids": ebook_ids, "format": fmt})

    # ---- Analytics ----

    async def get_library_usage(self, days: int = 30) -> dict:
        key = f"metislib:usage:{days}"
        return await self._cached_get(key, "/analytics/usage", params={"days": days})

    async def get_popular_ebooks(self, limit: int = 20) -> dict:
        key = f"metislib:popular:{limit}"
        return await self._cached_get(key, "/analytics/popular", params={"limit": limit})

    # ---- Cleanup ----

    async def close(self):
        if self._http_client and not self._http_client.is_closed:
            await self._http_client.aclose()
        if self._redis_client:
            await self._redis_client.close()


# Singleton
_client: MetisLibClient | None = None
_mock_client = None


def get_metislib_client():
    """Return MetisLib client - mock or real based on config."""
    settings = get_settings()
    if settings.metislib_mock:
        global _mock_client
        if _mock_client is None:
            from .metislib_mock import MetisLibMockClient
            _mock_client = MetisLibMockClient()
            logger.info("Using MetisLib MOCK client (demo mode)")
        return _mock_client

    global _client
    if _client is None:
        _client = MetisLibClient()
    return _client
