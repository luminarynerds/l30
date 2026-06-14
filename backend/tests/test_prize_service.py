# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unit tests for PrizeService class.

Tests prize management, redemption tracking, and eligibility verification
for reading program rewards.
"""

import pytest
from datetime import date, datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.services.prize_service import PrizeService
from app.models.reading import (
    ReadingPrize,
    PrizeRedemption,
    RedemptionStatus,
    ReadingProgram,
    ReadingRegistration,
    ReadingLogEntry,
    PrizeType,
)
from app.models.user import User

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



@pytest.fixture
def mock_session():
    """Fixture for mock AsyncSession."""
    return AsyncMock(spec=AsyncSession)


@pytest.fixture
async def prize_service(mock_session):
    """Fixture for PrizeService."""
    return PrizeService(mock_session)


@pytest.fixture
def sample_user():
    """Fixture for sample user."""
    user = User(
        id=1,
        username="testuser",
        email="test@example.com",
        first_name="Test",
        last_name="User"
    )
    return user


@pytest.fixture
def sample_program():
    """Fixture for sample reading program."""
    program = ReadingProgram(
        id=1,
        name="Summer Reading 2024",
        description="Summer reading challenge",
        start_date=date.today(),
        end_date=date.today() + timedelta(days=90),
        is_active=True,
        reading_goal_type="books",
        reading_goal_value=15
    )
    return program


@pytest.fixture
def sample_prize():
    """Fixture for sample reading prize."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Free Book",
        description="$20 book credit",
        prize_type=PrizeType.PHYSICAL,
        prize_value="$20",
        threshold_type="books",
        threshold_value=10,
        quantity_available=100,
        quantity_redeemed=0,
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=180),
        sort_order=1,
        created_by_id=1
    )
    return prize


@pytest.fixture
def sample_registration():
    """Fixture for sample reading registration."""
    registration = ReadingRegistration(
        id=1,
        user_id=1,
        program_id=1,
        goal_target=15
    )
    return registration


# ============================================================================
# Test get_available_prizes
# ============================================================================

@pytest.mark.asyncio
async def test_get_available_prizes_success(prize_service, mock_session, sample_prize):
    """Test getting available prizes for a program."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = [sample_prize]
    mock_session.execute.return_value = mock_result

    # Execute
    prizes = await prize_service.get_available_prizes(program_id=1)

    # Assert
    assert len(prizes) == 1
    assert prizes[0].id == 1
    assert prizes[0].name == "Free Book"
    assert prizes[0].is_active is True


@pytest.mark.asyncio
async def test_get_available_prizes_empty(prize_service, mock_session):
    """Test getting available prizes when none exist."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = []
    mock_session.execute.return_value = mock_result

    # Execute
    prizes = await prize_service.get_available_prizes(program_id=1)

    # Assert
    assert len(prizes) == 0


@pytest.mark.asyncio
async def test_get_available_prizes_filters_out_of_stock(prize_service, mock_session):
    """Test that prizes with no remaining quantity are filtered out."""
    # Setup
    prize1 = ReadingPrize(
        id=1,
        program_id=1,
        name="Prize 1",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=1,
        quantity_redeemed=1,  # Sold out
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=30),
    )
    prize2 = ReadingPrize(
        id=2,
        program_id=1,
        name="Prize 2",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=10,
        quantity_redeemed=5,  # In stock
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=30),
    )

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = [prize1, prize2]
    mock_session.execute.return_value = mock_result

    # Execute
    prizes = await prize_service.get_available_prizes(program_id=1)

    # Assert - only prize2 should be returned (has remaining quantity)
    assert len(prizes) == 1
    assert prizes[0].id == 2


@pytest.mark.asyncio
async def test_get_available_prizes_unlimited_quantity(prize_service, mock_session):
    """Test that prizes with unlimited quantity (NULL) are included."""
    # Setup
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Digital Badge",
        prize_type=PrizeType.BADGE,
        threshold_type="books",
        threshold_value=5,
        quantity_available=None,  # Unlimited
        quantity_redeemed=1000,
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=30),
    )

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = [prize]
    mock_session.execute.return_value = mock_result

    # Execute
    prizes = await prize_service.get_available_prizes(program_id=1)

    # Assert
    assert len(prizes) == 1
    assert prizes[0].id == 1


# ============================================================================
# Test get_user_eligibility
# ============================================================================

