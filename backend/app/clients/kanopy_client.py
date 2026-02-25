"""Kanopy API client.

Kanopy provides streaming access to films, documentaries, and educational content
through public and academic libraries.
"""

import logging
from datetime import datetime, timedelta

from ..models.streaming import StreamingContentType, StreamingService
from .streaming_base import (
    BaseStreamingClient,
    StreamingCheckoutResult,
    StreamingClientError,
    StreamingContent,
    StreamingPatronInfo,
)
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)


class KanopyClient(BaseStreamingClient):
    """API client for Kanopy streaming service.

    Kanopy specializes in independent films, documentaries, and educational content.
    (Note: Actual API endpoints are illustrative - production would use real API)
    """

    # Content type mappings from Kanopy's API to our standard types
    CONTENT_TYPE_MAP = {
        "film": StreamingContentType.MOVIE,
        "documentary": StreamingContentType.DOCUMENTARY,
        "series": StreamingContentType.TV_SERIES,
        "episode": StreamingContentType.TV_EPISODE,
        "short": StreamingContentType.MOVIE,
        "educational": StreamingContentType.DOCUMENTARY,
    }

    # Kanopy uses play credits (PDA - Patron Driven Acquisition)
    # Each view costs the library a fee
    DEFAULT_PLAYS_PER_MONTH = 10

    @property
    def service(self) -> StreamingService:
        return StreamingService.KANOPY

    @property
    def service_name(self) -> str:
        return "Kanopy"

    def _get_default_headers(self) -> dict[str, str]:
        """Return default headers for Kanopy API requests."""
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if self.api_key:
            headers["X-Api-Key"] = self.api_key
        if self.library_id:
            headers["X-Library-Id"] = self.library_id
        return headers

    async def search(
        self,
        query: str,
        content_types: list[StreamingContentType] | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[StreamingContent], int]:
        """Search Kanopy catalog.

        Args:
            query: Search term
            content_types: Filter by content types
            page: Page number
            page_size: Results per page

        Returns:
            Tuple of (content list, total count)
        """
        params = {
            "query": query,
            "page": page,
            "per_page": page_size,
        }

        # Map content types to Kanopy types
        if content_types:
            kanopy_types = []
            for ct in content_types:
                for kanopy_type, std_type in self.CONTENT_TYPE_MAP.items():
                    if std_type == ct:
                        kanopy_types.append(kanopy_type)
            if kanopy_types:
                params["type"] = ",".join(set(kanopy_types))

        try:
            response = await self._make_request("GET", "/api/v2/search", params=params)

            items = []
            for item in response.get("results", []):
                content = self._parse_content_item(item)
                if content:
                    items.append(content)

            total = response.get("total", len(items))
            return items, total

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error searching Kanopy: {e}")
            raise StreamingClientError(f"Search failed: {e}")

    async def get_content(self, external_id: str) -> StreamingContent | None:
        """Get content details by Kanopy film ID."""
        try:
            response = await self._make_request("GET", f"/api/v2/films/{external_id}")
            return self._parse_content_item(response)
        except StreamingClientError as e:
            if e.status_code == 404:
                return None
            raise

    async def checkout(
        self,
        external_id: str,
        patron_barcode: str,
    ) -> StreamingCheckoutResult:
        """Record a Kanopy play for a patron.

        Note: Kanopy uses a "play" model rather than traditional checkout.
        Each play uses one of the patron's monthly credits.
        """
        try:
            response = await self._make_request(
                "POST",
                "/api/v2/plays",
                json_data={
                    "filmId": external_id,
                    "patronBarcode": patron_barcode,
                },
            )

            # Kanopy plays typically expire after 72 hours of first access
            expires_at = utc_now() + timedelta(hours=72)
            if "expiresAt" in response:
                try:
                    expires_at = datetime.fromisoformat(response["expiresAt"].replace("Z", "+00:00"))
                except (ValueError, TypeError) as e:
                    logger.warning("Failed to parse Kanopy expiresAt date: %s", e)
                    pass

            return StreamingCheckoutResult(
                success=True,
                external_checkout_id=response.get("playId"),
                expires_at=expires_at,
                access_url=response.get("watchUrl"),
            )

        except StreamingClientError as e:
            error_msg = e.message
            if e.response_data and "error" in e.response_data:
                error_msg = e.response_data["error"]
            return StreamingCheckoutResult(
                success=False,
                error_message=error_msg,
            )

    async def return_content(
        self,
        external_checkout_id: str,
        patron_barcode: str,
    ) -> bool:
        """Kanopy doesn't support early returns (plays auto-expire)."""
        # Kanopy uses a play model - content auto-expires
        # Early return is not applicable
        logger.info(f"Kanopy plays cannot be returned early: {external_checkout_id}")
        return True

    async def get_patron_checkouts(
        self,
        patron_barcode: str,
    ) -> list[StreamingContent]:
        """Get patron's active Kanopy plays."""
        try:
            response = await self._make_request(
                "GET",
                "/api/v2/plays",
                params={
                    "patronBarcode": patron_barcode,
                    "status": "active",
                },
            )

            items = []
            for play in response.get("plays", []):
                film_data = play.get("film", {})
                content = self._parse_content_item(film_data)
                if content:
                    items.append(content)

            return items

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Kanopy plays: {e}")
            return []

    async def get_patron_info(
        self,
        patron_barcode: str,
    ) -> StreamingPatronInfo | None:
        """Get patron's Kanopy account info."""
        try:
            response = await self._make_request(
                "GET",
                "/api/v2/patrons/credits",
                params={"patronBarcode": patron_barcode},
            )

            plays_used = response.get("playsUsed", 0)
            plays_limit = response.get("playsLimit", self.DEFAULT_PLAYS_PER_MONTH)

            return StreamingPatronInfo(
                external_patron_id=response.get("patronId", patron_barcode),
                checkouts_this_month=plays_used,
                checkout_limit=plays_limit,
                remaining_checkouts=max(0, plays_limit - plays_used),
            )

        except StreamingClientError as e:
            if e.status_code == 404:
                return None
            raise

    def get_app_deep_link(self, external_id: str) -> str | None:
        """Generate Kanopy app deep link."""
        return f"kanopy://film/{external_id}"

    def get_web_deep_link(self, external_id: str) -> str | None:
        """Generate Kanopy web deep link."""
        return f"https://www.kanopy.com/product/{external_id}"

    def _map_content_type(self, raw_type: str) -> StreamingContentType:
        """Map Kanopy type to standard content type."""
        return self.CONTENT_TYPE_MAP.get(
            raw_type.lower() if raw_type else "",
            StreamingContentType.MOVIE,
        )

    def _parse_content_item(self, data: dict) -> StreamingContent | None:
        """Parse Kanopy film data into StreamingContent."""
        if not data:
            return None

        try:
            external_id = str(data.get("id", data.get("filmId", "")))
            if not external_id:
                return None

            content_type = self._map_content_type(data.get("type", "film"))

            # Parse duration (Kanopy provides in minutes)
            duration = data.get("runtime") or data.get("duration")
            if duration:
                try:
                    duration = int(duration)
                except (ValueError, TypeError):
                    duration = None

            # Parse year
            release_year = None
            if "year" in data:
                try:
                    release_year = int(data["year"])
                except (ValueError, TypeError) as e:
                    logger.warning("Failed to parse Kanopy year value %s: %s", data["year"], e)
                    pass
            elif "releaseDate" in data:
                try:
                    release_year = datetime.fromisoformat(
                        data["releaseDate"].replace("Z", "+00:00")
                    ).year
                except (ValueError, TypeError) as e:
                    logger.warning("Failed to parse Kanopy releaseDate %s: %s", data["releaseDate"], e)
                    pass

            # Parse genres/subjects
            genres = data.get("genres") or data.get("subjects")
            if isinstance(genres, str):
                genres = [g.strip() for g in genres.split(",")]
            elif not isinstance(genres, list):
                genres = None

            # Kanopy content is always available (on-demand)
            is_available = data.get("available", True)

            return StreamingContent(
                external_id=external_id,
                title=data.get("title", "Unknown Title"),
                content_type=content_type,
                author=data.get("director") or data.get("directors", [None])[0] if isinstance(data.get("directors"), list) else data.get("director"),
                description=data.get("synopsis") or data.get("description"),
                isbn=None,  # Kanopy doesn't use ISBN
                duration_minutes=duration,
                release_year=release_year,
                genres=genres,
                cover_url=data.get("posterUrl") or data.get("thumbnailUrl"),
                rating=data.get("rating") or data.get("mpaaRating"),
                is_available=is_available,
                available_until=None,  # Kanopy content doesn't expire from catalog
                raw_data=data,
            )

        except Exception as e:
            logger.error(f"Error parsing Kanopy content: {e}")
            return None

    async def get_curated_lists(self) -> list[dict]:
        """Get Kanopy's curated film lists/collections.

        Returns:
            List of curated collections with their films
        """
        try:
            response = await self._make_request("GET", "/api/v2/collections")
            return response.get("collections", [])
        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Kanopy collections: {e}")
            return []

    async def get_collection_films(
        self,
        collection_id: str,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[StreamingContent], int]:
        """Get films from a curated collection.

        Args:
            collection_id: The collection/list ID
            page: Page number
            page_size: Results per page

        Returns:
            Tuple of (content list, total count)
        """
        params = {
            "page": page,
            "per_page": page_size,
        }

        try:
            response = await self._make_request(
                "GET",
                f"/api/v2/collections/{collection_id}/films",
                params=params,
            )

            items = []
            for item in response.get("films", []):
                content = self._parse_content_item(item)
                if content:
                    items.append(content)

            total = response.get("total", len(items))
            return items, total

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting collection films: {e}")
            return [], 0

    async def get_subjects(self) -> list[dict]:
        """Get available subject categories.

        Returns:
            List of subjects with their IDs and names
        """
        try:
            response = await self._make_request("GET", "/api/v2/subjects")
            return response.get("subjects", [])
        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Kanopy subjects: {e}")
            return []

    async def get_films_by_subject(
        self,
        subject_id: str,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[StreamingContent], int]:
        """Get films by subject/category.

        Args:
            subject_id: The subject ID
            page: Page number
            page_size: Results per page

        Returns:
            Tuple of (content list, total count)
        """
        params = {
            "subject": subject_id,
            "page": page,
            "per_page": page_size,
        }

        try:
            response = await self._make_request("GET", "/api/v2/films", params=params)

            items = []
            for item in response.get("films", []):
                content = self._parse_content_item(item)
                if content:
                    items.append(content)

            total = response.get("total", len(items))
            return items, total

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting films by subject: {e}")
            return [], 0

    async def get_library_stats(self) -> dict:
        """Get usage statistics for the library.

        Returns:
            Dictionary with usage metrics
        """
        try:
            response = await self._make_request("GET", "/api/v2/library/stats")
            return response
        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Kanopy stats: {e}")
            return {}

    async def sync_catalog(
        self,
        since: datetime | None = None,
    ) -> list[StreamingContent]:
        """Sync catalog from Kanopy.

        Args:
            since: Get changes since this timestamp

        Returns:
            List of content items
        """
        params = {}
        if since:
            params["updated_since"] = since.isoformat()

        try:
            all_items = []
            page = 1
            while True:
                params["page"] = page
                params["per_page"] = 100

                response = await self._make_request("GET", "/api/v2/films", params=params)

                films = response.get("films", [])
                if not films:
                    break

                for item in films:
                    content = self._parse_content_item(item)
                    if content:
                        all_items.append(content)

                if len(films) < 100:
                    break

                page += 1

            return all_items

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error syncing Kanopy catalog: {e}")
            return []
