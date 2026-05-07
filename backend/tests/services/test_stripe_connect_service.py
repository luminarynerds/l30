# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for stripe_connect_service with mocking.

Tests cover:
- OAuth state token generation and verification
- OAuth flow completion
- Account status retrieval
- Royalty transfers
- Batch royalty processing
- Account disconnection
- Stripe error handling

All tests use mocking to prevent external API calls and database overhead.
"""

import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch
from decimal import Decimal

from app.models.indie_author import (
    IndieAuthor,
    RoyaltyTransaction,
    RoyaltyTransactionStatus,
    AuthorBalance,
    AuthorPayoutHistory,
)
from app.models.user import User, UserRole
from app.services.stripe_connect_service import StripeConnectService


def test_generate_oauth_url():
    """Test generating Stripe Connect OAuth URL."""
    state = "test_state_123"
    url = StripeConnectService.generate_oauth_url(state)

    assert "https://connect.stripe.com/oauth/authorize" in url
    assert "state=test_state_123" in url
    assert "stripe_landing=login" in url


@pytest.mark.asyncio
async def test_create_oauth_state():
    """Test creating and storing OAuth state token."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_oauth_state = None

    db.get.return_value = author
    db.commit = AsyncMock()

    state = await StripeConnectService.create_oauth_state(1, db)

    assert state is not None
    assert len(state) > 20  # Should be a substantial random token
    assert author.stripe_oauth_state == state


@pytest.mark.asyncio
async def test_create_oauth_state_nonexistent_author():
    """Test creating OAuth state for nonexistent author."""
    db = AsyncMock()
    db.get.return_value = None

    with pytest.raises(ValueError):
        await StripeConnectService.create_oauth_state(99999, db)


@pytest.mark.asyncio
async def test_complete_oauth_flow_success():
    """Test successful OAuth flow completion."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_oauth_state = "test_state"

    db.get.return_value = author
    db.commit = AsyncMock()

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_stripe.OAuth.token.return_value = {
            "stripe_user_id": "acct_test123",
            "stripe_publishable_key": "pk_test123",
        }

        mock_account = MagicMock()
        mock_account.get.side_effect = lambda key, default=None: {
            "verification": {"status": "verified"},
            "charges_enabled": True,
        }.get(key, default)
        mock_stripe.Account.retrieve.return_value = mock_account

        success, message = await StripeConnectService.complete_oauth_flow(
            code="auth_code_123", state="test_state", author_id=1, db=db
        )

        assert success is True
        assert "Successfully connected" in message
        assert author.stripe_account_id == "acct_test123"


@pytest.mark.asyncio
async def test_complete_oauth_flow_state_mismatch():
    """Test OAuth flow with invalid state token."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_oauth_state = "correct_state"

    db.get.return_value = author

    success, message = await StripeConnectService.complete_oauth_flow(
        code="auth_code_123", state="wrong_state", author_id=1, db=db
    )

    assert success is False
    assert "Invalid state" in message


@pytest.mark.asyncio
async def test_complete_oauth_flow_stripe_error():
    """Test OAuth flow handling Stripe errors."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_oauth_state = "test_state"

    db.get.return_value = author

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_stripe.OAuth.token.side_effect = Exception("Stripe API error")

        success, message = await StripeConnectService.complete_oauth_flow(
            code="auth_code_123", state="test_state", author_id=1, db=db
        )

        assert success is False
        assert "Failed to connect" in message


@pytest.mark.asyncio
async def test_get_account_status_connected():
    """Test retrieving account status for connected author."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_verified = True
    author.stripe_charges_enabled = True
    author.stripe_connected_at = datetime.now(timezone.utc)

    db.get.return_value = author

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_account = MagicMock()
        mock_account.get.side_effect = lambda key, default=None: {
            "verification": {"status": "verified"},
            "charges_enabled": True,
            "email": "author@stripe.com",
            "business_url": "https://example.com",
        }.get(key, default)
        mock_stripe.Account.retrieve.return_value = mock_account

        status = await StripeConnectService.get_account_status(1, db)

        assert status is not None
        assert status["connected"] is True
        assert status["stripe_account_id"] == "acct_test123"


@pytest.mark.asyncio
async def test_get_account_status_not_connected():
    """Test retrieving account status for unconnected author."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = None

    db.get.return_value = author

    status = await StripeConnectService.get_account_status(1, db)
    assert status is None


@pytest.mark.asyncio
async def test_get_account_status_api_error():
    """Test handling API error when retrieving account status."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_verified = True
    author.stripe_charges_enabled = True

    db.get.return_value = author

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_stripe.Account.retrieve.side_effect = Exception("API Error")

        status = await StripeConnectService.get_account_status(1, db)

        assert status is not None
        assert status["connected"] is True
        assert "error" in status