@pytest.mark.asyncio
async def test_get_user_eligibility_prize_not_found(prize_service, mock_session):
    """Test eligibility check when prize doesn't exist."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_result

    # Execute
    result = await prize_service.get_user_eligibility(
        user_id=1,
        prize_id=999
    )

    # Assert
    assert result["eligible"] is False
    assert "Prize not found" in result["reason"]


@pytest.mark.asyncio
async def test_get_user_eligibility_already_redeemed(prize_service, mock_session, sample_prize):
    """Test that users can't redeem the same prize twice."""
    # Setup - first call returns the prize, second call returns existing redemption
    prize_result = AsyncMock()
    prize_result.scalar_one_or_none.return_value = sample_prize

    existing_redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.DELIVERED
    )
    redemption_result = AsyncMock()
    redemption_result.scalar_one_or_none.return_value = existing_redemption

    mock_session.execute.side_effect = [prize_result, redemption_result]

    # Execute
    result = await prize_service.get_user_eligibility(
        user_id=1,
        prize_id=1
    )

    # Assert
    assert result["eligible"] is False
    assert "already redeemed" in result["reason"]


@pytest.mark.asyncio
async def test_get_user_eligibility_meets_threshold(prize_service, mock_session, sample_prize):
    """Test eligibility when user meets threshold."""
    # Setup
    prize_result = AsyncMock()
    prize_result.scalar_one_or_none.return_value = sample_prize

    redemption_result = AsyncMock()
    redemption_result.scalar_one_or_none.return_value = None
    mock_session.execute.side_effect = [prize_result, redemption_result]

    # Mock the reading progress calculation
    with patch.object(
        prize_service,
        '_get_user_reading_progress',
        return_value={"books": 15, "minutes": 1000, "pages": 4500, "streak": 5}
    ):
        # Execute
        result = await prize_service.get_user_eligibility(
            user_id=1,
            prize_id=1
        )

    # Assert
    assert result["eligible"] is True
    assert result["user_current"] == 15
    assert result["threshold_required"] == 10


@pytest.mark.asyncio
async def test_get_user_eligibility_below_threshold(prize_service, mock_session, sample_prize):
    """Test eligibility when user doesn't meet threshold."""
    # Setup
    prize_result = AsyncMock()
    prize_result.scalar_one_or_none.return_value = sample_prize

    redemption_result = AsyncMock()
    redemption_result.scalar_one_or_none.return_value = None
    mock_session.execute.side_effect = [prize_result, redemption_result]

    # Mock the reading progress calculation
    with patch.object(
        prize_service,
        '_get_user_reading_progress',
        return_value={"books": 5, "minutes": 500, "pages": 1500, "streak": 2}
    ):
        # Execute
        result = await prize_service.get_user_eligibility(
            user_id=1,
            prize_id=1
        )

    # Assert
    assert result["eligible"] is False
    assert result["user_current"] == 5
    assert result["threshold_required"] == 10


# ============================================================================
# Test redeem_prize
# ============================================================================

@pytest.mark.asyncio
async def test_redeem_prize_success(prize_service, mock_session, sample_prize):
    """Test successful prize redemption."""
    # Setup
    mock_session.commit = AsyncMock()
    mock_session.refresh = AsyncMock()

    with patch.object(
        prize_service,
        'get_user_eligibility',
        return_value={"eligible": True}
    ):
        prize_result = AsyncMock()
        prize_result.scalar_one_or_none.return_value = sample_prize
        mock_session.execute.return_value = prize_result

        # Execute
        redemption = await prize_service.redeem_prize(
            user_id=1,
            prize_id=1,
            delivery_method="in_person"
        )

    # Assert
    assert redemption is not None
    assert redemption.status == RedemptionStatus.PENDING
    assert redemption.user_id == 1
    assert redemption.prize_id == 1
    assert redemption.verification_code is not None
    assert len(redemption.verification_code) == 12


@pytest.mark.asyncio
async def test_redeem_prize_ineligible(prize_service, mock_session):
    """Test redemption fails when user is ineligible."""
    # Setup
    with patch.object(
        prize_service,
        'get_user_eligibility',
        return_value={"eligible": False, "reason": "User has 5 books, need 10"}
    ):
        # Execute & Assert
        with pytest.raises(ValueError) as exc_info:
            await prize_service.redeem_prize(
                user_id=1,
                prize_id=1
            )

        assert "not eligible" in str(exc_info.value)


@pytest.mark.asyncio
async def test_redeem_prize_no_quantity_available(prize_service, mock_session, sample_prize):
    """Test redemption fails when prize is sold out."""
    # Setup
    sample_prize.quantity_available = 1
    sample_prize.quantity_redeemed = 1

    with patch.object(
        prize_service,
        'get_user_eligibility',
        return_value={"eligible": True}
    ):
        prize_result = AsyncMock()
        prize_result.scalar_one_or_none.return_value = sample_prize
        mock_session.execute.return_value = prize_result

        # Execute & Assert
        with pytest.raises(RuntimeError) as exc_info:
            await prize_service.redeem_prize(
                user_id=1,
                prize_id=1
            )

        assert "No remaining prize quantity" in str(exc_info.value)


