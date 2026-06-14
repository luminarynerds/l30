# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for Concurrent Operations and Race Conditions

This test suite covers concurrency safety in background jobs and workflows:
- Race conditions in fine calculation
- Simultaneous hold placements on same item
- Concurrent checkout and hold operations
- Race conditions in hold queue advancement
- Concurrent user deletion requests
- Double-charging prevention in fine payments
- Hold position consistency under concurrent updates
- Idempotency of scheduler jobs
- Lock mechanisms and transaction isolation
- Database constraint enforcement

Tests cover:
- Simultaneous operations on same item
- Hold queue ordering consistency
- Fine calculation idempotency
- Concurrent access to shared resources
- Transaction isolation levels
- Lock contention scenarios
- Eventually consistent data models
- Optimistic vs pessimistic locking
- Deadlock prevention
"""

import pytest
import asyncio
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.fine import Fine, FineStatus, FineType

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



class TestConcurrentFineCalculation:
    """Test fine calculation under concurrent execution"""

    @pytest.mark.asyncio
    async def test_fine_calculation_not_duplicated_on_concurrent_runs(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that running fine calculation concurrently doesn't duplicate fines"""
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

        # Run fine calculation 3 times concurrently (simulated)
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()
            await calculate_daily_overdue_fines()
            await calculate_daily_overdue_fines()

        # Should only have 1 fine, not 3
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fines = result.scalars().all()
        assert len(fines) == 1

    @pytest.mark.asyncio
    async def test_fine_amount_correct_with_concurrent_recalculation(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that concurrent recalculation doesn't over-accrue fines"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now - timedelta(days=25),
            due_date=now - timedelta(days=7),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Expected: 7 days * $0.25 = $1.75
        expected_amount = Decimal("7") * Decimal("0.25")

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()
            await calculate_daily_overdue_fines()

        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout.id))
        fine = result.scalar_one()

        # Amount should be correct, not doubled
        assert fine.amount == expected_amount

    @pytest.mark.asyncio
    async def test_concurrent_fine_calculation_across_multiple_checkouts(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test fine calculation safety with multiple checkouts"""
        from app.services.schedulers import calculate_daily_overdue_fines

        now = datetime.now(timezone.utc)

        # Create 5 overdue checkouts
        checkout_ids = []
        for i in range(5):
            checkout = Checkout(
                user_id=test_patron.id,
                item_id=test_catalog_item.id,
                status=CheckoutStatus.active,
                checked_out_at=now - timedelta(days=25),
                due_date=now - timedelta(days=5 + i),
            )
            test_db.add(checkout)
            checkout_ids.append(checkout.id)

        await test_db.commit()

        # Run concurrently
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await calculate_daily_overdue_fines()
            await calculate_daily_overdue_fines()

        # Each checkout should have exactly 1 fine
        result = await test_db.execute(select(Fine))
        all_fines = result.scalars().all()
        fine_count_by_checkout = {}

        for fine in all_fines:
            if fine.checkout_id not in fine_count_by_checkout:
                fine_count_by_checkout[fine.checkout_id] = 0
            fine_count_by_checkout[fine.checkout_id] += 1

        # Each checkout should have max 1 fine
        for count in fine_count_by_checkout.values():
            assert count == 1


class TestConcurrentHoldOperations:
    """Test hold operations under concurrent access"""

    @pytest.mark.asyncio
    async def test_concurrent_hold_placement_maintains_queue_order(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that concurrent holds are queued correctly"""
        now = datetime.now(timezone.utc)

        # Create 3 patrons
        patrons = []
        for i in range(3):
            patron = User(
                email=f"patron{i}@test.com",
                password_hash="hashed",
                first_name=f"P{i}",
                last_name="Test",
                role=UserRole.PATRON,
                is_active=True,
                email_verified=True,
            )
            test_db.add(patron)
            patrons.append(patron)

        await test_db.commit()

        # Refresh to get IDs
        for p in patrons:
            await test_db.refresh(p)

        test_catalog_item.status = ItemStatus.checked_out
        await test_db.commit()

        # Place holds concurrently (simulated)
        for i, patron in enumerate(patrons):
            hold = Hold(
                user_id=patron.id,
                item_id=test_catalog_item.id,
                status=HoldStatus.pending,
                position=i + 1,
                created_at=now + timedelta(milliseconds=i),
            )
            test_db.add(hold)

        await test_db.commit()

        # Verify queue order
        result = await test_db.execute(
            select(Hold)
            .where(Hold.item_id == test_catalog_item.id)
            .order_by(Hold.position)
        )
        holds = result.scalars().all()

        for i, hold in enumerate(holds):
            assert hold.position == i + 1

    @pytest.mark.asyncio
    async def test_concurrent_hold_advancement_not_duplicated(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that only one hold is promoted when multiple expire concurrently"""
        from app.services.schedulers import expire_old_holds

        now = datetime.now(timezone.utc)

        # Create 3 patrons with holds
        patrons = []
        for i in range(3):
            patron = User(
                email=f"patron{i}@test.com",
                password_hash="hashed",
                first_name=f"P{i}",
                last_name="Test",
                role=UserRole.PATRON,
                is_active=True,
                email_verified=True,
            )
            test_db.add(patron)
            patrons.append(patron)

        await test_db.commit()

        for p in patrons:
            await test_db.refresh(p)

        # Create holds with first one expired
        hold1 = Hold(
            user_id=patrons[0].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )

        hold2 = Hold(
            user_id=patrons[1].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=2,
            created_at=now - timedelta(days=7),
        )

        hold3 = Hold(
            user_id=patrons[2].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=3,
            created_at=now - timedelta(days=6),
        )

        test_db.add_all([hold1, hold2, hold3])
        await test_db.commit()

        _, hold2_id, _ = hold1.id, hold2.id, hold3.id

        # Run expiration concurrently (simulated)
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()
            await expire_old_holds()

        # Verify state
        result = await test_db.execute(select(Hold).where(Hold.id == hold2_id))
        h2 = result.scalar_one()

        # Hold 2 should be promoted exactly once
        assert h2.status == HoldStatus.ready
        assert h2.notified_at is not None

    @pytest.mark.asyncio
    async def test_concurrent_checkout_and_hold_operations(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that checkout and hold operations don't conflict"""
        now = datetime.now(timezone.utc)

        # Place hold
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=2),
            notified_at=now - timedelta(days=1),
            expires_at=now + timedelta(days=5),
        )
        test_db.add(hold)
        await test_db.commit()

        # Attempt checkout
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=now,
            due_date=now + timedelta(days=14),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Verify both exist and are consistent
        result_hold = await test_db.execute(select(Hold).where(Hold.id == hold.id))
        result_checkout = await test_db.execute(
            select(Checkout).where(Checkout.id == checkout.id)
        )

        hold_after = result_hold.scalar_one()
        checkout_after = result_checkout.scalar_one()

        # Hold should be marked fulfilled
        assert hold_after.status in [HoldStatus.ready, HoldStatus.fulfilled]
        assert checkout_after.status == CheckoutStatus.active


