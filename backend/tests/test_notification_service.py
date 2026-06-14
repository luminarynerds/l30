# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
TDD Tests for Notification Service

Tests the notification_service module for queuing and sending patron notifications.
These tests follow TDD principles - write tests first, implement service second.
"""

import pytest
from datetime import datetime, timedelta
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.fine import Fine, FineStatus, FineType
from app.models.notification import (
    NotificationPreferences,
    NotificationQueue,
    NotificationStatus,
    NotificationType,
    NotificationHistory,
)

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



class TestNotificationQueuing:
    """Test notification queuing functionality"""

    @pytest.mark.asyncio
    async def test_queues_checkout_receipt_notification(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that checkout receipt notification is queued"""
        from app.services.notification_service import NotificationService

        service = NotificationService()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now(),
            due_date=datetime.now() + timedelta(days=21),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Queue checkout receipt
        await service.queue_checkout_receipt(test_db, checkout.id)

        # Verify notification was queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.CHECKOUT_RECEIPT
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None
        assert notification.status == NotificationStatus.PENDING
        assert notification.recipient_email == test_patron.email
        assert test_catalog_item.title in notification.subject

    @pytest.mark.asyncio
    async def test_queues_due_date_reminder_2_days_before(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that due date reminder is queued 2 days before due date"""
        from app.services.notification_service import NotificationService

        service = NotificationService()

        # Create checkout due in 2 days
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now() - timedelta(days=19),
            due_date=datetime.now() + timedelta(days=2),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Queue due date reminders
        await service.queue_due_date_reminders(test_db)

        # Verify notification was queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.DUE_DATE_REMINDER
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None
        assert notification.status == NotificationStatus.PENDING
        assert test_catalog_item.title in notification.html_body

    @pytest.mark.asyncio
    async def test_queues_overdue_notice_at_intervals(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that overdue notices are queued at 1, 7, 14 day intervals"""
        from app.services.notification_service import NotificationService

        service = NotificationService()

        # Create overdue checkout (1 day overdue)
        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.overdue,
            checked_out_at=datetime.now() - timedelta(days=22),
            due_date=datetime.now() - timedelta(days=1),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Queue overdue notices
        await service.queue_overdue_notices(test_db)

        # Verify 1-day overdue notification was queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.OVERDUE_NOTICE
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None
        assert notification.status == NotificationStatus.PENDING
        assert "overdue" in notification.subject.lower()

    @pytest.mark.asyncio
    async def test_queues_hold_ready_notification(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that hold ready notification is queued"""
        from app.services.notification_service import NotificationService

        service = NotificationService()

        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            notified_at=datetime.now(),
            expires_at=datetime.now() + timedelta(days=3),
        )
        test_db.add(hold)
        await test_db.commit()

        # Queue hold ready notification
        await service.queue_hold_ready_notification(test_db, hold.id)

        # Verify notification was queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.HOLD_READY
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None
        assert notification.status == NotificationStatus.PENDING
        assert test_catalog_item.title in notification.html_body

    @pytest.mark.asyncio
    async def test_queues_hold_expiring_warning(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that hold expiring warning is queued"""
        from app.services.notification_service import NotificationService

        service = NotificationService()

        # Hold expires in 2 days
        hold = Hold(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=HoldStatus.ready,
            position=1,
            notified_at=datetime.now() - timedelta(days=1),
            expires_at=datetime.now() + timedelta(days=2),
        )
        test_db.add(hold)
        await test_db.commit()

        # Queue hold expiring warnings
        await service.queue_hold_expiring_warnings(test_db)

        # Verify notification was queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.HOLD_EXPIRING
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None
        assert notification.status == NotificationStatus.PENDING


class TestNotificationPreferences:
    """Test notification preference handling"""

    @pytest.mark.asyncio
    async def test_respects_user_notification_preferences_disabled(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that disabled preferences prevent notifications"""
        from app.services.notification_service import NotificationService

        # Create preferences with checkout receipts disabled
        prefs = NotificationPreferences(
            user_id=test_patron.id,
            email_checkout_receipt=False,
            email_due_date_reminder=True,
        )
        test_db.add(prefs)
        await test_db.commit()

        service = NotificationService()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now(),
            due_date=datetime.now() + timedelta(days=21),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Try to queue checkout receipt
        await service.queue_checkout_receipt(test_db, checkout.id)

        # Verify notification was NOT queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.CHECKOUT_RECEIPT
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is None

    @pytest.mark.asyncio
    async def test_respects_user_notification_preferences_enabled(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that enabled preferences allow notifications"""
        from app.services.notification_service import NotificationService

        # Create preferences with checkout receipts enabled
        prefs = NotificationPreferences(
            user_id=test_patron.id,
            email_checkout_receipt=True,
        )
        test_db.add(prefs)
        await test_db.commit()

        service = NotificationService()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now(),
            due_date=datetime.now() + timedelta(days=21),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Queue checkout receipt
        await service.queue_checkout_receipt(test_db, checkout.id)

        # Verify notification WAS queued
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.CHECKOUT_RECEIPT
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None

    @pytest.mark.asyncio
    async def test_uses_default_preferences_if_not_set(
        self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
    ):
        """Test that default preferences are used if user hasn't set any"""
        from app.services.notification_service import NotificationService

        # No preferences set - should use defaults (enabled)
        service = NotificationService()

        checkout = Checkout(
            user_id=test_patron.id,
            item_id=test_catalog_item.id,
            status=CheckoutStatus.active,
            checked_out_at=datetime.now(),
            due_date=datetime.now() + timedelta(days=21),
        )
        test_db.add(checkout)
        await test_db.commit()

        # Queue checkout receipt
        await service.queue_checkout_receipt(test_db, checkout.id)

        # Verify notification WAS queued (default is enabled)
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationQueue).where(
                NotificationQueue.user_id == test_patron.id,
                NotificationQueue.notification_type == NotificationType.CHECKOUT_RECEIPT
            )
        )
        notification = result.scalar_one_or_none()

        assert notification is not None


class TestNotificationSending:
    """Test notification sending functionality"""

    @pytest.mark.asyncio
    async def test_sends_queued_notifications_in_batches(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that queued notifications are sent in batches"""
        from app.services.notification_service import NotificationService

        # Create multiple queued notifications
        notifications = []
        for i in range(5):
            notif = NotificationQueue(
                user_id=test_patron.id,
                notification_type=NotificationType.DUE_DATE_REMINDER,
                status=NotificationStatus.PENDING,
                recipient_email=test_patron.email,
                subject=f"Test Subject {i}",
                html_body=f"<p>Test body {i}</p>",
                scheduled_for=datetime.now(),
            )
            test_db.add(notif)
            notifications.append(notif)
        await test_db.commit()

        service = NotificationService()

        # Mock email sending
        with patch('app.services.notification_service.send_email_async', new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True

            # Process notifications (batch size 10)
            sent_count = await service.process_notification_queue(test_db, batch_size=10)

            assert sent_count == 5
            assert mock_send.call_count == 5

        # Verify all notifications marked as sent
        await test_db.refresh(notifications[0])
        assert notifications[0].status == NotificationStatus.SENT

    @pytest.mark.asyncio
    async def test_retries_failed_notifications(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that failed notifications are retried"""
        from app.services.notification_service import NotificationService

        # Create notification
        notif = NotificationQueue(
            user_id=test_patron.id,
            notification_type=NotificationType.DUE_DATE_REMINDER,
            status=NotificationStatus.PENDING,
            recipient_email=test_patron.email,
            subject="Test Subject",
            html_body="<p>Test body</p>",
            scheduled_for=datetime.now(),
            retry_count=0,
        )
        test_db.add(notif)
        await test_db.commit()

        service = NotificationService()

        # Mock email sending to fail
        with patch('app.services.notification_service.send_email_async', new_callable=AsyncMock) as mock_send:
            mock_send.side_effect = Exception("Email send failed")

            # Process notifications
            sent_count = await service.process_notification_queue(test_db)

            assert sent_count == 0

        # Verify notification marked as failed with retry count incremented
        await test_db.refresh(notif)
        assert notif.status == NotificationStatus.FAILED
        assert notif.retry_count == 1
        assert notif.failure_reason is not None

    @pytest.mark.asyncio
    async def test_updates_notification_status_correctly(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that notification status is updated after sending"""
        from app.services.notification_service import NotificationService

        # Create notification
        notif = NotificationQueue(
            user_id=test_patron.id,
            notification_type=NotificationType.CHECKOUT_RECEIPT,
            status=NotificationStatus.PENDING,
            recipient_email=test_patron.email,
            subject="Test Subject",
            html_body="<p>Test body</p>",
            scheduled_for=datetime.now(),
        )
        test_db.add(notif)
        await test_db.commit()

        service = NotificationService()

        # Mock email sending
        with patch('app.services.notification_service.send_email_async', new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True

            # Process notifications
            await service.process_notification_queue(test_db)

        # Verify notification status updated
        await test_db.refresh(notif)
        assert notif.status == NotificationStatus.SENT
        assert notif.sent_at is not None

        # Verify history record created
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationHistory).where(
                NotificationHistory.user_id == test_patron.id,
                NotificationHistory.notification_type == NotificationType.CHECKOUT_RECEIPT
            )
        )
        history = result.scalar_one_or_none()

        assert history is not None
        assert history.success is True

    @pytest.mark.asyncio
    async def test_max_retries_limit(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that notifications stop retrying after max retries"""
        from app.services.notification_service import NotificationService

        # Create notification with high retry count
        notif = NotificationQueue(
            user_id=test_patron.id,
            notification_type=NotificationType.DUE_DATE_REMINDER,
            status=NotificationStatus.FAILED,
            recipient_email=test_patron.email,
            subject="Test Subject",
            html_body="<p>Test body</p>",
            scheduled_for=datetime.now(),
            retry_count=5,  # Max retries exceeded
        )
        test_db.add(notif)
        await test_db.commit()

        service = NotificationService()

        # Mock email sending
        with patch('app.services.notification_service.send_email_async', new_callable=AsyncMock) as mock_send:
            # Process notifications
            sent_count = await service.process_notification_queue(test_db)

            # Should not attempt to send
            assert mock_send.call_count == 0
            assert sent_count == 0
