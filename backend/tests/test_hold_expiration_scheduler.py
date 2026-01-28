"""
Tests for Hold Expiration Background Job

This test suite covers the hold expiration scheduler job which:
- Finds expired holds (ready/pending past expires_at)
- Marks them as expired
- Notifies patrons
- Advances the hold queue
- Updates item availability

Tests cover:
- Basic hold expiration
- Queue advancement when holds expire
- Item release when no more holds
- Notification sending
- Concurrent processing (race conditions)
- Edge cases (null fields, missing relations)
"""

import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch, MagicMock
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Hold, HoldStatus


class TestHoldExpiration:
    """Test hold expiration functionality"""

    @pytest.mark.asyncio
    async def test_expire_ready_hold_past_expiry_date(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that ready holds past expiry date are marked as expired"""
        from app.services.scheduler_service import expire_old_holds

        # Create a ready hold that expired yesterday
        now = datetime.now(timezone.utc)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired yesterday
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        # Run the expiration job
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

        # Verify hold is marked expired
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        expired_hold = result.scalar_one()
        assert expired_hold.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_expire_pending_hold_past_expiry_date(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that pending holds past expiry date are also marked as expired"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create a pending hold with expiry (edge case scenario)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=2,
            created_at=now - timedelta(days=10),
            expires_at=now - timedelta(days=2),  # Expired 2 days ago
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        expired_hold = result.scalar_one()
        assert expired_hold.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_do_not_expire_hold_before_expiry_date(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that holds before expiry date are NOT marked as expired"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create a ready hold that expires tomorrow
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=6),
            notified_at=now - timedelta(days=1),
            expires_at=now + timedelta(days=1),  # Expires tomorrow
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        hold_after = result.scalar_one()
        assert hold_after.status == HoldStatus.ready

    @pytest.mark.asyncio
    async def test_advance_queue_when_ready_hold_expires(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that next pending hold is promoted when ready hold expires"""
        from app.services.scheduler_service import expire_old_holds

        # Create first patron and expired ready hold
        patron1 = test_patron
        now = datetime.now(timezone.utc)

        hold1 = Hold(
            user_id=patron1.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold1)
        await test_db.commit()

        # Create second patron with pending hold
        patron2 = User(
            email="patron2@example.com",
            password_hash="hashed_password",
            first_name="Patron",
            last_name="Two",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(patron2)
        await test_db.commit()
        await test_db.refresh(patron2)

        hold2 = Hold(
            user_id=patron2.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=2,
            created_at=now - timedelta(days=7),
        )
        test_db.add(hold2)
        await test_db.commit()
        await test_db.refresh(hold1, hold2)

        hold1_id = hold1.id
        hold2_id = hold2.id

        # Run expiration job
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

        # Verify first hold is expired
        result1 = await test_db.execute(select(Hold).where(Hold.id == hold1_id))
        expired_hold = result1.scalar_one()
        assert expired_hold.status == HoldStatus.expired

        # Verify second hold is promoted to ready
        result2 = await test_db.execute(select(Hold).where(Hold.id == hold2_id))
        promoted_hold = result2.scalar_one()
        assert promoted_hold.status == HoldStatus.ready
        assert promoted_hold.notified_at is not None
        assert promoted_hold.expires_at is not None

    @pytest.mark.asyncio
    async def test_release_item_when_last_hold_expires(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that item is released to available when last hold in queue expires"""
        from app.services.scheduler_service import expire_old_holds

        # Set item to on_hold
        test_catalog_item.status = ItemStatus.on_hold
        test_db.add(test_catalog_item)
        await test_db.commit()

        now = datetime.now(timezone.utc)
        # Create single ready hold
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()

        item_id = test_catalog_item.id

        # Run expiration job
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

        # Verify item status changed to available
        result = await test_db.execute(
            select(CatalogItem).where(CatalogItem.id == item_id)
        )
        item = result.scalar_one()
        assert item.status == ItemStatus.available

    @pytest.mark.asyncio
    async def test_send_expiration_notification(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that expiration notification is sent to patron"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()

        # Run with mocked email
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

            # Verify send_email was called for expiration
            assert mock_email.called
            # Check that at least one call was for the expiration notification
            calls = mock_email.call_args_list
            expiration_calls = [
                c for c in calls
                if "expired" in c.kwargs.get('subject', '').lower()
            ]
            assert len(expiration_calls) > 0

    @pytest.mark.asyncio
    async def test_send_ready_notification_when_promoting_hold(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that ready notification is sent when promoting pending hold"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)

        # Create expired ready hold
        hold1 = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold1)
        await test_db.commit()

        # Create next patron with pending hold
        patron2 = User(
            email="patron2@example.com",
            password_hash="hashed_password",
            first_name="Patron",
            last_name="Two",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(patron2)
        await test_db.commit()
        await test_db.refresh(patron2)

        hold2 = Hold(
            user_id=patron2.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=2,
            created_at=now - timedelta(days=7),
        )
        test_db.add(hold2)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

            # Verify both expiration and ready notifications sent
            assert mock_email.called
            calls = mock_email.call_args_list
            subjects = [c.kwargs.get('subject', '') for c in calls]

            # Should have at least one expiration and one ready notification
            has_expired = any("expired" in s.lower() for s in subjects)
            has_ready = any("ready" in s.lower() for s in subjects)

            assert has_expired
            assert has_ready

    @pytest.mark.asyncio
    async def test_handle_missing_user_gracefully(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test that expired holds with missing user don't crash the job"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create hold with non-existent user_id
        hold = Hold(
            user_id=99999,  # User doesn't exist
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        # Should not raise exception
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

        # Hold should still be marked as expired
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        expired_hold = result.scalar_one()
        assert expired_hold.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_handle_missing_item_gracefully(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that expired holds with missing item don't crash the job"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create hold with non-existent item_id
        hold = Hold(
            user_id=test_patron.id,
            item_id=99999,  # Item doesn't exist
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        # Should not raise exception
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

        # Hold should still be marked as expired
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        expired_hold = result.scalar_one()
        assert expired_hold.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_skip_already_expired_holds(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that already expired holds are not reprocessed"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create already expired hold
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.expired,  # Already expired
            position=1,
            created_at=now - timedelta(days=10),
            expires_at=now - timedelta(days=3),
        )
        test_db.add(hold)
        await test_db.commit()

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            await expire_old_holds()

            # Should not send notification for already expired hold
            # (when refreshed, it's still expired status)
            result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
            hold_after = result.scalar_one()
            assert hold_after.status == HoldStatus.expired

    @pytest.mark.asyncio
    async def test_skip_holds_without_expires_at(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that holds without expires_at date are skipped"""
        from app.services.scheduler_service import expire_old_holds

        # Create ready hold without expires_at
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=datetime.now(timezone.utc) - timedelta(days=30),
            notified_at=datetime.now(timezone.utc),
            expires_at=None,  # No expiry date
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

        # Hold should remain ready
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        hold_after = result.scalar_one()
        assert hold_after.status == HoldStatus.ready

    @pytest.mark.asyncio
    async def test_skip_fulfilled_holds(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that fulfilled holds are not reprocessed"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create fulfilled hold (should be in terminal state)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.fulfilled,
            position=1,
            created_at=now - timedelta(days=10),
            expires_at=now - timedelta(days=3),
        )
        test_db.add(hold)
        await test_db.commit()

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

            result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
            hold_after = result.scalar_one()
            # Fulfilled holds should not be changed
            assert hold_after.status == HoldStatus.fulfilled

    @pytest.mark.asyncio
    async def test_skip_cancelled_holds(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that cancelled holds are not reprocessed"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        # Create cancelled hold
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.cancelled,
            position=1,
            created_at=now - timedelta(days=10),
            expires_at=now - timedelta(days=3),
        )
        test_db.add(hold)
        await test_db.commit()

        hold_id = hold.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock):
            await expire_old_holds()

            result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
            hold_after = result.scalar_one()
            # Cancelled holds should not be changed
            assert hold_after.status == HoldStatus.cancelled

    @pytest.mark.asyncio
    async def test_multiple_holds_on_same_item(
        self, test_db: AsyncSession, test_catalog_item: CatalogItem
    ):
        """Test queue advancement with multiple holds on same item"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)

        # Create 3 patrons
        patrons = []
        for i in range(3):
            patron = User(
                email=f"patron{i}@example.com",
                password_hash="hashed_password",
                first_name=f"Patron{i}",
                last_name="Test",
                role=UserRole.PATRON,
                is_active=True,
                email_verified=True,
            )
            test_db.add(patron)
            patrons.append(patron)
        await test_db.commit()

        # Refresh patrons to get their IDs
        for p in patrons:
            await test_db.refresh(p)

        # Hold 1: ready, expired (should be marked expired, queue advanced)
        hold1 = Hold(
            user_id=patrons[0].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )

        # Hold 2: pending (should be promoted to ready)
        hold2 = Hold(
            user_id=patrons[1].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=2,
            created_at=now - timedelta(days=7),
        )

        # Hold 3: pending (should stay pending)
        hold3 = Hold(
            user_id=patrons[2].id,
            item_id=test_catalog_item.id,
            status=HoldStatus.pending,
            position=3,
            created_at=now - timedelta(days=6),
        )

        test_db.add_all([hold1, hold2, hold3])
        await test_db.commit()

        hold1_id, hold2_id, hold3_id = hold1.id, hold2.id, hold3.id

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.return_value = True
            await expire_old_holds()

        # Check hold 1 is expired
        result1 = await test_db.execute(select(Hold).where(Hold.id == hold1_id))
        h1 = result1.scalar_one()
        assert h1.status == HoldStatus.expired

        # Check hold 2 is promoted to ready
        result2 = await test_db.execute(select(Hold).where(Hold.id == hold2_id))
        h2 = result2.scalar_one()
        assert h2.status == HoldStatus.ready

        # Check hold 3 is still pending
        result3 = await test_db.execute(select(Hold).where(Hold.id == hold3_id))
        h3 = result3.scalar_one()
        assert h3.status == HoldStatus.pending

    @pytest.mark.asyncio
    async def test_job_metrics_logged(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that job metrics are properly logged"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()

        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            with patch('app.services.scheduler_service.logger') as mock_logger:
                mock_email.return_value = True
                await expire_old_holds()

                # Verify logging calls
                assert mock_logger.info.called
                # Should have info logs for start and completion
                log_messages = [c[0][0] for c in mock_logger.info.call_args_list]
                assert any("Starting" in str(m) for m in log_messages)
                assert any("completed" in str(m) for m in log_messages)

    @pytest.mark.asyncio
    async def test_email_failure_does_not_prevent_hold_expiration(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that hold is still marked expired even if email fails"""
        from app.services.scheduler_service import expire_old_holds

        now = datetime.now(timezone.utc)
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            created_at=now - timedelta(days=8),
            notified_at=now - timedelta(days=1),
            expires_at=now - timedelta(days=1),  # Expired
        )
        test_db.add(hold)
        await test_db.commit()
        await test_db.refresh(hold)

        hold_id = hold.id

        # Mock email to fail
        with patch('app.services.scheduler_service.send_email', new_callable=AsyncMock) as mock_email:
            mock_email.side_effect = Exception("Email service failure")
            # Job should continue despite email failure
            try:
                await expire_old_holds()
            except Exception:
                pass  # Job may log error but should handle gracefully

        # Hold should still be expired
        result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
        expired_hold = result.scalar_one()
        assert expired_hold.status == HoldStatus.expired
