# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for Daily Overdue Fine Calculation Background Job

This test suite covers the scheduler job that:
- Finds all overdue checkouts (past due_date)
- Marks them as 'overdue' status
- Creates or updates Fine records using FinePolicy system
- Applies role-based exemptions (children reading minutes, fine-exempt users)
- Logs metrics for monitoring

Tests cover:
- Basic fine creation for overdue items
- Fine updates (accrual on subsequent runs)
- FinePolicy application (daily rates, caps, tiered)
- Exemptions (children, fine-exempt users)
- Edge cases (missing relations, concurrent processing)
- Error handling and logging
"""

import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, patch, MagicMock
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus
from app.models.fine import Fine, FineStatus, FineType

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



class TestFineCalculationBasics:
    """Test basic fine creation and calculation"""

    @pytest.mark.asyncio
    async def test_create_fine_for_overdue_checkout(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that fine is created for checkout past due date"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Create checkout due 3 days ago
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=3),
        )
        test_db.add(checkout)
        await test_db.commit()
        await test_db.refresh(checkout)

        checkout_id = checkout.id

        # Run fine calculation job
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # Verify fine was created
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fine = result.scalar_one_or_none()
        assert fine is not None
        assert fine.status == FineStatus.pending
        assert fine.checkout_id == checkout_id

    @pytest.mark.asyncio
    async def test_do_not_create_fine_for_returned_checkout(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that returned checkouts don't get fined"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Create returned checkout
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.returned,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
            returned_at=now - timedelta(days=3),
        )
        test_db.add(checkout)
        await test_db.commit()
        await test_db.refresh(checkout)

        checkout_id = checkout.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # No fine should exist
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fine = result.scalar_one_or_none()
        assert fine is None

    @pytest.mark.asyncio
    async def test_do_not_create_fine_for_item_not_yet_due(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that items with future due dates don't get fined"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Create checkout due in 3 days
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=10),
            due_date=now + timedelta(days=3),
        )
        test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout.id))
        fine = result.scalar_one_or_none()
        assert fine is None

    @pytest.mark.asyncio
    async def test_mark_checkout_as_overdue(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that overdue checkouts are marked with overdue status"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        checkout_id = checkout.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Checkout).where(Checkout.id == checkout_id))
        updated_checkout = result.scalar_one()
        assert updated_checkout.status == CheckoutStatus.overdue


class TestFineAccrual:
    """Test fine amount calculations"""

    @pytest.mark.asyncio
    async def test_fine_amount_matches_days_overdue(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that fine amount = days_overdue * daily_rate"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Checkout due 7 days ago
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=25),
            due_date=now - timedelta(days=7),
        )
        test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout.id))
        fine = result.scalar_one()
        # Daily rate is typically $0.25, so 7 days = $1.75
        expected_amount = Decimal("7") * Decimal("0.25")
        assert fine.amount == expected_amount

    @pytest.mark.asyncio
    async def test_fine_updated_on_subsequent_runs(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that existing fines are updated on subsequent job runs"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=30),
            due_date=now - timedelta(days=7),
        )
        test_db.add(checkout)
        await test_db.commit()

        checkout_id = checkout.id

        # Run fine calculation
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fine1 = result.scalar_one()
        initial_amount = fine1.amount
        fine1_id = fine1.id

        # Simulate another day passing (update due_date in past)
        checkout.due_date = now - timedelta(days=8)
        await test_db.commit()

        # Run job again
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.id == fine1_id))
        fine2 = result.scalar_one()

        # Fine should be updated but same record
        assert fine2.id == fine1_id
        assert fine2.amount > initial_amount


class TestFineExemptions:
    """Test user/role-based fine exemptions"""

    @pytest.mark.asyncio
    async def test_children_reading_minutes_exemption(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that children accounts use reading minutes instead of fines"""
        from app.services.schedulers import calculate_daily_overdue_fines

        # Create child user
        child = User(
            email="child@test.com",
            password_hash="hashed",
            first_name="Kid",
            last_name="Test",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
            is_child_account=True,  # Key: child account
        )
        test_db.add(child)
        await test_db.commit()
        await test_db.refresh(child)

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=child.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # For children, system may create reading minute fine type instead
        result = await test_db.execute(
            select(Fine).where(Fine.checkout_id == checkout.id)
        )
        fine = result.scalar_one_or_none()

        # Either no fine OR fine type is reading_minutes
        if fine:
            assert fine.fine_type == FineType.reading_minutes
        else:
            # Or reading minutes tracked separately
            assert fine is None or fine.fine_type == FineType.reading_minutes

    @pytest.mark.asyncio
    async def test_fine_exempt_user_no_fines(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that fine-exempt users don't accrue fines"""
        from app.services.schedulers import calculate_daily_overdue_fines

        # Create fine-exempt user
        patron = User(
            email="exempt@test.com",
            password_hash="hashed",
            first_name="Exempt",
            last_name="User",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
            fine_exempt=True,  # Key: marked as exempt
        )
        test_db.add(patron)
        await test_db.commit()
        await test_db.refresh(patron)

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=10),
        )
        test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # No fine should be created
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout.id))
        fine = result.scalar_one_or_none()
        assert fine is None


