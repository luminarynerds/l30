"""
Comprehensive mocking fixtures for external library services.

This module provides pytest fixtures that mock HTTP interactions with:
- OverDrive API (catalog search, patron checkouts, holds)
- Z3950/MARC copy cataloging services
- SIP2 protocol for automated materials handling
- Email services and other external APIs

Each fixture intercepts httpx calls and returns realistic mock responses.
"""

import json
import base64
import pytest
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, Optional
from unittest.mock import AsyncMock, MagicMock, patch
from decimal import Decimal


# =============================================================================
# OverDrive API Mocks
# =============================================================================

class MockOverDriveResponses:
    """Mock responses for OverDrive API calls."""

    @staticmethod
    def library_token_response() -> Dict[str, Any]:
        """Mock OAuth2 token response from OverDrive auth."""
        return {
            "access_token": "mock_library_token_xyz123",
            "token_type": "Bearer",
            "expires_in": 3600,
            "scope": "library",
        }

    @staticmethod
    def patron_token_response() -> Dict[str, Any]:
        """Mock patron authentication token response."""
        return {
            "access_token": "mock_patron_token_abc456",
            "token_type": "Bearer",
            "expires_in": 3600,
            "scope": "websiteid:12345 authorizationname:LSC",
        }

    @staticmethod
    def search_results(query: str, limit: int = 25) -> Dict[str, Any]:
        """Mock search results from OverDrive catalog."""
        return {
            "totalItems": 3,
            "links": {"self": f"/v1/libraries/lib123/search?q={query}"},
            "products": [
                {
                    "id": "prod-001",
                    "reserveId": "res-001",
                    "title": f"Search Result 1 matching '{query}'",
                    "primaryCreator": {"name": "Author One", "role": "author"},
                    "mediaType": "eBook",
                    "formats": [
                        {"id": "ebook-epub-adobe", "name": "EPUB eBook (Adobe)"},
                        {"id": "ebook-epub-open", "name": "EPUB eBook (Open)"},
                    ],
                    "subjects": ["Fiction", "Adventure"],
                    "description": "First search result description",
                },
                {
                    "id": "prod-002",
                    "reserveId": "res-002",
                    "title": f"Another Result for '{query}'",
                    "primaryCreator": {"name": "Author Two", "role": "author"},
                    "mediaType": "AudioBook",
                    "formats": [
                        {"id": "audiobook-mp3", "name": "MP3 Audiobook"},
                    ],
                    "subjects": ["Mystery", "Fiction"],
                    "description": "Second search result description",
                },
                {
                    "id": "prod-003",
                    "reserveId": "res-003",
                    "title": f"Third match for '{query}'",
                    "primaryCreator": {"name": "Author Three", "role": "author"},
                    "mediaType": "Magazine",
                    "formats": [
                        {"id": "magazine-pdf", "name": "PDF Magazine"},
                    ],
                    "subjects": ["Non-Fiction"],
                    "description": "Third search result",
                },
            ],
        }

    @staticmethod
    def product_availability(product_id: str) -> Dict[str, Any]:
        """Mock product availability response."""
        return {
            "id": product_id,
            "copiesOwned": 10,
            "copiesAvailable": 3,
            "numberOfHolds": 2,
            "estimatedWaitDays": 7,
        }

    @staticmethod
    def patron_checkouts() -> Dict[str, Any]:
        """Mock patron checkouts list."""
        return {
            "checkouts": [
                {
                    "id": "checkout-001",
                    "reserveId": "res-001",
                    "title": "Currently Checked Out Book 1",
                    "isFormatLockedIn": False,
                    "formatId": "ebook-epub-adobe",
                    "dueDate": (datetime.now(timezone.utc) + timedelta(days=14)).isoformat(),
                    "actions": ["return"],
                },
                {
                    "id": "checkout-002",
                    "reserveId": "res-002",
                    "title": "Currently Checked Out Audiobook",
                    "isFormatLockedIn": True,
                    "formatId": "audiobook-mp3",
                    "dueDate": (datetime.now(timezone.utc) + timedelta(days=21)).isoformat(),
                    "actions": ["return"],
                },
            ],
        }

    @staticmethod
    def patron_holds() -> Dict[str, Any]:
        """Mock patron holds list."""
        return {
            "holds": [
                {
                    "id": "hold-001",
                    "reserveId": "res-003",
                    "title": "Book on Hold",
                    "position": 2,
                    "actions": ["cancel", "suspend"],
                },
            ],
        }

    @staticmethod
    def checkout_response() -> Dict[str, Any]:
        """Mock successful checkout response."""
        return {
            "id": "new-checkout-123",
            "reserveId": "res-001",
            "title": "Just Checked Out Title",
            "formatId": "ebook-epub-adobe",
            "dueDate": (datetime.now(timezone.utc) + timedelta(days=21)).isoformat(),
            "actions": ["return"],
        }

    @staticmethod
    def hold_response() -> Dict[str, Any]:
        """Mock successful hold placement response."""
        return {
            "id": "new-hold-456",
            "reserveId": "res-001",
            "title": "Book Now on Hold",
            "position": 5,
            "actions": ["cancel"],
        }

    @staticmethod
    def library_info() -> Dict[str, Any]:
        """Mock library account information."""
        return {
            "id": "lib123",
            "name": "Test Library",
            "formats": [
                {"id": "ebook-epub-adobe", "name": "EPUB eBook (Adobe)"},
                {"id": "ebook-epub-open", "name": "EPUB eBook (Open)"},
                {"id": "audiobook-mp3", "name": "MP3 Audiobook"},
                {"id": "magazine-pdf", "name": "PDF Magazine"},
            ],
        }


