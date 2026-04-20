"""Metis Library OPDS client.

Metis Library serves OPDS Atom feeds (no auth required for discovery). This
client fetches and parses the `/indie` acquisition feed and the `/search`
feed so L30 can present Metis's indie catalog to patrons.

Feeds documented at: https://metislib.com/api/v1/opds/catalog
"""

import hashlib
import json
import logging
import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Optional

import httpx

try:
    import redis.asyncio as aioredis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False

from ..core.config import get_settings

logger = logging.getLogger(__name__)

ATOM_NS = "http://www.w3.org/2005/Atom"
OPDS_NS = "http://opds-spec.org/2010/catalog"
DC_NS = "http://purl.org/dc/terms/"

ACQUISITION_REL_PREFIX = "http://opds-spec.org/acquisition"
IMAGE_REL = "http://opds-spec.org/image"
THUMBNAIL_REL = "http://opds-spec.org/image/thumbnail"

CACHE_TTL_SECONDS = 300  # 5 min — catalog feed is mildly dynamic


class MetisOpdsError(Exception):
    """Upstream OPDS call failed."""


@dataclass
class MetisOpdsEntry:
    """One ebook entry parsed from a Metis OPDS feed."""
    entry_id: str                     # Atom <id>, typically a URL
    numeric_id: int                   # stable int derived from entry_id
    title: str
    description: str = ""
    author_name: str = "Unknown"
    cover_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    language: str = "en"
    categories: list[str] = field(default_factory=list)
    acquisition_url: Optional[str] = None
    available_copies: int = 1
    total_copies: int = 1


@dataclass
class MetisOpdsFeed:
    entries: list[MetisOpdsEntry] = field(default_factory=list)
    total: Optional[int] = None       # total results if upstream advertises it


def _ns(tag: str, ns: str = ATOM_NS) -> str:
    return f"{{{ns}}}{tag}"


def _numeric_id_from(entry_id: str, acquisition_url: Optional[str]) -> int:
    """Extract a stable int id for an entry.

    Metis emits URN ids like `urn:metislib:indie_ebook:85` where the
    trailing integer is the primary key. We also fall back to a numeric
    segment in the acquisition URL (post-Phase-2), then to a hash so the
    frontend always has a non-colliding integer to key by.
    """
    for candidate in (entry_id or "", acquisition_url or ""):
        if not candidate:
            continue
        match = re.search(r"[:/](\d+)(?:[/?#]|$)", candidate)
        if match:
            return int(match.group(1))
    digest = hashlib.sha256((entry_id or "").encode()).digest()
    # 63-bit positive int — fits Postgres bigint / JS safe-int territory.
    return int.from_bytes(digest[:8], "big") & 0x7FFFFFFFFFFFFFFF


