"""CourtListener API integration for bankruptcy filing data.

Uses the free CourtListener REST API (https://www.courtlistener.com/help/api/rest/)
to fetch recent bankruptcy filings. Results cached in Redis for 1 hour.

API token stored in settings as COURTLISTENER_API_TOKEN.
Rate limit: 5,000 requests/hour (authenticated).
"""

import json
import logging
from datetime import datetime, timedelta
from typing import Optional

import httpx
from pydantic import BaseModel

from ..core.cache import get_redis
from ..core.config import get_settings

logger = logging.getLogger(__name__)

from ..core.cache_strategies import CacheTTL

COURTLISTENER_BASE = "https://www.courtlistener.com/api/rest/v4"
CACHE_TTL = CacheTTL.LONG       # 1 hour
SEARCH_CACHE_TTL = CacheTTL.HALF_HOUR  # 30 minutes
COURTS_CACHE_TTL = CacheTTL.DAILY  # 24 hours


class BankruptcyFiling(BaseModel):
    """A bankruptcy filing from CourtListener."""
    docket_id: int
    case_name: str
    docket_number: str
    date_filed: Optional[str] = None
    court_name: str
    court_id: str
    chapter: Optional[str] = None
    trustee: Optional[str] = None
    courtlistener_url: str


class BankruptcyCourt(BaseModel):
    """A bankruptcy court."""
    id: str
    short_name: str
    full_name: str
    url: str


class CourtListenerService:
    """Fetches bankruptcy data from CourtListener API."""

    def __init__(self):
        settings = get_settings()
        self.api_token = getattr(settings, 'courtlistener_api_token', None) or ""
        self.headers = {}
        if self.api_token:
            self.headers["Authorization"] = f"Token {self.api_token}"

    async def get_bankruptcy_courts(self) -> list[BankruptcyCourt]:
        """Fetch list of bankruptcy courts."""
        cache_key = "cl:bankruptcy:courts"

        # Check cache first
        try:
            redis = await get_redis()
            if redis:
                cached = await redis.get(cache_key)
                if cached:
                    data = json.loads(cached)
                    return [BankruptcyCourt(**c) for c in data]
        except Exception:
            pass  # Redis failure is non-fatal

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/courts/",
                    params={"jurisdiction": "FB", "page_size": 100},
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            courts = []
            for court in data.get("results", []):
                courts.append(BankruptcyCourt(
                    id=court["id"],
                    short_name=court.get("short_name", ""),
                    full_name=court.get("full_name", ""),
                    url=court.get("url", ""),
                ))

            # Cache the results
            try:
                if redis and courts:
                    await redis.setex(cache_key, int(COURTS_CACHE_TTL), json.dumps([c.model_dump() for c in courts]))
            except Exception:
                pass  # Redis failure is non-fatal

            return courts
        except Exception as e:
            logger.error(f"Failed to fetch bankruptcy courts: {e}")
            return []

    async def get_recent_filings(
        self,
        court_id: Optional[str] = None,
        days: int = 7,
        page_size: int = 20,
    ) -> list[BankruptcyFiling]:
        """Fetch recent bankruptcy filings."""
        cache_key = f"cl:bankruptcy:recent:{court_id or 'all'}:{days}"

        # Check cache first
        try:
            redis = await get_redis()
            if redis:
                cached = await redis.get(cache_key)
                if cached:
                    data = json.loads(cached)
                    return [BankruptcyFiling(**f) for f in data]
        except Exception:
            pass  # Redis failure is non-fatal

        try:
            params: dict = {
                "court__jurisdiction": "FB",
                "order_by": "-date_filed",
                "page_size": min(page_size, 20),
            }
            if court_id:
                params["court"] = court_id

            since = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
            params["date_filed__gte"] = since

            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/dockets/",
                    params=params,
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            filings = []
            for docket in data.get("results", []):
                filings.append(BankruptcyFiling(
                    docket_id=docket["id"],
                    case_name=docket.get("case_name", "Unknown"),
                    docket_number=docket.get("docket_number", ""),
                    date_filed=docket.get("date_filed"),
                    court_name=docket.get("court_citation_string", "") or docket.get("court", ""),
                    court_id=docket.get("court", ""),
                    courtlistener_url=f"https://www.courtlistener.com/docket/{docket['id']}/",
                ))

            # Cache the results
            try:
                if redis and filings:
                    await redis.setex(cache_key, int(CACHE_TTL), json.dumps([f.model_dump() for f in filings]))
            except Exception:
                pass  # Redis failure is non-fatal

            return filings
        except Exception as e:
            logger.error(f"Failed to fetch bankruptcy filings: {e}")
            return []

    async def search_filings(
        self,
        query: str,
        court_id: Optional[str] = None,
        page_size: int = 20,
    ) -> list[BankruptcyFiling]:
        """Search bankruptcy filings by party/case name."""
        cache_key = f"cl:bankruptcy:search:{query}:{court_id or 'all'}"

        # Check cache first
        try:
            redis = await get_redis()
            if redis:
                cached = await redis.get(cache_key)
                if cached:
                    data = json.loads(cached)
                    return [BankruptcyFiling(**f) for f in data]
        except Exception:
            pass  # Redis failure is non-fatal

        try:
            params: dict = {
                "court__jurisdiction": "FB",
                "q": query,
                "order_by": "-date_filed",
                "page_size": min(page_size, 20),
            }
            if court_id:
                params["court"] = court_id

            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/dockets/",
                    params=params,
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            filings = []
            for docket in data.get("results", []):
                filings.append(BankruptcyFiling(
                    docket_id=docket["id"],
                    case_name=docket.get("case_name", "Unknown"),
                    docket_number=docket.get("docket_number", ""),
                    date_filed=docket.get("date_filed"),
                    court_name=docket.get("court_citation_string", "") or docket.get("court", ""),
                    court_id=docket.get("court", ""),
                    courtlistener_url=f"https://www.courtlistener.com/docket/{docket['id']}/",
                ))

            # Cache the results
            try:
                if redis and filings:
                    await redis.setex(cache_key, int(SEARCH_CACHE_TTL), json.dumps([f.model_dump() for f in filings]))
            except Exception:
                pass  # Redis failure is non-fatal

            return filings
        except Exception as e:
            logger.error(f"Failed to search bankruptcy filings: {e}")
            return []