@pytest.fixture
def mock_overdrive_httpx():
    """
    Mock httpx.AsyncClient for OverDrive API calls.

    Intercepts all HTTP requests to OverDrive endpoints and returns realistic
    mock responses based on the URL and method.
    """
    with patch("app.services.overdrive_service.httpx.AsyncClient") as mock_client_class:
        mock_instance = AsyncMock()
        mock_client_class.return_value.__aenter__.return_value = mock_instance
        mock_client_class.return_value.__aexit__.return_value = None

        async def mock_post(url: str, **kwargs) -> AsyncMock:
            """Mock POST requests (auth, checkout, holds)."""
            response = AsyncMock()

            # Token request
            if "/token" in url:
                response.status_code = 200
                response.json.return_value = MockOverDriveResponses.library_token_response()

            # Patron authentication
            elif "/patrontoken" in url:
                response.status_code = 200
                response.json.return_value = MockOverDriveResponses.patron_token_response()

            # Checkout
            elif "/checkouts" in url and "PATCH" not in str(kwargs.get("method", "")).upper():
                response.status_code = 201
                response.json.return_value = MockOverDriveResponses.checkout_response()

            # Hold placement
            elif "/holds" in url and "DELETE" not in str(kwargs.get("method", "")).upper():
                response.status_code = 201
                response.json.return_value = MockOverDriveResponses.hold_response()

            else:
                response.status_code = 200
                response.json.return_value = {}

            return response

        async def mock_get(url: str, **kwargs) -> AsyncMock:
            """Mock GET requests (search, availability, info)."""
            response = AsyncMock()
            response.status_code = 200

            # Search
            if "/search" in url:
                params = kwargs.get("params", {})
                query = params.get("q", "")
                response.json.return_value = MockOverDriveResponses.search_results(query)

            # Availability
            elif "/availability" in url:
                # Extract product ID from URL
                product_id = url.split("/")[-2] if "/availability" in url else "unknown"
                response.json.return_value = MockOverDriveResponses.product_availability(product_id)

            # Patron checkouts
            elif "/patrons/me/checkouts" in url:
                response.json.return_value = MockOverDriveResponses.patron_checkouts()

            # Patron holds
            elif "/patrons/me/holds" in url:
                response.json.return_value = MockOverDriveResponses.patron_holds()

            # Library info
            elif "/libraries/" in url and "/media" not in url:
                response.json.return_value = MockOverDriveResponses.library_info()

            # Generic response
            else:
                response.json.return_value = {}

            return response

        # Set up mock request method
        async def mock_request(method: str, url: str, **kwargs) -> AsyncMock:
            """Route requests to appropriate mock method."""
            if method.upper() == "GET":
                return await mock_get(url, **kwargs)
            elif method.upper() in ["POST", "PUT", "PATCH"]:
                return await mock_post(url, **kwargs)
            elif method.upper() == "DELETE":
                response = AsyncMock()
                response.status_code = 204
                response.json.return_value = {}
                return response
            return await mock_get(url, **kwargs)

        mock_instance.request = mock_request
        mock_instance.post = mock_post
        mock_instance.get = mock_get

        yield mock_instance


