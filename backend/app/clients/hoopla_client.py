"""Hoopla Digital API client.

Hoopla provides streaming access to movies, music, audiobooks, ebooks, comics,
and TV shows through public libraries.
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


class HooplaClient(BaseStreamingClient):
    """API client for Hoopla Digital streaming service.

    Hoopla API documentation: https://www.hoopladigital.com/api-documentation
    (Note: Actual API endpoints are illustrative - production would use real API)
    """

    # Content type mappings from Hoopla's API to our standard types
    CONTENT_TYPE_MAP = {
        "MOVIE": StreamingContentType.MOVIE,
        "TELEVISION": StreamingContentType.TV_SERIES,
        "AUDIOBOOK": StreamingContentType.AUDIOBOOK,
        "EBOOK": StreamingContentType.EBOOK,
        "MUSIC": StreamingContentType.MUSIC_ALBUM,
        "COMIC": StreamingContentType.COMIC,
    }

    # Default checkout durations by content type (in days)
    CHECKOUT_DURATIONS = {
        StreamingContentType.MOVIE: 3,
        StreamingContentType.TV_SERIES: 3,
        StreamingContentType.AUDIOBOOK: 21,
        StreamingContentType.EBOOK: 21,
        StreamingContentType.MUSIC_ALBUM: 7,
        StreamingContentType.COMIC: 21,
    }

    @property
    def service(self) -> StreamingService:
        return StreamingService.HOOPLA

    @property
    def service_name(self) -> str:
        return "Hoopla"

    def _get_default_headers(self) -> dict[str, str]:
        """Return default headers for Hoopla API requests."""
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers

    async def search(
        self,
        query: str,
        content_types: list[StreamingContentType] | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[StreamingContent], int]:
        """Search Hoopla catalog.

        Args:
            query: Search term
            content_types: Filter by content types
            page: Page number
            page_size: Results per page

        Returns:
            Tuple of (content list, total count)
        """
        params = {
            "q": query,
            "libraryId": self.library_id,
            "page": page,
            "limit": page_size,
        }

        # Map content types to Hoopla kinds
        if content_types:
            hoopla_kinds = []
            for ct in content_types:
                for hoopla_kind, std_type in self.CONTENT_TYPE_MAP.items():
                    if std_type == ct:
                        hoopla_kinds.append(hoopla_kind)
            if hoopla_kinds:
                params["kind"] = ",".join(hoopla_kinds)

        try:
            response = await self._make_request("GET", "/api/v1/titles/search", params=params)

            items = []
            for item in response.get("titles", []):
                content = self._parse_content_item(item)
                if content:
                    items.append(content)

            total = response.get("totalCount", len(items))
            return items, total

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error searching Hoopla: {e}")
            raise StreamingClientError(f"Search failed: {e}")

    async def get_content(self, external_id: str) -> StreamingContent | None:
        """Get content details by Hoopla title ID."""
        try:
            response = await self._make_request(
                "GET",
                f"/api/v1/titles/{external_id}",
                params={"libraryId": self.library_id},
            )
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
        """Check out a Hoopla title for a patron."""
        try:
            response = await self._make_request(
                "POST",
                "/api/v1/borrows",
                json_data={
                    "titleId": external_id,
                    "libraryId": self.library_id,
                    "patronBarcode": patron_barcode,
                },
            )

            # Parse expiration from response or calculate default
            expires_at = None
            if "expiresAt" in response:
                expires_at = datetime.fromisoformat(response["expiresAt"].replace("Z", "+00:00"))
            elif "kind" in response:
                content_type = self._map_content_type(response["kind"])
                duration = self.CHECKOUT_DURATIONS.get(content_type, 21)
                expires_at = utc_now() + timedelta(days=duration)

            return StreamingCheckoutResult(
                success=True,
                external_checkout_id=response.get("borrowId"),
                expires_at=expires_at,
                access_url=response.get("accessUrl"),
            )

        except StreamingClientError as e:
            return StreamingCheckoutResult(
                success=False,
                error_message=e.message,
            )

    async def return_content(
        self,
        external_checkout_id: str,
        patron_barcode: str,
    ) -> bool:
        """Return a Hoopla borrow early."""
        try:
            await self._make_request(
                "DELETE",
                f"/api/v1/borrows/{external_checkout_id}",
                params={
                    "libraryId": self.library_id,
                    "patronBarcode": patron_barcode,
                },
            )
            return True
        except StreamingClientError as e:
            logger.error(f"Failed to return Hoopla content: {e}")
            return False

    async def get_patron_checkouts(
        self,
        patron_barcode: str,
    ) -> list[StreamingContent]:
        """Get patron's current Hoopla borrows."""
        try:
            response = await self._make_request(
                "GET",
                "/api/v1/borrows",
                params={
                    "libraryId": self.library_id,
                    "patronBarcode": patron_barcode,
                    "status": "active",
                },
            )

            items = []
            for borrow in response.get("borrows", []):
                title_data = borrow.get("title", {})
                content = self._parse_content_item(title_data)
                if content:
                    items.append(content)

            return items

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Hoopla checkouts: {e}")
            return []

    async def get_patron_info(
        self,
        patron_barcode: str,
    ) -> StreamingPatronInfo | None:
        """Get patron's Hoopla account info."""
        try:
            response = await self._make_request(
                "GET",
                "/api/v1/patrons/info",
                params={
                    "libraryId": self.library_id,
                    "patronBarcode": patron_barcode,
                },
            )

            return StreamingPatronInfo(
                external_patron_id=response.get("patronId", patron_barcode),
                checkouts_this_month=response.get("borrowsThisMonth", 0),
                checkout_limit=response.get("monthlyLimit", 5),
                remaining_checkouts=response.get("borrowsRemaining", 5),
            )

        except StreamingClientError as e:
            if e.status_code == 404:
                return None
            raise

    def get_app_deep_link(self, external_id: str) -> str | None:
        """Generate Hoopla app deep link."""
        return f"hoopla://title/{external_id}"

    def get_web_deep_link(self, external_id: str) -> str | None:
        """Generate Hoopla web deep link."""
        return f"https://www.hoopladigital.com/title/{external_id}"

    def _map_content_type(self, raw_type: str) -> StreamingContentType:
        """Map Hoopla kind to standard content type."""
        return self.CONTENT_TYPE_MAP.get(
            raw_type.upper() if raw_type else "",
            StreamingContentType.MOVIE,
        )

    def _parse_content_item(self, data: dict) -> StreamingContent | None:
        """Parse Hoopla title data into StreamingContent."""
        if not data:
            return None

        try:
            external_id = str(data.get("titleId", data.get("id", "")))
            if not external_id:
                return None

            content_type = self._map_content_type(data.get("kind", ""))

            # Parse duration (Hoopla provides in seconds for video, minutes for audio)
            duration = None
            if "duration" in data:
                duration_raw = data["duration"]
                if content_type in (StreamingContentType.MOVIE, StreamingContentType.TV_SERIES):
                    # Video duration in seconds
                    duration = duration_raw // 60 if duration_raw else None
                else:
                    # Audio duration in minutes
                    duration = duration_raw

            # Parse availability
            is_available = data.get("available", True)
            available_until = None
            if "availableUntil" in data and data["availableUntil"]:
                try:
                    available_until = datetime.fromisoformat(
                        data["availableUntil"].replace("Z", "+00:00")
                    )
                except (ValueError, TypeError) as e:
                    logger.warning("Failed to parse Hoopla availableUntil date: %s", e)
                    pass

            return StreamingContent(
                external_id=external_id,
                title=data.get("title", "Unknown Title"),
                content_type=content_type,
                author=data.get("artistName") or data.get("author"),
                description=data.get("synopsis") or data.get("description"),
                isbn=data.get("isbn"),
                duration_minutes=duration,
                release_year=data.get("year"),
                genres=self._parse_genres(data.get("genres")),
                cover_url=data.get("coverImageUrl") or data.get("artworkUrl"),
                rating=data.get("rating"),
                is_available=is_available,
                available_until=available_until,
                raw_data=data,
            )

        except Exception as e:
            logger.error(f"Error parsing Hoopla content: {e}")
            return None

    async def get_featured_content(
        self,
        content_type: StreamingContentType | None = None,
        limit: int = 20,
    ) -> list[StreamingContent]:
        """Get featured/popular content from Hoopla.

        Args:
            content_type: Filter by content type
            limit: Maximum number of items

        Returns:
            List of featured content
        """
        params = {
            "libraryId": self.library_id,
            "limit": limit,
        }

        if content_type:
            for hoopla_kind, std_type in self.CONTENT_TYPE_MAP.items():
                if std_type == content_type:
                    params["kind"] = hoopla_kind
                    break

        try:
            response = await self._make_request("GET", "/api/v1/titles/featured", params=params)

            items = []
            for item in response.get("titles", []):
                content = self._parse_content_item(item)
                if content:
                    items.append(content)

            return items

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error getting Hoopla featured: {e}")
            return []

    async def sync_catalog(
        self,
        since: datetime | None = None,
        content_types: list[StreamingContentType] | None = None,
    ) -> list[StreamingContent]:
        """Sync catalog changes from Hoopla.

        Args:
            since: Get changes since this timestamp
            content_types: Filter by content types

        Returns:
            List of new or updated content
        """
        params = {
            "libraryId": self.library_id,
        }

        if since:
            params["since"] = since.isoformat()

        if content_types:
            hoopla_kinds = []
            for ct in content_types:
                for hoopla_kind, std_type in self.CONTENT_TYPE_MAP.items():
                    if std_type == ct:
                        hoopla_kinds.append(hoopla_kind)
            if hoopla_kinds:
                params["kind"] = ",".join(hoopla_kinds)

        try:
            all_items = []
            page = 1
            while True:
                params["page"] = page
                params["limit"] = 100

                response = await self._make_request("GET", "/api/v1/titles/catalog", params=params)

                titles = response.get("titles", [])
                if not titles:
                    break

                for item in titles:
                    content = self._parse_content_item(item)
                    if content:
                        all_items.append(content)

                if len(titles) < 100:
                    break

                page += 1

            return all_items

        except StreamingClientError:
            raise
        except Exception as e:
            logger.error(f"Error syncing Hoopla catalog: {e}")
            return []