class MetisOpdsClient:
    """Async client for Metis Library's OPDS feeds with Redis caching."""

    def __init__(self):
        settings = get_settings()
        self._base_url = settings.metis_opds_base_url.rstrip("/")
        self._timeout = float(settings.metis_opds_timeout_seconds)
        self._http_client: Optional[httpx.AsyncClient] = None
        self._redis_client: Optional["aioredis.Redis"] = None

    async def _get_http_client(self) -> httpx.AsyncClient:
        if self._http_client is None or self._http_client.is_closed:
            self._http_client = httpx.AsyncClient(
                base_url=self._base_url,
                timeout=httpx.Timeout(self._timeout),
                headers={
                    "Accept": "application/atom+xml, application/xml;q=0.9",
                    "User-Agent": "L30-Library/1.0 (OPDS consumer)",
                },
            )
        return self._http_client

    async def _get_redis(self) -> Optional["aioredis.Redis"]:
        if not REDIS_AVAILABLE:
            return None
        if self._redis_client is None:
            try:
                settings = get_settings()
                self._redis_client = await aioredis.from_url(
                    settings.redis_url, decode_responses=True
                )
            except Exception as e:
                logger.warning("Metis OPDS Redis unavailable: %s", e)
                return None
        return self._redis_client

    async def close(self) -> None:
        if self._http_client and not self._http_client.is_closed:
            await self._http_client.aclose()
        self._http_client = None

    async def fetch_indie(
        self, *, page: int = 1, per_page: int = 20, q: Optional[str] = None
    ) -> MetisOpdsFeed:
        """Fetch the indie acquisition feed (or search feed if `q` is set)."""
        if q:
            path = "/search"
            params: dict = {"q": q, "page": page, "limit": per_page}
        else:
            path = "/indie"
            params = {"page": page, "limit": per_page}

        cache_key = (
            "metis:opds:"
            + hashlib.md5(
                json.dumps({"path": path, "params": params}, sort_keys=True).encode()
            ).hexdigest()[:16]
        )

        redis = await self._get_redis()
        cached_xml: Optional[str] = None
        if redis:
            try:
                cached_xml = await redis.get(cache_key)
            except Exception:
                logger.debug("Metis OPDS cache read failed", exc_info=True)

        if cached_xml:
            return self._parse_feed(cached_xml)

        client = await self._get_http_client()
        try:
            response = await client.get(path, params=params)
        except httpx.TimeoutException as e:
            raise MetisOpdsError(f"Metis OPDS timeout: {e}") from e
        except httpx.RequestError as e:
            raise MetisOpdsError(f"Metis OPDS request failed: {e}") from e

        if response.status_code >= 400:
            raise MetisOpdsError(
                f"Metis OPDS returned {response.status_code} for {path}"
            )

        xml_text = response.text
        if redis:
            try:
                await redis.setex(cache_key, CACHE_TTL_SECONDS, xml_text)
            except Exception:
                logger.debug("Metis OPDS cache write failed", exc_info=True)

        return self._parse_feed(xml_text)

    def _parse_feed(self, xml_text: str) -> MetisOpdsFeed:
        try:
            root = ET.fromstring(xml_text)
        except ET.ParseError as e:
            raise MetisOpdsError(f"Invalid OPDS XML: {e}") from e

        feed = MetisOpdsFeed()

        total_el = root.find(_ns("totalResults", "http://a9.com/-/spec/opensearch/1.1/"))
        if total_el is not None and total_el.text:
            try:
                feed.total = int(total_el.text.strip())
            except ValueError:
                feed.total = None

        for entry_el in root.findall(_ns("entry")):
            entry = self._parse_entry(entry_el)
            if entry is not None:
                feed.entries.append(entry)

        return feed

    def _parse_entry(self, entry_el: ET.Element) -> Optional[MetisOpdsEntry]:
        entry_id = (entry_el.findtext(_ns("id")) or "").strip()
        title = (entry_el.findtext(_ns("title")) or "").strip()
        if not title:
            return None

        summary = (entry_el.findtext(_ns("summary")) or "").strip()
        content_el = entry_el.find(_ns("content"))
        content_text = (content_el.text.strip() if content_el is not None and content_el.text else "")
        description = content_text or summary

        author_el = entry_el.find(_ns("author"))
        author_name = "Unknown"
        if author_el is not None:
            author_name = (author_el.findtext(_ns("name")) or "Unknown").strip() or "Unknown"

        language = (entry_el.findtext(_ns("language", DC_NS)) or "en").strip() or "en"

        categories: list[str] = []
        for cat in entry_el.findall(_ns("category")):
            term = cat.get("label") or cat.get("term")
            if term:
                categories.append(term)

        cover_url: Optional[str] = None
        thumbnail_url: Optional[str] = None
        acquisition_url: Optional[str] = None

        for link in entry_el.findall(_ns("link")):
            rel = link.get("rel") or ""
            href = link.get("href") or ""
            if not href:
                continue
            if rel == IMAGE_REL:
                cover_url = href
            elif rel == THUMBNAIL_REL:
                thumbnail_url = href
            elif rel.startswith(ACQUISITION_REL_PREFIX) and not acquisition_url:
                acquisition_url = href

        # opds:copies + opds:availability (optional)
        available_copies = 1
        total_copies = 1
        copies_el = entry_el.find(_ns("copies", OPDS_NS))
        if copies_el is not None:
            try:
                total_copies = int(copies_el.get("total", total_copies))
                available_copies = int(copies_el.get("available", available_copies))
            except ValueError:
                pass

        return MetisOpdsEntry(
            entry_id=entry_id,
            numeric_id=_numeric_id_from(entry_id, acquisition_url),
            title=title,
            description=description,
            author_name=author_name,
            cover_url=cover_url,
            thumbnail_url=thumbnail_url,
            language=language,
            categories=categories,
            acquisition_url=acquisition_url,
            available_copies=available_copies,
            total_copies=total_copies,
        )


_client: Optional[MetisOpdsClient] = None


def get_metis_opds_client() -> MetisOpdsClient:
    global _client
    if _client is None:
        _client = MetisOpdsClient()
    return _client