# =============================================================================
# Z3950 Service Mocks
# =============================================================================

class MockZ3950Responses:
    """Mock responses for Z3950 copy cataloging."""

    @staticmethod
    def marc_record_by_isbn(isbn: str) -> Dict[str, Any]:
        """Mock MARC record response from Z3950 search."""
        return {
            "title": f"Book with ISBN {isbn}",
            "author": "Test Author",
            "isbn": isbn.replace("-", ""),
            "publisher": "Test Publisher",
            "publication_year": 2024,
            "call_number": "813.54 TEST",
            "dewey_decimal": "813.54",
            "subjects": ["Fiction", "Test Subject"],
        }


@pytest.fixture
def mock_z3950_service():
    """
    Mock Z3950 service for copy cataloging.

    Returns a fixture that patches the Z3950Service to return mock MARC records
    without attempting real network connections.
    """
    with patch("app.services.z3950_service.Z3950Service") as mock_service_class:
        mock_instance = AsyncMock()
        mock_service_class.return_value = mock_instance

        # Mock search methods
        async def mock_search_by_isbn(isbn: str, source: str = "loc", **kwargs):
            """Mock ISBN search."""
            return [MockZ3950Responses.marc_record_by_isbn(isbn)]

        async def mock_search_by_title(title: str, source: str = "loc", **kwargs):
            """Mock title search."""
            return [
                {
                    "title": title,
                    "author": "Test Author",
                    "isbn": "9780123456789",
                    "publisher": "Test Publisher",
                    "publication_year": 2024,
                }
            ]

        async def mock_search_by_author(author: str, source: str = "loc", **kwargs):
            """Mock author search."""
            return [
                {
                    "title": "Book by Author",
                    "author": author,
                    "isbn": "9780987654321",
                    "publisher": "Test Publisher",
                    "publication_year": 2024,
                }
            ]

        mock_instance.search_by_isbn = mock_search_by_isbn
        mock_instance.search_by_title = mock_search_by_title
        mock_instance.search_by_author = mock_search_by_author
        mock_instance.available = True
        mock_instance.is_configured = True
        mock_instance.get_available_sources = MagicMock(return_value=["loc", "oclc"])
        mock_instance.get_source_config = MagicMock(
            return_value={
                "name": "Library of Congress",
                "host": "lx2.loc.gov",
                "port": 210,
                "database": "VOYAGER",
            }
        )

        yield mock_instance


# =============================================================================
# SIP2 Service Mocks
# =============================================================================