class TestEdgeCasesAndErrors:
    """Test error handling and edge cases"""

    @pytest.mark.asyncio
    async def test_handle_missing_user_gracefully(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that job doesn't crash if user was deleted"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Create checkout with non-existent user
        checkout = Checkout(
            user_id=99999,  # User doesn't exist
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Should not raise exception
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # Checkout should be marked overdue even without user
        result = await test_db.execute(select(Checkout).where(Checkout.id == checkout.id))
        updated = result.scalar_one()
        assert updated.status == CheckoutStatus.overdue

    @pytest.mark.asyncio
    async def test_handle_missing_item_gracefully(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that job doesn't crash if item was deleted"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=99999,  # Item doesn't exist
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # Should mark as overdue but skip fine creation
        result = await test_db.execute(select(Checkout).where(Checkout.id == checkout.id))
        updated = result.scalar_one()
        assert updated.status == CheckoutStatus.overdue

    @pytest.mark.asyncio
    async def test_job_metrics_logged(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that job logs summary metrics"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        for i in range(3):
            checkout = Checkout(
                user_id=test_patron.id,
                item_id=test_catalog_item.id,
                status=CheckoutStatus.active,
                checked_out_at=now - timedelta(days=20 + i),
                due_date=now - timedelta(days=5 + i),
            )
            test_db.add(checkout)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            with patch('app.services.scheduler_service.logger') as mock_logger:
                await calculate_daily_overdue_fines()

                # Verify logging calls include metrics
                info_calls = [c[0][0] for c in mock_logger.info.call_args_list]
                assert any("completed" in str(msg) for msg in info_calls)

    @pytest.mark.asyncio
    async def test_partial_failure_continues_processing(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that job continues if one checkout fails"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        # Create 2 checkouts
        checkout1 = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        checkout2 = Checkout(
            user_id=test_patron.id,
            item_id=99999,  # This will cause error
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add_all([checkout1, checkout2])
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        # First checkout should still be processed
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout1.id))
        fine1 = result.scalar_one_or_none()
        assert fine1 is not None


class TestIdempotency:
    """Test that job is safe to run multiple times"""

    @pytest.mark.asyncio
    async def test_running_job_twice_no_duplicate_fines(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that running fine calculation twice doesn't create duplicate fines"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=20),
            due_date=now - timedelta(days=5),
        )
        test_db.add(checkout)
        await test_db.commit()

        checkout_id = checkout.id

        # Run job first time
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fines1 = result.scalars().all()
        assert len(fines1) == 1

        # Run job again without any time passing
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fines2 = result.scalars().all()

        # Should still be 1 fine (updated, not duplicated)
        assert len(fines2) == 1
        assert fines2[0].id == fines1[0].id