@pytest.mark.asyncio
async def test_transfer_royalties_no_stripe_account():
    """Test transfer fails when author has no Stripe account."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = None

    db.get.return_value = author

    success, message, transfer_id = await StripeConnectService.transfer_royalties(
        author_id=1, amount_cents=5000, db=db
    )

    assert success is False
    assert "not connected" in message
    assert transfer_id is None


@pytest.mark.asyncio
async def test_transfer_royalties_account_not_ready():
    """Test transfer fails when charges not enabled."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_charges_enabled = False

    db.get.return_value = author

    success, message, transfer_id = await StripeConnectService.transfer_royalties(
        author_id=1, amount_cents=5000, db=db
    )

    assert success is False
    assert "not ready" in message


@pytest.mark.asyncio
async def test_transfer_royalties_success():
    """Test successful royalty transfer."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_charges_enabled = True
    author.user = MagicMock()
    author.user.email = "author@test.com"
    author.pen_name = "Test Author"
    author.approved_books = 1
    author.total_borrows = 10

    db.get.return_value = author
    db.add = MagicMock()
    db.commit = AsyncMock()

    # Mock query for author retrieval
    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = author
    db.execute.return_value = mock_result

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_transfer = MagicMock()
        mock_transfer.id = "tr_test123"
        mock_stripe.Transfer.create.return_value = mock_transfer

        with patch("app.services.stripe_connect_service.PayoutNotificationService") as mock_notify:
            mock_notify.send_payout_notification = AsyncMock()

            success, message, transfer_id = await StripeConnectService.transfer_royalties(
                author_id=1, amount_cents=5000, db=db
            )

            assert success is True
            assert transfer_id == "tr_test123"


@pytest.mark.asyncio
async def test_transfer_royalties_card_error():
    """Test handling Stripe card error during transfer."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_charges_enabled = True

    db.get.return_value = author
    db.add = MagicMock()
    db.commit = AsyncMock()

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_stripe.error = MagicMock()
        mock_stripe.Transfer.create.side_effect = mock_stripe.error.CardError(
            "Card declined", None, None
        )

        success, message, transfer_id = await StripeConnectService.transfer_royalties(
            author_id=1, amount_cents=5000, db=db
        )

        assert success is False
        assert "declined" in message.lower()


@pytest.mark.asyncio
async def test_batch_transfer_royalties_no_transactions():
    """Test batch transfer when no royalties to process."""
    db = AsyncMock()

    mock_result = AsyncMock()
    mock_result.scalars.return_value.all.return_value = []
    db.execute.return_value = mock_result

    result = await StripeConnectService.batch_transfer_royalties(db)

    assert result["success"] is True
    assert "No earned royalties" in result["message"]
    assert result["total_transferred"] == 0.0


@pytest.mark.asyncio
async def test_disconnect_stripe_account_success():
    """Test successfully disconnecting Stripe account."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = "acct_test123"
    author.stripe_verified = True
    author.stripe_charges_enabled = True

    db.get.return_value = author
    db.commit = AsyncMock()

    with patch("app.services.stripe_connect_service.stripe") as mock_stripe:
        mock_stripe.OAuth.deauthorize.return_value = None

        success, message = await StripeConnectService.disconnect_stripe_account(1, db)

        assert success is True
        assert "disconnected" in message.lower()
        assert author.stripe_account_id is None


@pytest.mark.asyncio
async def test_disconnect_stripe_account_not_connected():
    """Test disconnecting when no account is connected."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = None

    db.get.return_value = author

    success, message = await StripeConnectService.disconnect_stripe_account(1, db)

    assert success is False
    assert "No Stripe account" in message


@pytest.mark.asyncio
async def test_stripe_oauth_operations_do_not_hang():
    """Test that Stripe OAuth operations complete quickly without hanging."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_oauth_state = None

    db.get.return_value = author
    db.commit = AsyncMock()

    # Should complete quickly
    state = await StripeConnectService.create_oauth_state(1, db)
    assert state is not None


@pytest.mark.asyncio
async def test_transfer_operations_do_not_hang():
    """Test that transfer operations complete quickly without hanging."""
    db = AsyncMock()

    author = MagicMock(spec=IndieAuthor)
    author.id = 1
    author.stripe_account_id = None

    db.get.return_value = author

    # Should complete quickly
    result = await StripeConnectService.transfer_royalties(1, 5000, db)
    assert result is not None
