"""
OverDrive/Libby API Integration Service.

This service provides integration with OverDrive's Marketplace API for:
- Catalog search and discovery
- Availability checking (copies owned, available, waitlist)
- Patron authentication via library card
- Checkout/return operations
- Hold management
- Circulation statistics

OverDrive API Documentation: https://developer.overdrive.com/apis
"""
import asyncio
import base64
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class OverDriveError(Exception):
    """Base exception for OverDrive API errors."""

    def __init__(self, message: str, status_code: int | None = None, error_code: str | None = None):
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        super().__init__(message)


class OverDriveAuthError(OverDriveError):
    """Authentication or authorization error."""
    pass


class OverDriveNotFoundError(OverDriveError):
    """Resource not found."""
    pass


class OverDriveRateLimitError(OverDriveError):
    """Rate limit exceeded."""
    pass


class OverDriveService:
    """
    OverDrive Marketplace API client.

    Handles OAuth2 authentication and provides methods for all
    OverDrive operations including search, availability, checkout, and holds.

    Usage:
        service = OverDriveService()
        # Library-level operations (search, availability)
        results = await service.search_catalog("harry potter")

        # Patron-level operations require patron authentication
        patron_token = await service.authenticate_patron(barcode, pin)
        checkouts = await service.get_patron_checkouts(patron_token)
    """

    TIMEOUT = 15.0
    MAX_RETRIES = 3
    RETRY_DELAY = 1.0

    def __init__(self):
        """Initialize OverDrive service with configuration."""
        self.client_key = settings.overdrive_client_key
        self.client_secret = settings.overdrive_client_secret
        self.library_id = settings.overdrive_library_id
        self.website_id = settings.overdrive_website_id
        self.ils_name = settings.overdrive_ils_name
        self.api_base = settings.overdrive_api_base
        self.auth_base = settings.overdrive_auth_base
        self.patron_auth_base = settings.overdrive_patron_auth_base
        self.enabled = settings.overdrive_enabled

        # Token cache
        self._library_token: str | None = None
        self._library_token_expires: datetime | None = None

    @property
    def is_configured(self) -> bool:
        """Check if OverDrive integration is properly configured."""
        return bool(
            self.enabled
            and self.client_key
            and self.client_secret
            and self.library_id
        )

    def _get_basic_auth_header(self) -> str:
        """Generate Basic Auth header for OAuth2 client credentials."""
        credentials = f"{self.client_key}:{self.client_secret}"
        encoded = base64.b64encode(credentials.encode()).decode()
        return f"Basic {encoded}"

    async def _get_library_token(self) -> str:
        """
        Get or refresh library-level OAuth2 access token.

        Uses client credentials grant for library-level API access.
        Tokens are cached until expiry.
        """
        now = datetime.now(timezone.utc)

        # Return cached token if still valid
        if self._library_token and self._library_token_expires:
            if now < self._library_token_expires - timedelta(minutes=5):
                return self._library_token

        url = f"{self.auth_base}/token"
        headers = {
            "Authorization": self._get_basic_auth_header(),
            "Content-Type": "application/x-www-form-urlencoded",
        }
        data = {"grant_type": "client_credentials"}

        async with httpx.AsyncClient(timeout=self.TIMEOUT) as client:
            response = await client.post(url, headers=headers, data=data)

            if response.status_code != 200:
                logger.error(f"OverDrive library auth failed: {response.status_code}")
                raise OverDriveAuthError(
                    "Failed to authenticate with OverDrive",
                    status_code=response.status_code,
                )

            token_data = response.json()
            self._library_token = token_data["access_token"]
            expires_in = token_data.get("expires_in", 3600)
            self._library_token_expires = now + timedelta(seconds=expires_in)

            return self._library_token

    async def authenticate_patron(
        self, library_card_number: str, pin: str | None = None
    ) -> dict[str, Any]:
        """
        Authenticate a patron with their library card.

        Args:
            library_card_number: Patron's library card/barcode
            pin: Optional PIN (may be required depending on library config)

        Returns:
            Dict containing:
                - access_token: Patron-level access token
                - token_type: Bearer
                - expires_in: Token lifetime in seconds
                - scope: Granted scopes

        Raises:
            OverDriveAuthError: If authentication fails
        """
        if not self.is_configured:
            raise OverDriveError("OverDrive integration not configured")

        url = f"{self.patron_auth_base}/patrontoken"
        headers = {
            "Authorization": self._get_basic_auth_header(),
            "Content-Type": "application/x-www-form-urlencoded",
        }
        data = {
            "grant_type": "password",
            "username": library_card_number,
            "scope": f"websiteid:{self.website_id} authorizationname:{self.ils_name}",
        }
        if pin:
            data["password"] = pin

        async with httpx.AsyncClient(timeout=self.TIMEOUT) as client:
            response = await client.post(url, headers=headers, data=data)

            if response.status_code == 401:
                raise OverDriveAuthError(
                    "Invalid library card or PIN",
                    status_code=401,
                    error_code="invalid_credentials",
                )
            elif response.status_code != 200:
                logger.error(f"OverDrive patron auth failed: {response.text}")
                raise OverDriveAuthError(
                    "Failed to authenticate patron",
                    status_code=response.status_code,
                )

            return response.json()

    async def _request(
        self,
        method: str,
        url: str,
        token: str | None = None,
        params: dict | None = None,
        json_data: dict | None = None,
        use_library_token: bool = True,
    ) -> dict[str, Any]:
        """
        Make an authenticated request to OverDrive API.

        Args:
            method: HTTP method (GET, POST, PUT, DELETE)
            url: Full URL or path relative to api_base
            token: Optional patron token (overrides library token)
            params: Query parameters
            json_data: JSON body data
            use_library_token: Use library token if no patron token provided

        Returns:
            Parsed JSON response

        Raises:
            OverDriveError: On API errors
        """
        if not url.startswith("http"):
            url = f"{self.api_base}{url}"

        # Get appropriate token
        if token:
            auth_token = token
        elif use_library_token:
            auth_token = await self._get_library_token()
        else:
            raise OverDriveError("Authentication token required")

        headers = {
            "Authorization": f"Bearer {auth_token}",
            "Content-Type": "application/json",
            "User-Agent": "LSCLibrary/1.0",
        }

        for attempt in range(self.MAX_RETRIES):
            try:
                async with httpx.AsyncClient(timeout=self.TIMEOUT) as client:
                    response = await client.request(
                        method,
                        url,
                        headers=headers,
                        params=params,
                        json=json_data,
                    )

                    if response.status_code == 200:
                        return response.json()
                    elif response.status_code == 201:
                        return response.json()
                    elif response.status_code == 204:
                        return {}
                    elif response.status_code == 401:
                        # Token may have expired, clear cache and retry
                        self._library_token = None
                        self._library_token_expires = None
                        if attempt < self.MAX_RETRIES - 1:
                            auth_token = await self._get_library_token()
                            headers["Authorization"] = f"Bearer {auth_token}"
                            continue
                        raise OverDriveAuthError(
                            "Authentication failed",
                            status_code=401,
                        )
                    elif response.status_code == 404:
                        raise OverDriveNotFoundError(
                            "Resource not found",
                            status_code=404,
                        )
                    elif response.status_code == 429:
                        if attempt < self.MAX_RETRIES - 1:
                            await asyncio.sleep(self.RETRY_DELAY * (attempt + 1))
                            continue
                        raise OverDriveRateLimitError(
                            "Rate limit exceeded",
                            status_code=429,
                        )
                    else:
                        error_body = response.text
                        logger.error(f"OverDrive API error: {response.status_code} - {error_body}")
                        raise OverDriveError(
                            f"API error: {error_body}",
                            status_code=response.status_code,
                        )

            except httpx.TimeoutException:
                if attempt < self.MAX_RETRIES - 1:
                    await asyncio.sleep(self.RETRY_DELAY)
                    continue
                logger.warning(f"OverDrive API timeout after {self.MAX_RETRIES} attempts")
                raise OverDriveError("Request timeout")

            except httpx.RequestError as e:
                if attempt < self.MAX_RETRIES - 1:
                    await asyncio.sleep(self.RETRY_DELAY)
                    continue
                logger.error(f"OverDrive request error: {e}")
                raise OverDriveError(f"Request failed: {e}")

        raise OverDriveError("Max retries exceeded")

    # =========================================================================
    # Catalog Search and Discovery
    # =========================================================================

    async def search_catalog(
        self,
        query: str,
        limit: int = 25,
        offset: int = 0,
        format_type: str | None = None,
        sort: str = "relevance",
    ) -> dict[str, Any]:
        """
        Search the OverDrive catalog for the library's collection.

        Args:
            query: Search query (title, author, keyword)
            limit: Results per page (max 300)
            offset: Pagination offset
            format_type: Filter by format (ebook-epub-adobe, audiobook-mp3, etc.)
            sort: Sort order (relevance, popularity, dateAdded, title, author)

        Returns:
            Dict containing:
                - totalItems: Total matching items
                - products: List of product objects
                - links: Pagination links
        """
        if not self.is_configured:
            return {"totalItems": 0, "products": []}

        params = {
            "q": query,
            "limit": min(limit, 300),
            "offset": offset,
            "sort": sort,
        }
        if format_type:
            params["formats"] = format_type

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/search",
                params=params,
            )
        except OverDriveError as e:
            logger.error(f"OverDrive search failed: {e}")
            return {"totalItems": 0, "products": []}

    async def get_product_details(self, product_id: str) -> dict[str, Any] | None:
        """
        Get detailed information about a specific product.

        Args:
            product_id: OverDrive product/reserve ID

        Returns:
            Product details including metadata, formats, and availability
        """
        if not self.is_configured:
            return None

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/media/{product_id}",
            )
        except OverDriveNotFoundError:
            return None
        except OverDriveError as e:
            logger.error(f"Failed to get product details: {e}")
            return None

    async def get_availability(self, product_id: str) -> dict[str, Any] | None:
        """
        Get real-time availability for a product.

        Args:
            product_id: OverDrive product/reserve ID

        Returns:
            Dict containing:
                - copiesOwned: Total copies library owns
                - copiesAvailable: Currently available copies
                - numberOfHolds: Number of patrons on waitlist
                - estimatedWaitDays: Estimated wait time in days
        """
        if not self.is_configured:
            return None

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/media/{product_id}/availability",
            )
        except OverDriveNotFoundError:
            return None
        except OverDriveError as e:
            logger.error(f"Failed to get availability: {e}")
            return None

    async def get_bulk_availability(
        self, product_ids: list[str]
    ) -> dict[str, dict[str, Any]]:
        """
        Get availability for multiple products in one request.

        Args:
            product_ids: List of OverDrive product IDs

        Returns:
            Dict mapping product_id to availability data
        """
        if not self.is_configured or not product_ids:
            return {}

        try:
            # OverDrive supports bulk availability via comma-separated IDs
            ids_param = ",".join(product_ids[:100])  # Max 100 per request
            result = await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/availability",
                params={"products": ids_param},
            )

            # Map results by product ID
            availability_map = {}
            for item in result.get("availability", []):
                pid = item.get("id") or item.get("reserveId")
                if pid:
                    availability_map[pid] = item

            return availability_map

        except OverDriveError as e:
            logger.error(f"Failed to get bulk availability: {e}")
            return {}

    # =========================================================================
    # Patron Checkouts
    # =========================================================================

    async def get_patron_checkouts(self, patron_token: str) -> list[dict[str, Any]]:
        """
        Get a patron's current OverDrive checkouts.

        Args:
            patron_token: Patron OAuth2 access token

        Returns:
            List of checkout objects with loan details
        """
        try:
            result = await self._request(
                "GET",
                f"/v1/patrons/me/checkouts",
                token=patron_token,
                use_library_token=False,
            )
            return result.get("checkouts", [])
        except OverDriveError as e:
            logger.error(f"Failed to get patron checkouts: {e}")
            return []

    async def checkout_title(
        self,
        patron_token: str,
        product_id: str,
        format_type: str = "ebook-epub-adobe",
        lending_period_days: int | None = None,
    ) -> dict[str, Any]:
        """
        Checkout a title for a patron.

        Args:
            patron_token: Patron OAuth2 access token
            product_id: OverDrive product/reserve ID
            format_type: Desired format (ebook-epub-adobe, audiobook-mp3, etc.)
            lending_period_days: Override default lending period (7, 14, or 21)

        Returns:
            Checkout confirmation with download links

        Raises:
            OverDriveError: If checkout fails (not available, limit reached, etc.)
        """
        json_data = {
            "reserveId": product_id,
            "fields": [
                {"name": "format", "value": format_type},
            ],
        }

        if lending_period_days:
            json_data["fields"].append(
                {"name": "lendingPeriod", "value": str(lending_period_days)}
            )

        return await self._request(
            "POST",
            "/v1/patrons/me/checkouts",
            token=patron_token,
            json_data=json_data,
            use_library_token=False,
        )

    async def return_title(self, patron_token: str, checkout_id: str) -> bool:
        """
        Return a checked out title early.

        Args:
            patron_token: Patron OAuth2 access token
            checkout_id: OverDrive checkout ID (from checkouts list)

        Returns:
            True if return was successful
        """
        try:
            await self._request(
                "DELETE",
                f"/v1/patrons/me/checkouts/{checkout_id}",
                token=patron_token,
                use_library_token=False,
            )
            return True
        except OverDriveError as e:
            logger.error(f"Failed to return title: {e}")
            return False

    async def get_download_link(
        self,
        patron_token: str,
        checkout_id: str,
        format_type: str,
    ) -> str | None:
        """
        Get download/streaming link for a checkout.

        Args:
            patron_token: Patron OAuth2 access token
            checkout_id: OverDrive checkout ID
            format_type: Format to download

        Returns:
            Download URL or None if not available
        """
        try:
            result = await self._request(
                "GET",
                f"/v1/patrons/me/checkouts/{checkout_id}/formats/{format_type}/downloadlink",
                token=patron_token,
                use_library_token=False,
            )
            return result.get("downloadLink")
        except OverDriveError as e:
            logger.error(f"Failed to get download link: {e}")
            return None

    # =========================================================================
    # Patron Holds
    # =========================================================================

    async def get_patron_holds(self, patron_token: str) -> list[dict[str, Any]]:
        """
        Get a patron's current OverDrive holds.

        Args:
            patron_token: Patron OAuth2 access token

        Returns:
            List of hold objects with position and wait estimate
        """
        try:
            result = await self._request(
                "GET",
                "/v1/patrons/me/holds",
                token=patron_token,
                use_library_token=False,
            )
            return result.get("holds", [])
        except OverDriveError as e:
            logger.error(f"Failed to get patron holds: {e}")
            return []

    async def place_hold(
        self,
        patron_token: str,
        product_id: str,
        email_address: str,
    ) -> dict[str, Any]:
        """
        Place a hold on a title for a patron.

        Args:
            patron_token: Patron OAuth2 access token
            product_id: OverDrive product/reserve ID
            email_address: Email for hold notification

        Returns:
            Hold confirmation with position

        Raises:
            OverDriveError: If hold fails
        """
        json_data = {
            "reserveId": product_id,
            "emailAddress": email_address,
        }

        return await self._request(
            "POST",
            "/v1/patrons/me/holds",
            token=patron_token,
            json_data=json_data,
            use_library_token=False,
        )

    async def cancel_hold(self, patron_token: str, hold_id: str) -> bool:
        """
        Cancel a hold.

        Args:
            patron_token: Patron OAuth2 access token
            hold_id: OverDrive hold ID

        Returns:
            True if cancellation was successful
        """
        try:
            await self._request(
                "DELETE",
                f"/v1/patrons/me/holds/{hold_id}",
                token=patron_token,
                use_library_token=False,
            )
            return True
        except OverDriveError as e:
            logger.error(f"Failed to cancel hold: {e}")
            return False

    async def suspend_hold(
        self,
        patron_token: str,
        hold_id: str,
        suspend_until: datetime,
    ) -> dict[str, Any]:
        """
        Suspend a hold until a specific date.

        Args:
            patron_token: Patron OAuth2 access token
            hold_id: OverDrive hold ID
            suspend_until: Date to reactivate hold

        Returns:
            Updated hold object
        """
        json_data = {
            "suspensionType": "date",
            "emailAddress": None,  # Will use existing
            "suspensionDate": suspend_until.strftime("%Y-%m-%dT%H:%M:%SZ"),
        }

        return await self._request(
            "PUT",
            f"/v1/patrons/me/holds/{hold_id}/suspension",
            token=patron_token,
            json_data=json_data,
            use_library_token=False,
        )

    # =========================================================================
    # Patron Information
    # =========================================================================

    async def get_patron_info(self, patron_token: str) -> dict[str, Any]:
        """
        Get patron account information.

        Args:
            patron_token: Patron OAuth2 access token

        Returns:
            Patron info including limits and preferences
        """
        try:
            return await self._request(
                "GET",
                "/v1/patrons/me",
                token=patron_token,
                use_library_token=False,
            )
        except OverDriveError as e:
            logger.error(f"Failed to get patron info: {e}")
            return {}

    async def validate_patron(
        self, library_card_number: str, pin: str | None = None
    ) -> bool:
        """
        Validate a patron's library card credentials.

        Args:
            library_card_number: Library card/barcode
            pin: Optional PIN

        Returns:
            True if credentials are valid
        """
        try:
            await self.authenticate_patron(library_card_number, pin)
            return True
        except OverDriveAuthError:
            return False

    # =========================================================================
    # Library Statistics and Collection Management
    # =========================================================================

    async def get_library_info(self) -> dict[str, Any]:
        """
        Get library account information.

        Returns:
            Library info including name, website, and available formats
        """
        if not self.is_configured:
            return {}

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}",
            )
        except OverDriveError as e:
            logger.error(f"Failed to get library info: {e}")
            return {}

    async def get_collection_products(
        self,
        limit: int = 100,
        offset: int = 0,
        sort: str = "dateAdded",
        order: str = "desc",
    ) -> dict[str, Any]:
        """
        Get products in the library's collection.

        Args:
            limit: Results per page (max 300)
            offset: Pagination offset
            sort: Sort field (dateAdded, title, popularity)
            order: Sort order (asc, desc)

        Returns:
            Dict with totalItems and products list
        """
        if not self.is_configured:
            return {"totalItems": 0, "products": []}

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/media",
                params={
                    "limit": min(limit, 300),
                    "offset": offset,
                    "sort": sort,
                    "order": order,
                },
            )
        except OverDriveError as e:
            logger.error(f"Failed to get collection: {e}")
            return {"totalItems": 0, "products": []}

    async def get_advantage_accounts(self) -> list[dict[str, Any]]:
        """
        Get Advantage account info (consortium sharing).

        Returns:
            List of Advantage accounts the library participates in
        """
        if not self.is_configured:
            return []

        try:
            result = await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/advantageAccounts",
            )
            return result.get("advantageAccounts", [])
        except OverDriveError as e:
            logger.error(f"Failed to get Advantage accounts: {e}")
            return []

    # =========================================================================
    # Circulation Statistics
    # =========================================================================

    async def get_circulation_activity(
        self,
        start_date: datetime,
        end_date: datetime,
    ) -> dict[str, Any]:
        """
        Get circulation activity statistics.

        Args:
            start_date: Start of reporting period
            end_date: End of reporting period

        Returns:
            Dict with circulation statistics
        """
        if not self.is_configured:
            return {}

        try:
            return await self._request(
                "GET",
                f"/v1/libraries/{self.library_id}/circulation",
                params={
                    "startDate": start_date.strftime("%Y-%m-%d"),
                    "endDate": end_date.strftime("%Y-%m-%d"),
                },
            )
        except OverDriveError as e:
            logger.error(f"Failed to get circulation activity: {e}")
            return {}


# Singleton instance
_overdrive_service: OverDriveService | None = None


def get_overdrive_service() -> OverDriveService:
    """Get singleton OverDrive service instance."""
    global _overdrive_service
    if _overdrive_service is None:
        _overdrive_service = OverDriveService()
    return _overdrive_service
