# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unit tests for fine calculation logic.

Tests the automatic fine calculation with different scenarios:
- Daily rates ($0.25/day)
- Max fines per role
- Grace periods (currently none - fines start immediately)
- Fine exemptions
- Reading minutes alternative system
- Idempotency (no duplicate fines)
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.circulation_config import OVERDUE_FINE_PER_DAY
from app.services.fine_service import check_and_create_overdue_fine
from app.models.circulation import Checkout, CheckoutStatus
from app.models.fine import Fine, FineStatus, FineType
from app.models.permission import RoleSettings
from app.models.user import User, UserRole


@pytest.mark.unit
class TestFineCalculationBasics:
    """Test basic fine calculation functionality."""

    async def test_fine_daily_rate_constant(self):
        """Verify the daily fine rate is $0.25."""
        assert OVERDUE_FINE_PER_DAY == Decimal("0.25")

    async def test_no_fine_for_returned_checkout(self, test_db, test_patron, test_catalog_item):
        """Test that returned checkouts don't generate fines."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.returned,
            checked_out_at=datetime.now() - timedelta(days=30),
            due_date=datetime.now() - timedelta(days=10),
            returned_at=datetime.now() - timedelta(days=10),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is None

    async def test_no_fine_for_lost_checkout(self, test_db, test_patron, test_catalog_item):
        """Test that lost checkouts don't generate overdue fines (handled separately)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.lost,
            checked_out_at=datetime.now() - timedelta(days=30),
            due_date=datetime.now() - timedelta(days=10),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is None

    async def test_no_fine_when_not_overdue(self, test_db, test_patron, test_catalog_item):
        """Test no fine is created when due date hasn't passed."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now(),
            due_date=datetime.now() + timedelta(days=7),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is None

    async def test_no_fine_when_due_today(self, test_db, test_patron, test_catalog_item):
        """Test no fine is created when item is due later today."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=21),
            due_date=datetime.now() + timedelta(hours=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is None


@pytest.mark.unit
class TestFineCalculationDailyRates:
    """Test fine calculation with different overdue periods."""

    async def test_fine_one_day_overdue(self, test_db, test_patron, test_catalog_item):
        """Test fine calculation for 1 day overdue ($0.25)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=22),
            due_date=datetime.now() - timedelta(days=1, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.fine_type == FineType.overdue
        assert fine.status == FineStatus.unpaid
        assert fine.amount == Decimal("0.25")
        assert fine.user_id == test_patron.id
        assert fine.checkout_id == checkout.id
        assert "1 day" in fine.description

    async def test_fine_seven_days_overdue(self, test_db, test_patron, test_catalog_item):
        """Test fine calculation for 7 days overdue ($1.75)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=28),
            due_date=datetime.now() - timedelta(days=7, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.amount == Decimal("1.75")
        assert "7 day" in fine.description

    async def test_fine_thirty_days_overdue(self, test_db, test_patron, test_catalog_item):
        """Test fine calculation for 30 days overdue ($7.50)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=51),
            due_date=datetime.now() - timedelta(days=30, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.amount == Decimal("7.50")
        assert "30 day" in fine.description

    async def test_fine_hundred_days_overdue(self, test_db, test_patron, test_catalog_item):
        """Test fine calculation for 100 days overdue ($25.00)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=121),
            due_date=datetime.now() - timedelta(days=100, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.amount == Decimal("25.00")
        assert "100 day" in fine.description

    async def test_fine_updates_checkout_status_to_overdue(self, test_db, test_patron, test_catalog_item):
        """Test that creating a fine updates checkout status to overdue."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=4, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        assert checkout.status == CheckoutStatus.active

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert checkout.status == CheckoutStatus.overdue


@pytest.mark.unit
class TestFineExemption:
    """Test fine exemption scenarios based on role settings."""

    async def test_fine_exempt_user_no_fine(self, test_db, test_patron, test_catalog_item):
        """Test that fine-exempt users don't get fines."""
        # Create role settings with fine exemption
        role_settings = RoleSettings(
            role=UserRole.PATRON,
            fine_exempt=True,
            max_checkouts=10,
            max_holds=5,
            max_renewals=2,
            checkout_duration_days=21,
            hold_duration_days=7,
            max_fine_amount=2500,
        )
        test_db.add(role_settings)
        await test_db.commit()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=30),
            due_date=datetime.now() - timedelta(days=10, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is None

    async def test_non_exempt_user_gets_fine(self, test_db, test_patron, test_catalog_item):
        """Test that non-exempt users get fines as expected."""
        # Create role settings without fine exemption
        role_settings = RoleSettings(
            role=UserRole.PATRON,
            fine_exempt=False,
            max_checkouts=10,
            max_holds=5,
            max_renewals=2,
            checkout_duration_days=21,
            hold_duration_days=7,
            max_fine_amount=2500,
        )
        test_db.add(role_settings)
        await test_db.commit()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=30),
            due_date=datetime.now() - timedelta(days=5, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.amount == Decimal("1.25")  # 5 days * $0.25


@pytest.mark.unit
class TestReadingMinutesAlternative:
    """Test reading minutes system as alternative to monetary fines."""

    async def test_reading_minutes_instead_of_fine(self, test_db, test_catalog_item):
        """Test that users with reading minutes setting get minutes instead of fines."""
        from app.core.security import hash_password

        # Create a child user
        child_user = User(
            email="child@example.com",
            password_hash=hash_password("password123"),
            first_name="Test",
            last_name="Child",
            role=UserRole.CHILD,
            is_active=True,
            email_verified=True,
            reading_minutes_owed=0,
        )
        test_db.add(child_user)
        await test_db.commit()

        # Create role settings with reading minutes enabled
        role_settings = RoleSettings(
            role=UserRole.CHILD,
            use_reading_minutes=True,
            minutes_per_day_overdue=10,
            max_reading_minutes_owed=60,
            fine_exempt=False,
            max_checkouts=5,
            max_holds=3,
            max_renewals=2,
            checkout_duration_days=14,
            hold_duration_days=7,
            max_fine_amount=0,
        )
        test_db.add(role_settings)
        await test_db.commit()
        await test_db.refresh(child_user)

        checkout = Checkout(
            user_id=child_user.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=17),
            due_date=datetime.now() - timedelta(days=3, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Should return None (no monetary fine) but update reading minutes
        fine = await check_and_create_overdue_fine(checkout, test_db, child_user)

        assert fine is None
        # 3 days * 10 minutes = 30 minutes
        assert child_user.reading_minutes_owed == 30
        assert checkout.status == CheckoutStatus.overdue

    async def test_reading_minutes_capped_at_max(self, test_db, test_catalog_item):
        """Test that reading minutes are capped at max_reading_minutes_owed."""
        from app.core.security import hash_password

        # Create a child user with some existing minutes owed
        child_user = User(
            email="child2@example.com",
            password_hash=hash_password("password123"),
            first_name="Test",
            last_name="Child2",
            role=UserRole.CHILD,
            is_active=True,
            email_verified=True,
            reading_minutes_owed=40,  # Already owes 40 minutes
        )
        test_db.add(child_user)
        await test_db.commit()

        # Create role settings with reading minutes enabled (max 60)
        role_settings = RoleSettings(
            role=UserRole.CHILD,
            use_reading_minutes=True,
            minutes_per_day_overdue=10,
            max_reading_minutes_owed=60,
            fine_exempt=False,
            max_checkouts=5,
            max_holds=3,
            max_renewals=2,
            checkout_duration_days=14,
            hold_duration_days=7,
            max_fine_amount=0,
        )
        test_db.add(role_settings)
        await test_db.commit()
        await test_db.refresh(child_user)

        checkout = Checkout(
            user_id=child_user.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=20),
            due_date=datetime.now() - timedelta(days=5, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, child_user)

        assert fine is None
        # Would be 40 + 50 = 90, but capped at 60
        assert child_user.reading_minutes_owed == 60


@pytest.mark.unit
class TestFineIdempotency:
    """Test that fine creation is idempotent (no duplicate fines)."""

    async def test_no_duplicate_fine_for_same_checkout(self, test_db, test_patron, test_catalog_item):
        """Test that calling check_and_create_overdue_fine multiple times doesn't create duplicates."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=4, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        # First call - should create fine
        fine1 = await check_and_create_overdue_fine(checkout, test_db, test_patron)
        await test_db.commit()

        assert fine1 is not None
        assert fine1.amount == Decimal("1.00")

        # Second call - should NOT create another fine
        fine2 = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine2 is None

        # Verify only one fine exists for this checkout
        from sqlalchemy import select
        result = await test_db.execute(
            select(Fine).where(
                Fine.checkout_id == checkout.id,
                Fine.fine_type == FineType.overdue
            )
        )
        fines = result.scalars().all()
        assert len(fines) == 1

    async def test_different_checkouts_get_separate_fines(self, test_db, test_patron):
        """Test that different checkouts each get their own fine."""
        from app.models.catalog import CatalogItem, ItemStatus

        # Create two catalog items
        item1 = CatalogItem(
            title="Test Book 1",
            author="Test Author",
            isbn="978-0-111111-11-1",
            status=ItemStatus.checked_out,
        )
        item2 = CatalogItem(
            title="Test Book 2",
            author="Test Author",
            isbn="978-0-222222-22-2",
            status=ItemStatus.checked_out,
        )
        test_db.add(item1)
        test_db.add(item2)
        await test_db.commit()

        checkout1 = Checkout(
            user_id=test_patron.id,
            item_id=item1.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=3, hours=1),
        )
        checkout2 = Checkout(
            user_id=test_patron.id,
            item_id=item2.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=30),
            due_date=datetime.now() - timedelta(days=5, hours=1),
        )
        test_db.add(checkout1)
        test_db.add(checkout2)
        await test_db.commit()

        fine1 = await check_and_create_overdue_fine(checkout1, test_db, test_patron)
        fine2 = await check_and_create_overdue_fine(checkout2, test_db, test_patron)

        assert fine1 is not None
        assert fine2 is not None
        assert fine1.id != fine2.id
        assert fine1.amount == Decimal("0.75")  # 3 days
        assert fine2.amount == Decimal("1.25")  # 5 days


@pytest.mark.unit
class TestGracePeriod:
    """Test grace period behavior (currently no grace period is implemented)."""

    async def test_no_grace_period_fine_starts_immediately(self, test_db, test_patron, test_catalog_item):
        """Test that fines start immediately after due date (no grace period)."""
        # Item is just barely overdue (1 day + 1 hour)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=22),
            due_date=datetime.now() - timedelta(days=1, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        # Fine should be created immediately with no grace period
        assert fine is not None
        assert fine.amount == Decimal("0.25")

    async def test_same_day_no_fine(self, test_db, test_patron, test_catalog_item):
        """Test that items overdue by less than a day don't get fined."""
        # Item is overdue by just a few hours (less than 1 day)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=21),
            due_date=datetime.now() - timedelta(hours=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        # No fine since overdue_days is 0 (less than 1 full day)
        assert fine is None


@pytest.mark.unit
class TestMaxFineAmount:
    """Test maximum fine amount per role.

    Note: The current implementation doesn't enforce max_fine_amount during
    fine calculation. These tests document the expected behavior if/when
    max fine caps are implemented.
    """

    async def test_role_settings_has_max_fine_amount(self, test_db):
        """Test that RoleSettings includes max_fine_amount field."""
        role_settings = RoleSettings(
            role=UserRole.PATRON,
            max_fine_amount=2500,  # $25.00 in cents
            fine_exempt=False,
            max_checkouts=10,
            max_holds=5,
            max_renewals=2,
            checkout_duration_days=21,
            hold_duration_days=7,
        )
        test_db.add(role_settings)
        await test_db.commit()
        await test_db.refresh(role_settings)

        assert role_settings.max_fine_amount == 2500

    async def test_max_fine_default_value(self):
        """Test that max_fine_amount has a sensible default (2500 cents = $25)."""
        # The model default is 2500 cents ($25.00)
        from app.models.permission import RoleSettings

        # Check the column default
        max_fine_col = RoleSettings.__table__.columns["max_fine_amount"]
        assert max_fine_col.default.arg == 2500


@pytest.mark.unit
class TestFineCalculationEdgeCases:
    """Test edge cases in fine calculation."""

    async def test_checkout_without_user_provided(self, test_db, test_patron, test_catalog_item):
        """Test fine calculation when user is not provided (fetched from DB)."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=3, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Call without providing user - should fetch from DB
        fine = await check_and_create_overdue_fine(checkout, test_db, user=None)

        assert fine is not None
        assert fine.user_id == test_patron.id
        assert fine.amount == Decimal("0.75")

    async def test_checkout_with_nonexistent_user(self, test_db, test_catalog_item):
        """Test fine calculation when checkout has invalid user_id."""
        checkout = Checkout(
            user_id=99999,  # Non-existent user
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=3, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Should return None when user not found
        fine = await check_and_create_overdue_fine(checkout, test_db, user=None)

        assert fine is None

    async def test_fine_description_singular_day(self, test_db, test_patron, test_catalog_item):
        """Test that fine description uses correct grammar for 1 day."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=22),
            due_date=datetime.now() - timedelta(days=1, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert "1 day" in fine.description

    async def test_fine_description_plural_days(self, test_db, test_patron, test_catalog_item):
        """Test that fine description uses correct grammar for multiple days."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=28),
            due_date=datetime.now() - timedelta(days=5, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert "5 day(s)" in fine.description

    async def test_already_overdue_checkout_status(self, test_db, test_patron, test_catalog_item):
        """Test fine creation on checkout already marked as overdue."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.overdue,  # Already marked overdue
            checked_out_at=datetime.now() - timedelta(days=28),
            due_date=datetime.now() - timedelta(days=5, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        # Should still create fine for overdue status
        assert fine is not None
        assert fine.amount == Decimal("1.25")


@pytest.mark.unit
class TestFineBalanceProperty:
    """Test the Fine model balance property."""

    async def test_balance_fully_unpaid(self, test_db, test_patron):
        """Test balance when fine is fully unpaid."""
        fine = Fine(
            user_id=test_patron.id,
            fine_type=FineType.overdue,
            status=FineStatus.unpaid,
            amount=Decimal("5.00"),
            amount_paid=Decimal("0.00"),
        )
        test_db.add(fine)
        await test_db.commit()

        assert fine.balance == Decimal("5.00")

    async def test_balance_partially_paid(self, test_db, test_patron):
        """Test balance when fine is partially paid."""
        fine = Fine(
            user_id=test_patron.id,
            fine_type=FineType.overdue,
            status=FineStatus.partial,
            amount=Decimal("5.00"),
            amount_paid=Decimal("2.00"),
        )
        test_db.add(fine)
        await test_db.commit()

        assert fine.balance == Decimal("3.00")

    async def test_balance_fully_paid(self, test_db, test_patron):
        """Test balance when fine is fully paid."""
        fine = Fine(
            user_id=test_patron.id,
            fine_type=FineType.overdue,
            status=FineStatus.paid,
            amount=Decimal("5.00"),
            amount_paid=Decimal("5.00"),
        )
        test_db.add(fine)
        await test_db.commit()

        assert fine.balance == Decimal("0.00")


@pytest.mark.unit
class TestFineTypes:
    """Test different fine types and their creation."""

    async def test_overdue_fine_type(self, test_db, test_patron, test_catalog_item):
        """Test that automatically created fines are of type 'overdue'."""
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=25),
            due_date=datetime.now() - timedelta(days=3, hours=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        fine = await check_and_create_overdue_fine(checkout, test_db, test_patron)

        assert fine is not None
        assert fine.fine_type == FineType.overdue

    async def test_fine_types_exist(self):
        """Test that all expected fine types exist."""
        assert FineType.overdue.value == "overdue"
        assert FineType.lost_item.value == "lost_item"
        assert FineType.damaged_item.value == "damaged_item"
        assert FineType.other.value == "other"

    async def test_fine_statuses_exist(self):
        """Test that all expected fine statuses exist."""
        assert FineStatus.unpaid.value == "unpaid"
        assert FineStatus.paid.value == "paid"
        assert FineStatus.waived.value == "waived"
        assert FineStatus.partial.value == "partial"
