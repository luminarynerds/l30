# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests for external services using comprehensive mocking.

These tests demonstrate proper use of external service mocks to ensure
tests don't make real network calls to OverDrive, Z3950, SIP2, or other
external APIs.

Key patterns:
1. Use fixture injection for automatic mock setup
2. Mock httpx at the service level for transparent mocking
3. Return realistic mock responses matching actual API structure
4. Test error handling and timeout scenarios
5. Verify mock was called with correct parameters
"""

import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch, ANY
from httpx import AsyncClient

from app.services.overdrive_service import OverDriveService, OverDriveError, OverDriveAuthError
from app.services.z3950_service import Z3950Service


@pytest.mark.integration
@pytest.mark.asyncio
class TestOverDriveIntegrationWithMocks:
    """Test OverDrive integration with mocked HTTP responses."""

    async def test_search_catalog_with_realistic_mock(self, mock_overdrive_httpx):
        """
        Test catalog search returns properly formatted results.

        This test uses the mock_overdrive_httpx fixture which intercepts
        all httpx.AsyncClient calls and returns realistic mock responses.
        """
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # Make search request - uses mocked httpx
        result = await service.search_catalog("harry potter")

        # Verify structure matches real API
        assert "totalItems" in result
        assert "products" in result
        assert result["totalItems"] > 0
        assert len(result["products"]) > 0

        # Verify product structure
        product = result["products"][0]
        assert "id" in product
        assert "title" in product
        assert "primaryCreator" in product
        assert "formats" in product

    async def test_get_availability_returns_mock_data(self, mock_overdrive_httpx):
        """Test availability endpoint returns properly structured data."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # Get availability
        result = await service.get_availability("product-123")

        # Verify structure
        assert result is not None
        assert "copiesOwned" in result
        assert "copiesAvailable" in result
        assert "numberOfHolds" in result
        assert "estimatedWaitDays" in result
        assert isinstance(result["copiesAvailable"], int)

    async def test_patron_authentication_with_mock(self, mock_overdrive_httpx):
        """Test patron authentication flow with mocked responses."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"
        service.website_id = "website123"
        service.ils_name = "LSC"

        # Authenticate patron
        result = await service.authenticate_patron("12345", "1234")

        # Verify response structure
        assert "access_token" in result
        assert "token_type" in result
        assert result["token_type"] == "Bearer"

    async def test_checkout_with_mock_response(self, mock_overdrive_httpx):
        """Test checkout operation with mocked response."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # First auth a patron
        auth_result = await service.authenticate_patron("12345", "1234")
        patron_token = auth_result["access_token"]

        # Perform checkout
        result = await service.checkout_title(
            patron_token,
            "product-123",
            format_type="ebook-epub-adobe"
        )

        # Verify checkout response
        assert "id" in result
        assert "reserveId" in result
        assert "dueDate" in result
        assert "formatId" in result

    async def test_get_patron_checkouts_with_mock(self, mock_overdrive_httpx):
        """Test retrieving patron checkouts with mocked data."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # Auth patron
        auth_result = await service.authenticate_patron("12345", "1234")
        patron_token = auth_result["access_token"]

        # Get checkouts
        checkouts = await service.get_patron_checkouts(patron_token)

        # Verify response structure
        assert isinstance(checkouts, list)
        assert len(checkouts) > 0
        checkout = checkouts[0]
        assert "id" in checkout
        assert "title" in checkout
        assert "dueDate" in checkout

    async def test_get_patron_holds_with_mock(self, mock_overdrive_httpx):
        """Test retrieving patron holds with mocked data."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # Auth patron
        auth_result = await service.authenticate_patron("12345", "1234")
        patron_token = auth_result["access_token"]

        # Get holds
        holds = await service.get_patron_holds(patron_token)

        # Verify response structure
        assert isinstance(holds, list)
        if holds:
            hold = holds[0]
            assert "id" in hold
            assert "reserveId" in hold
            assert "position" in hold

    async def test_place_hold_with_mock(self, mock_overdrive_httpx):
        """Test placing a hold with mocked response."""
        service = OverDriveService()
        service.enabled = True
        service.client_key = "test_key"
        service.client_secret = "test_secret"
        service.library_id = "lib123"

        # Auth patron
        auth_result = await service.authenticate_patron("12345", "1234")
        patron_token = auth_result["access_token"]

        # Place hold
        result = await service.place_hold(
            patron_token,
            "product-123",
            "patron@example.com"
        )

        # Verify hold response
        assert "id" in result
        assert "reserveId" in result
        assert "position" in result


@pytest.mark.integration
@pytest.mark.asyncio
class TestZ3950IntegrationWithMocks:
    """Test Z3950 copy cataloging with mocked responses."""

    async def test_search_by_isbn_with_mock(self, mock_z3950_service):
        """Test Z3950 ISBN search with mocked MARC records."""
        # Import here to use mocked service
        from app.services.z3950_service import get_z3950_service

        # The mock is already in place, just use it
        service = Z3950Service()
        service.search_by_isbn = mock_z3950_service.search_by_isbn

        result = await service.search_by_isbn("9780743273565")

        assert isinstance(result, list)
        assert len(result) > 0
        record = result[0]
        assert "title" in record
        assert "isbn" in record

    async def test_search_by_title_with_mock(self, mock_z3950_service):
        """Test Z3950 title search with mocked results."""
        service = Z3950Service()
        service.search_by_title = mock_z3950_service.search_by_title

        results = await service.search_by_title("The Great Gatsby")

        assert isinstance(results, list)
        assert len(results) > 0
        record = results[0]
        assert record["title"] == "The Great Gatsby"

    async def test_search_by_author_with_mock(self, mock_z3950_service):
        """Test Z3950 author search with mocked results."""
        service = Z3950Service()
        service.search_by_author = mock_z3950_service.search_by_author

        results = await service.search_by_author("Smith, John")

        assert isinstance(results, list)
        assert len(results) > 0


