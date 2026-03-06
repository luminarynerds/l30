"""Google Civic Information API wrapper for representative lookups."""
import logging
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# In-memory cache: address -> (results, cached_at)
_cache: dict[str, tuple[list, datetime]] = {}

_CACHE_TTL = timedelta(hours=24)
_CIVIC_API_BASE = "https://www.googleapis.com/civicinfo/v2/representatives"


class CivicApiService:
    """Wrapper around the Google Civic Information API."""

    @staticmethod
    async def lookup_reps(address: str) -> tuple[list[dict], bool]:
        """
        Look up elected representatives for the given address.

        Returns a tuple of (results, not_configured) where not_configured
        is True when the API key is missing.

        Results are cached in memory for 24 hours.  On API failure an
        empty list is returned and the error is logged — callers should
        handle an empty list gracefully.
        """
        cache_key = address.strip().lower()
        cached = _cache.get(cache_key)
        if cached is not None:
            results, cached_at = cached
            if datetime.now(timezone.utc) - cached_at < _CACHE_TTL:
                logger.debug("Civic API cache hit for address: %s", address)
                return results, False

        settings = get_settings()
        api_key: str = (
            getattr(settings, "google_civic_api_key", "")
            or getattr(settings, "google_maps_api_key", "")
        )
        if not api_key:
            logger.warning(
                "Civic API key not configured (set GOOGLE_CIVIC_API_KEY or "
                "GOOGLE_MAPS_API_KEY in environment). Returning empty results."
            )
            return [], True

        params = urlencode({"address": address, "key": api_key})
        url = f"{_CIVIC_API_BASE}?{params}"

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(url)
                response.raise_for_status()
                data = response.json()
        except httpx.HTTPStatusError as exc:
            logger.error(
                "Civic API HTTP error %s for address '%s': %s",
                exc.response.status_code,
                address,
                exc.response.text[:200],
            )
            return [], False
        except httpx.RequestError as exc:
            logger.error("Civic API request error for address '%s': %s", address, exc)
            return [], False
        except Exception as exc:  # noqa: BLE001
            logger.error("Civic API unexpected error for address '%s': %s", address, exc)
            return [], False

        results = CivicApiService._parse_response(data)
        _cache[cache_key] = (results, datetime.now(timezone.utc))
        logger.info(
            "Civic API returned %d representatives for address: %s",
            len(results),
            address,
        )
        return results, False

    @staticmethod
    def _map_level(raw_level: str) -> str:
        """Map Google Civic API level strings to frontend-friendly labels."""
        raw = raw_level.lower()
        if raw in ("country",):
            return "federal"
        if raw in ("administrativearea1",):
            return "state"
        return "local"

    @staticmethod
    def _parse_response(data: dict) -> list[dict]:
        """
        Parse the Google Civic API response into a flat list of representative dicts.

        The API response nests offices and officials separately; this method
        joins them so each entry carries its office name and level.
        """
        offices: list[dict] = data.get("offices", [])
        officials: list[dict] = data.get("officials", [])
        results: list[dict] = []

        for office in offices:
            office_name: str = office.get("name", "")
            levels: list[str] = office.get("levels", [])
            level = CivicApiService._map_level(levels[0]) if levels else "local"
            official_indices: list[int] = office.get("officialIndices", [])

            for idx in official_indices:
                if idx >= len(officials):
                    continue
                official = officials[idx]

                results.append(
                    {
                        "name": official.get("name", ""),
                        "office": office_name,
                        "level": level,
                        "party": official.get("party", ""),
                        "phones": official.get("phones", []),
                        "emails": official.get("emails", []),
                        "urls": official.get("urls", []),
                        "photoUrl": official.get("photoUrl"),
                        "channels": official.get("channels", []),
                    }
                )

        return results