class MockSIP2Responses:
    """Mock responses for SIP2 protocol messages."""

    @staticmethod
    def patron_status_response(patron_id: str, valid: bool = True) -> str:
        """Mock SIP2 patron status response."""
        status = "Y" if valid else "N"
        valid_msg = "BLY|" if valid else "BLN|"
        return f"24{status}          {valid_msg}AA{patron_id}|AEDoe, John|"

    @staticmethod
    def checkout_response(item_id: str, success: bool = True) -> str:
        """Mock SIP2 checkout response."""
        ok = "1" if success else "0"
        return f"12{ok}YN|AB{item_id}|AH20240229    235959|"

    @staticmethod
    def checkin_response(item_id: str, success: bool = True) -> str:
        """Mock SIP2 checkin response."""
        ok = "1" if success else "0"
        return f"10{ok}YN|AB{item_id}|"


@pytest.fixture
def mock_sip2_service():
    """
    Mock SIP2 service for materials handling.

    Returns a fixture that patches SIP2 message handling to return realistic
    mock responses without requiring actual SIP2 server.
    """
    with patch("app.services.sip2.service.SIP2Service.handle_message") as mock_handle:
        async def mock_message_handler(message: str, session, db):
            """Mock message handler."""
            # Parse message type (first 2 characters)
            msg_type = message[:2]

            if msg_type == "23":  # Patron status
                patron_id = "default_patron"
                if "AA" in message:
                    patron_id = message.split("AA")[1].split("|")[0]
                return MockSIP2Responses.patron_status_response(patron_id)

            elif msg_type == "11":  # Checkout
                item_id = "default_item"
                if "AB" in message:
                    item_id = message.split("AB")[1].split("|")[0]
                return MockSIP2Responses.checkout_response(item_id)

            elif msg_type == "09":  # Checkin
                item_id = "default_item"
                if "AB" in message:
                    item_id = message.split("AB")[1].split("|")[0]
                return MockSIP2Responses.checkin_response(item_id)

            elif msg_type == "99":  # SC Status
                return "98YYYYYYYYYNYNYNYNYNYNYNYNYNYNYNYNYNYNYNYNYNYY|AOLSC|"

            else:
                return "96AEERROR|"

        mock_handle.side_effect = mock_message_handler
        yield mock_handle


# =============================================================================
# Email Service Mocks
# =============================================================================

@pytest.fixture
def mock_email_service():
    """
    Mock email service to prevent real emails from being sent during tests.

    Captures email data that would be sent and stores it for verification.
    """
    sent_emails = []

    async def mock_send_email(
        to: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None,
        **kwargs
    ) -> bool:
        """Mock email sending."""
        sent_emails.append({
            "to": to,
            "subject": subject,
            "html_content": html_content,
            "text_content": text_content,
            "timestamp": datetime.now(timezone.utc),
        })
        return True

    with patch("app.core.email.send_email", side_effect=mock_send_email):
        # Expose sent_emails through the fixture for assertions
        mock_send_email.sent_emails = sent_emails
        yield mock_send_email


# =============================================================================
# SMS Service Mocks
# =============================================================================

@pytest.fixture
def mock_sms_service():
    """
    Mock SMS service to prevent real SMS messages during tests.
    """
    sent_messages = []

    async def mock_send_sms(phone: str, message: str, **kwargs) -> bool:
        """Mock SMS sending."""
        sent_messages.append({
            "phone": phone,
            "message": message,
            "timestamp": datetime.now(timezone.utc),
        })
        return True

    with patch("app.core.sms.send_sms", side_effect=mock_send_sms):
        mock_send_sms.sent_messages = sent_messages
        yield mock_send_sms


# =============================================================================
# Composite Fixture: All External Services
# =============================================================================

@pytest.fixture
def mock_all_external_services(
    mock_overdrive_httpx,
    mock_z3950_service,
    mock_sip2_service,
    mock_email_service,
    mock_sms_service,
):
    """
    Composite fixture that mocks all external services at once.

    Use this when a test needs to interact with multiple external services
    without making real network calls.
    """
    return {
        "overdrive": mock_overdrive_httpx,
        "z3950": mock_z3950_service,
        "sip2": mock_sip2_service,
        "email": mock_email_service,
        "sms": mock_sms_service,
    }