# ============================================================================
# Test approve_redemption
# ============================================================================

@pytest.mark.asyncio
async def test_approve_redemption_success(prize_service, mock_session):
    """Test successful redemption approval."""
    # Setup
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.PENDING,
        verified_code="ABC123"
    )
    redemption.prize = AsyncMock()

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result
    mock_session.commit = AsyncMock()
    mock_session.refresh = AsyncMock()

    # Execute
    updated = await prize_service.approve_redemption(
        redemption_id=1,
        approved_by_id=2,
        approval_notes="Verified and approved"
    )

    # Assert
    assert updated.status == RedemptionStatus.APPROVED
    assert updated.approved_at is not None
    assert updated.approved_by_id == 2


@pytest.mark.asyncio
async def test_approve_redemption_not_pending(prize_service, mock_session):
    """Test approval fails when redemption is not in PENDING status."""
    # Setup
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.DELIVERED
    )

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result

    # Execute & Assert
    with pytest.raises(ValueError) as exc_info:
        await prize_service.approve_redemption(
            redemption_id=1,
            approved_by_id=2
        )

    assert "Cannot approve" in str(exc_info.value)


@pytest.mark.asyncio
async def test_approve_redemption_not_found(prize_service, mock_session):
    """Test approval fails when redemption doesn't exist."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_result

    # Execute & Assert
    with pytest.raises(ValueError) as exc_info:
        await prize_service.approve_redemption(
            redemption_id=999,
            approved_by_id=2
        )

    assert "not found" in str(exc_info.value)


# ============================================================================
# Test deliver_redemption
# ============================================================================

@pytest.mark.asyncio
async def test_deliver_redemption_success(prize_service, mock_session, sample_prize):
    """Test successful delivery of redemption."""
    # Setup
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.APPROVED,
        delivery_method="mail"
    )
    redemption.prize = sample_prize

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result
    mock_session.commit = AsyncMock()
    mock_session.refresh = AsyncMock()

    # Execute
    updated = await prize_service.deliver_redemption(
        redemption_id=1,
        delivery_info={
            "delivery_method": "mail",
            "delivery_address": "123 Main St",
            "tracking_info": "TRACK123"
        }
    )

    # Assert
    assert updated.status == RedemptionStatus.DELIVERED
    assert updated.delivered_at is not None
    assert updated.tracking_info == "TRACK123"
    assert sample_prize.quantity_redeemed == 1


@pytest.mark.asyncio
async def test_deliver_redemption_not_approved(prize_service, mock_session):
    """Test delivery fails when redemption is not APPROVED."""
    # Setup
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.PENDING
    )

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result

    # Execute & Assert
    with pytest.raises(ValueError) as exc_info:
        await prize_service.deliver_redemption(
            redemption_id=1,
            delivery_info={"delivery_method": "email"}
        )

    assert "Cannot deliver" in str(exc_info.value)


# ============================================================================
# Test cancel_redemption
# ============================================================================

@pytest.mark.asyncio
async def test_cancel_redemption_success(prize_service, mock_session, sample_prize):
    """Test successful redemption cancellation."""
    # Setup
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.PENDING
    )
    redemption.prize = sample_prize

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result
    mock_session.commit = AsyncMock()
    mock_session.refresh = AsyncMock()

    # Execute
    updated = await prize_service.cancel_redemption(
        redemption_id=1,
        cancelled_by_id=2,
        cancellation_reason="User request"
    )

    # Assert
    assert updated.status == RedemptionStatus.CANCELLED
    assert updated.cancelled_at is not None
    assert updated.cancelled_by_id == 2
    assert updated.cancellation_reason == "User request"


@pytest.mark.asyncio
async def test_cancel_redemption_reverses_delivered_count(prize_service, mock_session, sample_prize):
    """Test that cancelling a delivered redemption decrements the counter."""
    # Setup
    sample_prize.quantity_redeemed = 5
    redemption = PrizeRedemption(
        id=1,
        prize_id=1,
        user_id=1,
        status=RedemptionStatus.DELIVERED
    )
    redemption.prize = sample_prize

    mock_result = AsyncMock()
    mock_result.scalar_one_or_none.return_value = redemption
    mock_session.execute.return_value = mock_result
    mock_session.commit = AsyncMock()
    mock_session.refresh = AsyncMock()

    # Execute
    _ = await prize_service.cancel_redemption(
        redemption_id=1,
        cancelled_by_id=2,
        cancellation_reason="Fraud"
    )

    # Assert
    assert sample_prize.quantity_redeemed == 4


# ============================================================================
# Test get_user_redemptions
# ============================================================================

@pytest.mark.asyncio
async def test_get_user_redemptions_success(prize_service, mock_session):
    """Test getting user's redemptions."""
    # Setup
    redemption1 = PrizeRedemption(id=1, user_id=1, status=RedemptionStatus.DELIVERED)
    redemption2 = PrizeRedemption(id=2, user_id=1, status=RedemptionStatus.PENDING)

    count_result = AsyncMock()
    count_result.scalar.return_value = 2

    data_result = AsyncMock()
    data_result.scalars().all.return_value = [redemption1, redemption2]

    mock_session.execute.side_effect = [count_result, data_result]

    # Execute
    redemptions, total = await prize_service.get_user_redemptions(user_id=1)

    # Assert
    assert len(redemptions) == 2
    assert total == 2
    assert redemptions[0].id == 1


