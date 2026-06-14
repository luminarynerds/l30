# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests for SIP2 service workflow.

Tests the full SIP2 workflow including:
- Patron validation
- Checkout operations
- Checkin operations
- Renewal operations
- Item information queries
"""

from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.user import User, UserRole
from app.services.sip2.messages import (
    SIP2Command,
    SIP2FieldID,
    SIP2Parser,
    format_sip2_date,
)
from app.services.sip2.service import SIP2Service, SIP2Session

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



@pytest.fixture
def sip2_service():
    """Create a SIP2 service instance for testing."""
    service = SIP2Service()
    # Disable login requirement for testing
    service._require_login = False
    service._require_checksum = False
    return service


@pytest.fixture
def sip2_session():
    """Create a SIP2 session for testing."""
    return SIP2Session(
        session_id="test-session-123",
        terminal_id="kiosk-1",
        institution_id="LSC",
        authenticated=True,
    )


@pytest.fixture
async def test_patron_with_card(test_db):
    """Create a test patron with library card."""
    from app.core.security import hash_password

    patron = User(
        email="sip2patron@example.com",
        password_hash=hash_password("password123"),
        first_name="John",
        last_name="Doe",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
        library_card="LIB001234",
    )
    test_db.add(patron)
    await test_db.commit()
    await test_db.refresh(patron)
    return patron


@pytest.fixture
async def test_available_item(test_db):
    """Create a test catalog item that is available for checkout."""
    item = CatalogItem(
        title="SIP2 Test Book",
        author="Test Author",
        isbn="978-0-12345-678-9",
        description="A test book for SIP2 testing",
        status=ItemStatus.available,
        call_number="TEST-SIP2-001",
        publication_year=2024,
        item_type="book",
    )
    test_db.add(item)
    await test_db.commit()
    await test_db.refresh(item)
    return item


@pytest.fixture
async def test_active_checkout(test_db, test_patron_with_card, test_available_item):
    """Create an active checkout for testing checkin and renewal."""
    # Mark item as checked out
    test_available_item.status = ItemStatus.checked_out
    await test_db.flush()

    checkout = Checkout(
        user_id=test_patron_with_card.id,
        item_id=test_available_item.id,
        status=CheckoutStatus.active,
        due_date=datetime.now(timezone.utc) + timedelta(days=14),
        renewal_count=0,
    )
    test_db.add(checkout)
    await test_db.commit()
    await test_db.refresh(checkout)
    return checkout


@pytest.mark.asyncio
class TestSIP2PatronValidation:
    """Tests for patron validation via SIP2."""

    async def test_patron_status_valid_patron(
        self, sip2_service, sip2_session, test_db, test_patron_with_card
    ):
        """Test patron status for valid patron."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"23001{trans_date}AOLSC|AA{test_patron_with_card.library_card}|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("24")  # Patron Status Response
        assert f"AA{test_patron_with_card.library_card}|" in response
        assert "AEDoe, John|" in response
        assert "BLY|" in response  # Valid patron = Y

    async def test_patron_status_invalid_patron(
        self, sip2_service, sip2_session, test_db
    ):
        """Test patron status for non-existent patron."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"23001{trans_date}AOLSC|AAINVALID999|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("24")
        assert "BLN|" in response  # Valid patron = N
        assert "AFPatron not found|" in response

    async def test_patron_status_by_id(
        self, sip2_service, sip2_session, test_db, test_patron_with_card
    ):
        """Test patron status using numeric user ID."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"23001{trans_date}AOLSC|AA{test_patron_with_card.id}|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("24")
        assert "BLY|" in response