@pytest.mark.integration
@pytest.mark.asyncio
class TestSIP2IntegrationWithMocks:
    """Test SIP2 protocol with mocked message handlers."""

    async def test_patron_status_message_with_mock(self, mock_sip2_service, test_db):
        """Test SIP2 patron status request/response."""
        from app.services.sip2.messages import format_sip2_date
        from app.services.sip2.service import SIP2Service, SIP2Session

        service = SIP2Service()
        service.handle_message = mock_sip2_service

        session = SIP2Session(
            session_id="test-123",
            terminal_id="kiosk-1",
            institution_id="LSC",
            authenticated=True,
        )

        # Create patron status message
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"23001{trans_date}AOLSC|AA12345|"

        # Send message
        response = await service.handle_message(message, session, test_db)

        # Verify response format
        assert response.startswith("24")  # Patron status response
        assert "AA12345|" in response
        assert "BL" in response  # Valid patron flag

    async def test_checkout_message_with_mock(self, mock_sip2_service, test_db):
        """Test SIP2 checkout request/response."""
        from app.services.sip2.messages import format_sip2_date
        from app.services.sip2.service import SIP2Service, SIP2Session

        service = SIP2Service()
        service.handle_message = mock_sip2_service

        session = SIP2Session(
            session_id="test-123",
            terminal_id="kiosk-1",
            institution_id="LSC",
            authenticated=True,
        )

        # Create checkout message
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = f"11YN{trans_date}{due_date}AOLSC|AA12345|AB67890|"

        # Send message
        response = await service.handle_message(message, session, test_db)

        # Verify response format
        assert response.startswith("12")  # Checkout response
        assert "AB67890|" in response

    async def test_checkin_message_with_mock(self, mock_sip2_service, test_db):
        """Test SIP2 checkin request/response."""
        from app.services.sip2.messages import format_sip2_date
        from app.services.sip2.service import SIP2Service, SIP2Session

        service = SIP2Service()
        service.handle_message = mock_sip2_service

        session = SIP2Session(
            session_id="test-123",
            terminal_id="kiosk-1",
            institution_id="LSC",
            authenticated=True,
        )

        # Create checkin message
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        return_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"09N{trans_date}{return_date}APcirc_desk|AOLSC|AB67890|"

        # Send message
        response = await service.handle_message(message, session, test_db)

        # Verify response format
        assert response.startswith("10")  # Checkin response
        assert "AB67890|" in response


@pytest.mark.integration
@pytest.mark.asyncio
class TestEmailServiceWithMocks:
    """Test email service with mocked sending."""

    async def test_email_sends_without_real_smtp(self, mock_email_service):
        """Test email can be sent without actual SMTP connection."""
        from app.core.email import send_email

        success = await send_email(
            to="patron@example.com",
            subject="Circulation Notice",
            html_content="<p>Your item is due tomorrow</p>",
            text_content="Your item is due tomorrow"
        )

        assert success is True
        # Verify email was captured
        assert len(mock_email_service.sent_emails) > 0
        email = mock_email_service.sent_emails[0]
        assert email["to"] == "patron@example.com"
        assert email["subject"] == "Circulation Notice"

    async def test_multiple_emails_tracked(self, mock_email_service):
        """Test that multiple emails are tracked correctly."""
        from app.core.email import send_email

        # Send multiple emails
        for i in range(3):
            await send_email(
                to=f"patron{i}@example.com",
                subject=f"Notice {i}",
                html_content=f"<p>Message {i}</p>"
            )

        # Verify all were captured
        assert len(mock_email_service.sent_emails) == 3


@pytest.mark.integration
@pytest.mark.asyncio
class TestCompositeExternalServicesMock:
    """Test using mock_all_external_services fixture for full integration."""

    async def test_all_services_mocked_together(
        self,
        mock_all_external_services,
        test_db
    ):
        """
        Test that all external services can be mocked simultaneously.

        Demonstrates using the composite fixture for tests that interact
        with multiple external systems.
        """
        # Access individual mocks
        _ = mock_all_external_services["overdrive"]
        _ = mock_all_external_services["z3950"]
        _ = mock_all_external_services["sip2"]
        email = mock_all_external_services["email"]
        sms = mock_all_external_services["sms"]

        # OverDrive operations
        service = OverDriveService()
        service.enabled = True
        service.client_key = "key"
        service.client_secret = "secret"
        service.library_id = "lib123"

        search_result = await service.search_catalog("test")
        assert search_result["totalItems"] > 0

        # Email notifications
        await email("patron@example.com", "Book Available", "<p>Your hold is ready</p>")
        assert len(email.sent_emails) > 0

        # SMS
        await sms("5551234567", "Your hold is ready for pickup")
        assert len(sms.sent_messages) > 0