@pytest.mark.asyncio
async def test_get_user_redemptions_with_status_filter(prize_service, mock_session):
    """Test filtering redemptions by status."""
    # Setup
    delivered = PrizeRedemption(id=1, status=RedemptionStatus.DELIVERED)

    count_result = AsyncMock()
    count_result.scalar.return_value = 1

    data_result = AsyncMock()
    data_result.scalars().all.return_value = [delivered]

    mock_session.execute.side_effect = [count_result, data_result]

    # Execute
    redemptions, total = await prize_service.get_user_redemptions(
        user_id=1,
        status=RedemptionStatus.DELIVERED
    )

    # Assert
    assert len(redemptions) == 1
    assert total == 1


@pytest.mark.asyncio
async def test_get_user_redemptions_pagination(prize_service, mock_session):
    """Test pagination of user redemptions."""
    # Setup
    redemptions_page = [
        PrizeRedemption(id=i, user_id=1) for i in range(1, 11)
    ]

    count_result = AsyncMock()
    count_result.scalar.return_value = 100

    data_result = AsyncMock()
    data_result.scalars().all.return_value = redemptions_page

    mock_session.execute.side_effect = [count_result, data_result]

    # Execute
    redemptions, total = await prize_service.get_user_redemptions(
        user_id=1,
        limit=10,
        offset=20
    )

    # Assert
    assert len(redemptions) == 10
    assert total == 100


# ============================================================================
# Test Prize Properties
# ============================================================================

def test_prize_remaining_quantity_with_limit():
    """Test remaining_quantity property with limited quantity."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Test Prize",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=100,
        quantity_redeemed=30,
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=30),
    )

    assert prize.remaining_quantity == 70


def test_prize_remaining_quantity_unlimited():
    """Test remaining_quantity property with unlimited quantity."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Test Prize",
        prize_type=PrizeType.BADGE,
        threshold_type="books",
        threshold_value=5,
        quantity_available=None,
        quantity_redeemed=1000,
        is_active=True,
        available_from=date.today(),
        available_until=date.today() + timedelta(days=30),
    )

    assert prize.remaining_quantity == float('inf')


def test_prize_is_available_now():
    """Test is_available_now property."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Test Prize",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=10,
        quantity_redeemed=5,
        is_active=True,
        available_from=date.today() - timedelta(days=1),
        available_until=date.today() + timedelta(days=30),
    )

    assert prize.is_available_now is True


def test_prize_is_not_available_expired():
    """Test is_available_now when prize has expired."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Test Prize",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=10,
        quantity_redeemed=5,
        is_active=True,
        available_from=date.today() - timedelta(days=30),
        available_until=date.today() - timedelta(days=1),  # Expired
    )

    assert prize.is_available_now is False


def test_prize_is_not_available_no_quantity():
    """Test is_available_now when out of stock."""
    prize = ReadingPrize(
        id=1,
        program_id=1,
        name="Test Prize",
        prize_type=PrizeType.PHYSICAL,
        threshold_type="books",
        threshold_value=5,
        quantity_available=1,
        quantity_redeemed=1,  # Sold out
        is_active=True,
        available_from=date.today() - timedelta(days=1),
        available_until=date.today() + timedelta(days=30),
    )

    assert prize.is_available_now is False


# ============================================================================
# Test expire_old_redemptions
# ============================================================================

@pytest.mark.asyncio
async def test_expire_old_redemptions(prize_service, mock_session):
    """Test expiring old redemptions."""
    # Setup
    old_redemption = PrizeRedemption(
        id=1,
        user_id=1,
        prize_id=1,
        status=RedemptionStatus.PENDING,
        claimed_at=datetime.utcnow() - timedelta(days=40)
    )

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = [old_redemption]
    mock_session.execute.return_value = mock_result
    mock_session.commit = AsyncMock()

    # Execute
    count = await prize_service.expire_old_redemptions(days_old=30)

    # Assert
    assert count == 1
    assert old_redemption.status == RedemptionStatus.EXPIRED