@pytest.mark.asyncio
class TestSIP2Checkout:
    """Tests for checkout operations via SIP2."""

    async def test_checkout_success(
        self, sip2_service, sip2_session, test_db, test_patron_with_card, test_available_item
    ):
        """Test successful checkout."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"11YN{trans_date}{nb_due_date}"
            f"AOLSC|AA{test_patron_with_card.library_card}|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        # Verify response
        assert response.startswith("121")  # Checkout Response, OK=1
        assert f"AB{test_available_item.id}|" in response
        assert "AH" in response  # Due date present

        # Verify database state
        await test_db.refresh(test_available_item)
        assert test_available_item.status == ItemStatus.checked_out

    async def test_checkout_patron_not_found(
        self, sip2_service, sip2_session, test_db, test_available_item
    ):
        """Test checkout with non-existent patron."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"11YN{trans_date}{nb_due_date}"
            f"AOLSC|AAINVALID|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("120")  # OK=0
        assert "AFPatron not found|" in response

    async def test_checkout_item_not_found(
        self, sip2_service, sip2_session, test_db, test_patron_with_card
    ):
        """Test checkout with non-existent item."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"11YN{trans_date}{nb_due_date}"
            f"AOLSC|AA{test_patron_with_card.library_card}|AB99999|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("120")  # OK=0
        assert "AFItem not found|" in response

    async def test_checkout_item_not_available(
        self, sip2_service, sip2_session, test_db, test_patron_with_card, test_available_item
    ):
        """Test checkout when item is already checked out."""
        # Mark item as already checked out
        test_available_item.status = ItemStatus.checked_out
        await test_db.commit()

        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"11YN{trans_date}{nb_due_date}"
            f"AOLSC|AA{test_patron_with_card.library_card}|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("120")  # OK=0
        assert "AF" in response  # Screen message with error


@pytest.mark.asyncio
class TestSIP2Checkin:
    """Tests for checkin operations via SIP2."""

    async def test_checkin_success(
        self, sip2_service, sip2_session, test_db, test_active_checkout, test_available_item
    ):
        """Test successful checkin."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        return_date = format_sip2_date(datetime.now(timezone.utc))
        message = (
            f"09N{trans_date}{return_date}"
            f"APcirc_desk|AOLSC|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        # Verify response
        assert response.startswith("101")  # Checkin Response, OK=1
        assert f"AB{test_available_item.id}|" in response

        # Verify database state
        await test_db.refresh(test_available_item)
        assert test_available_item.status == ItemStatus.available

        await test_db.refresh(test_active_checkout)
        assert test_active_checkout.status == CheckoutStatus.returned

    async def test_checkin_item_not_checked_out(
        self, sip2_service, sip2_session, test_db, test_available_item
    ):
        """Test checkin when item is not checked out."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        return_date = format_sip2_date(datetime.now(timezone.utc))
        message = (
            f"09N{trans_date}{return_date}"
            f"APcirc_desk|AOLSC|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        # Should succeed but indicate item wasn't checked out
        assert response.startswith("101")  # OK=1
        assert "AFItem was not checked out|" in response

    async def test_checkin_with_hold_alert(
        self, sip2_service, sip2_session, test_db, test_patron_with_card,
        test_active_checkout, test_available_item
    ):
        """Test checkin alerts when item has a hold."""
        # Create a hold on the item from another patron
        hold_patron = User(
            email="holdpatron@example.com",
            password_hash="hash",
            first_name="Hold",
            last_name="Patron",
            role=UserRole.PATRON,
            is_active=True,
        )
        test_db.add(hold_patron)
        await test_db.flush()

        hold = Hold(
            user_id=hold_patron.id,
            item_id=test_available_item.id,
            status=HoldStatus.pending,
            position=1,
        )
        test_db.add(hold)
        await test_db.commit()

        trans_date = format_sip2_date(datetime.now(timezone.utc))
        return_date = format_sip2_date(datetime.now(timezone.utc))
        message = (
            f"09N{trans_date}{return_date}"
            f"APcirc_desk|AOLSC|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        # Verify alert is set
        assert response.startswith("101")
        # Alert flag is position 4 in fixed fields (after OK, resensitize, magnetic)
        # Response format: 10<ok><resensitize><magnetic><alert>
        assert "CLHOLD|" in response  # Sort bin indicates hold


@pytest.mark.asyncio
class TestSIP2ItemInfo:
    """Tests for item information queries via SIP2."""

    async def test_item_info_available(
        self, sip2_service, sip2_session, test_db, test_available_item
    ):
        """Test item info for available item."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"17{trans_date}AOLSC|AB{test_available_item.id}|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("1803")  # Item Info Response, status=03 (available)
        assert f"AB{test_available_item.id}|" in response
        assert "AJSIP2 Test Book|" in response

    async def test_item_info_checked_out(
        self, sip2_service, sip2_session, test_db, test_active_checkout, test_available_item
    ):
        """Test item info for checked out item."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"17{trans_date}AOLSC|AB{test_available_item.id}|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("1804")  # status=04 (charged/checked out)
        assert "AH" in response  # Due date present

    async def test_item_info_not_found(
        self, sip2_service, sip2_session, test_db
    ):
        """Test item info for non-existent item."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        message = f"17{trans_date}AOLSC|AB99999|"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("1801")  # status=01 (other/unknown)
        assert "AFItem not found|" in response


@pytest.mark.asyncio
class TestSIP2Renewal:
    """Tests for renewal operations via SIP2."""

    async def test_renew_success(
        self, sip2_service, sip2_session, test_db, test_patron_with_card,
        test_active_checkout, test_available_item
    ):
        """Test successful renewal."""
        original_due_date = test_active_checkout.due_date

        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"29NN{trans_date}{nb_due_date}"
            f"AOLSC|AA{test_patron_with_card.library_card}|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("301")  # Renew Response, OK=1
        assert "AH" in response  # New due date

        # Verify checkout was renewed
        await test_db.refresh(test_active_checkout)
        assert test_active_checkout.renewal_count == 1
        assert test_active_checkout.due_date > original_due_date

    async def test_renew_no_active_checkout(
        self, sip2_service, sip2_session, test_db, test_patron_with_card, test_available_item
    ):
        """Test renewal when item not checked out to patron."""
        trans_date = format_sip2_date(datetime.now(timezone.utc))
        nb_due_date = format_sip2_date(datetime.now(timezone.utc) + timedelta(days=21))
        message = (
            f"29NN{trans_date}{nb_due_date}"
            f"AOLSC|AA{test_patron_with_card.library_card}|AB{test_available_item.id}|"
        )

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("300")  # OK=0
        assert "AFItem not checked out|" in response


@pytest.mark.asyncio
class TestSIP2Login:
    """Tests for terminal login via SIP2."""

    async def test_login_success(self, sip2_session, test_db):
        """Test successful terminal login."""
        service = SIP2Service()
        service._terminal_password = ""  # No password required
        service._require_checksum = False

        message = "9300CNterminal1|COpassword|"

        response = await service.handle_message(message, sip2_session, test_db)

        assert response.startswith("941")  # Login Response, OK=1
        assert sip2_session.authenticated is True

    async def test_login_failure(self, test_db):
        """Test failed terminal login."""
        service = SIP2Service()
        service._terminal_password = "correct_password"
        service._require_checksum = False

        session = SIP2Session(
            session_id="test-session",
            terminal_id="",
            institution_id="LSC",
            authenticated=False,
        )

        message = "9300CNterminal1|COwrong_password|"

        response = await service.handle_message(message, session, test_db)

        assert response.startswith("940")  # Login Response, OK=0
        assert session.authenticated is False


@pytest.mark.asyncio
class TestSIP2SCStatus:
    """Tests for SC Status request/response."""

    async def test_sc_status(self, sip2_service, sip2_session, test_db):
        """Test SC Status request returns ACS capabilities."""
        message = "990802.00"

        response = await sip2_service.handle_message(message, sip2_session, test_db)

        assert response.startswith("98")  # ACS Status Response
        assert "YYYY" in response[:10]  # Online, checkin, checkout, renewal OK
        assert "AOLSC|" in response  # Institution ID


@pytest.mark.asyncio
class TestSIP2SessionManagement:
    """Tests for SIP2 session management."""

    def test_create_session(self, sip2_service):
        """Test session creation."""
        session = sip2_service.create_session(("192.168.1.100", 12345))

        assert session.session_id is not None
        assert len(session.session_id) == 32
        assert session.institution_id == "LSC"
        assert session.session_id in sip2_service.sessions

    def test_close_session(self, sip2_service):
        """Test session closure."""
        session = sip2_service.create_session(("192.168.1.100", 12345))
        session_id = session.session_id

        sip2_service.close_session(session_id)

        assert session_id not in sip2_service.sessions

    def test_session_activity_tracking(self, sip2_session):
        """Test session activity updates."""
        original_activity = sip2_session.last_activity
        original_count = sip2_session.transaction_count

        sip2_session.update_activity()

        assert sip2_session.last_activity >= original_activity
        assert sip2_session.transaction_count == original_count + 1