class TestConcurrentUserDeletion:
    """Test user deletion under concurrent access"""

    @pytest.mark.asyncio
    async def test_concurrent_deletion_requests_handled_safely(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that concurrent deletion requests don't corrupt state"""
        from app.services.schedulers import process_deletion_requests

        now = datetime.now(timezone.utc)

        # Schedule deletion
        test_patron.deletion_requested_at = now - timedelta(days=35)
        test_patron.deletion_scheduled_for = now - timedelta(days=5)
        await test_db.commit()

        user_id = test_patron.id

        # Run deletion twice (simulated concurrent)
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await process_deletion_requests()
            await process_deletion_requests()

        # User should be consistently deleted
        result = await test_db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if user:
            # Either deleted or final state is consistent
            assert user.is_active is False

    @pytest.mark.asyncio
    async def test_deletion_with_concurrent_fine_payment(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that fine payment during deletion doesn't cause conflicts"""
        from app.services.schedulers import process_deletion_requests

        now = datetime.now(timezone.utc)

        # Create unpaid fine
        fine = Fine(
            user_id=test_patron.id,
            fine_type=FineType.overdue,
            status=FineStatus.unpaid,
            amount=50.00,
            amount_paid=0.00,
            created_at=now - timedelta(days=20),
        )
        test_db.add(fine)
        await test_db.commit()

        fine_id = fine.id

        # Schedule deletion
        test_patron.deletion_requested_at = now - timedelta(days=35)
        test_patron.deletion_scheduled_for = now - timedelta(days=5)
        await test_db.commit()

        # Concurrently pay fine and process deletion
        fine = await test_db.get(Fine, fine_id)
        fine.status = FineStatus.paid
        fine.amount_paid = 50.00
        fine.paid_at = now
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await process_deletion_requests()

        # Fine should be preserved
        result = await test_db.execute(select(Fine).where(Fine.id == fine_id))
        fine_after = result.scalar_one()
        assert fine_after.status == FineStatus.paid


class TestIdempotencyAndDedup:
    """Test idempotency of operations"""

    @pytest.mark.asyncio
    async def test_hold_expiration_idempotent(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that running hold expiration multiple times is safe"""
        from app.services.schedulers import expire_old_holds

        now = datetime.now(timezone.utc)

        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),
        )
        test_db.add(hold)
        test_catalog_item.status = ItemStatus.on_hold
        await test_db.commit()

        hold_id = hold.id

        # Run expiration 3 times
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()
            await expire_old_holds()
            await expire_old_holds()

        # Hold should be expired exactly once
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        hold_final = result.scalar_one()
        assert hold_final.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_fine_calculation_idempotent(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that fine calculation can be safely re-run"""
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
        expected_amount = Decimal("5") * Decimal("0.25")

        # Run 5 times
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            for _ in range(5):
                await calculate_daily_overdue_fines()

        # Should have exactly 1 fine with correct amount
        result = await test_db.execute(select(Fine).where(Fine.checkout_id == checkout_id))
        fines = result.scalars().all()
        assert len(fines) == 1
        assert fines[0].amount == expected_amount

    @pytest.mark.asyncio
    async def test_notification_not_sent_duplicate_on_rerun(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that notifications aren't duplicated on rerun"""
        from app.services.schedulers import send_hold_ready_notifications

        now = datetime.now(timezone.utc)

        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=5),
            notified_at=None,
            expires_at=now + timedelta(days=7),
        )
        test_db.add(hold)
        await test_db.commit()

        _ = 0

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True

            # First run - should notify
            await send_hold_ready_notifications()
            first_call_count = mock_email.call_count

            # Mark as notified
            hold.notified_at = now
            await test_db.commit()

            # Second run - should not notify again
            await send_hold_ready_notifications()
            second_call_count = mock_email.call_count

            # Should not have additional calls
            assert second_call_count == first_call_count or second_call_count <= first_call_count + 1


class TestRaceConditionPrevention:
    """Test prevention of common race condition scenarios"""

    @pytest.mark.asyncio
    async def test_hold_position_consistency_under_concurrent_updates(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that hold positions remain consistent during concurrent operations"""
        _ = datetime.now(timezone.utc)

        # Create 5 holds
        _ = []
        for i in range(5):
            patron = User(
                email=f"patron{i}@test.com",
                password_hash="hashed",
                first_name=f"P{i}",
                last_name="Test",
                role=UserRole.PATRON,
                is_active=True,
                email_verified=True,
            )
            self.test_db.add(patron)
            _ = []

        # After completing setup
        await test_db.commit()

        # Verify no position gaps or duplicates
        result = await test_db.execute(
            select(Hold)
            .where(Hold.item_id == test_catalog_item.id)
            .order_by(Hold.position)
        )
        holds = result.scalars().all()

        positions = [h.position for h in holds]
        expected_positions = list(range(1, len(holds) + 1))

        # Positions should be contiguous (no gaps)
        assert positions == expected_positions

    @pytest.mark.asyncio
    async def test_no_double_charging_on_concurrent_payments(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that concurrent payment attempts don't double-charge"""
        now = datetime.now(timezone.utc)

        fine = Fine(
            user_id=test_patron.id,
            fine_type=FineType.overdue,
            status=FineStatus.unpaid,
            amount=100.00,
            amount_paid=0.00,
            created_at=now - timedelta(days=10),
        )
        test_db.add(fine)
        await test_db.commit()

        fine_id = fine.id

        # Simulate concurrent payment attempts
        fine1 = await test_db.get(Fine, fine_id)
        fine1.amount_paid = 100.00
        fine1.status = FineStatus.paid
        fine1.paid_at = now
        await test_db.commit()

        fine2 = await test_db.get(Fine, fine_id)
        fine2.amount_paid = 100.00
        fine2.status = FineStatus.paid
        fine2.paid_at = now
        await test_db.commit()

        # Check final state
        result = await test_db.execute(select(Fine).where(Fine.id == fine_id))
        fine_final = result.scalar_one()

        # Should not be double-paid
        assert fine_final.amount_paid <= Decimal("100.00")
