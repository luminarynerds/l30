# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
TDD Tests for Notification API Endpoints

Tests the notification API endpoints for managing user notification preferences.
These tests follow TDD principles - write tests first, implement API second.
"""

import pytest
from datetime import datetime
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.notification import NotificationPreferences, NotificationType


class TestNotificationPreferencesAPI:
    """Test notification preferences API endpoints"""

    @pytest.mark.asyncio
    async def test_user_can_get_notification_preferences(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that user can retrieve their notification preferences"""
        from app.main import app

        # Create default preferences
        prefs = NotificationPreferences(
            user_id=test_patron.id,
            email_checkout_receipt=True,
            email_due_date_reminder=True,
            email_overdue_notice=True,
            email_hold_ready=True,
            email_hold_expiring=True,
            email_fine_notice=True,
            due_date_reminder_days=2,
            hold_expiring_reminder_days=2,
            overdue_notice_intervals=[1, 7, 14],
        )
        test_db.add(prefs)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get preferences
            response = await client.get(
                "/api/v1/notifications/preferences",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["email_checkout_receipt"] is True
            assert data["email_due_date_reminder"] is True
            assert data["due_date_reminder_days"] == 2
            assert data["overdue_notice_intervals"] == [1, 7, 14]

    @pytest.mark.asyncio
    async def test_user_can_update_notification_preferences(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that user can update their notification preferences"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Update preferences
            response = await client.put(
                "/api/v1/notifications/preferences",
                json={
                    "email_checkout_receipt": False,
                    "email_due_date_reminder": True,
                    "email_overdue_notice": False,
                    "email_hold_ready": True,
                    "email_hold_expiring": False,
                    "email_fine_notice": True,
                    "due_date_reminder_days": 3,
                    "hold_expiring_reminder_days": 1,
                    "overdue_notice_intervals": [3, 10, 21],
                },
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["email_checkout_receipt"] is False
            assert data["email_overdue_notice"] is False
            assert data["due_date_reminder_days"] == 3
            assert data["overdue_notice_intervals"] == [3, 10, 21]

        # Verify in database
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == test_patron.id
            )
        )
        prefs = result.scalar_one()

        assert prefs.email_checkout_receipt is False
        assert prefs.due_date_reminder_days == 3

    @pytest.mark.asyncio
    async def test_user_can_opt_out_of_specific_notification_types(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that user can opt out of specific notification types"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Opt out of checkout receipts and overdue notices
            response = await client.patch(
                "/api/v1/notifications/preferences",
                json={
                    "email_checkout_receipt": False,
                    "email_overdue_notice": False,
                },
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["email_checkout_receipt"] is False
            assert data["email_overdue_notice"] is False
            # Other preferences should remain unchanged (default true)
            assert data["email_due_date_reminder"] is True
            assert data["email_hold_ready"] is True

    @pytest.mark.asyncio
    async def test_creates_default_preferences_on_first_access(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that default preferences are created if user has none"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get preferences (should create defaults)
            response = await client.get(
                "/api/v1/notifications/preferences",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            # Should have default values
            assert data["email_checkout_receipt"] is True
            assert data["email_due_date_reminder"] is True
            assert data["due_date_reminder_days"] == 2

        # Verify created in database
        from sqlalchemy import select
        result = await test_db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == test_patron.id
            )
        )
        prefs = result.scalar_one_or_none()

        assert prefs is not None

    @pytest.mark.asyncio
    async def test_validates_preference_values(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that preference values are validated"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Try invalid reminder days (negative)
            response = await client.put(
                "/api/v1/notifications/preferences",
                json={
                    "due_date_reminder_days": -1,
                },
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422

            # Try invalid reminder days (too large)
            response = await client.put(
                "/api/v1/notifications/preferences",
                json={
                    "due_date_reminder_days": 100,
                },
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 422


class TestNotificationHistoryAPI:
    """Test notification history API endpoints"""

    @pytest.mark.asyncio
    async def test_user_can_view_notification_history(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that user can view their notification history"""
        from app.main import app
        from app.models.notification import NotificationHistory

        # Create notification history
        history_items = []
        for i in range(3):
            history = NotificationHistory(
                user_id=test_patron.id,
                notification_type=NotificationType.DUE_DATE_REMINDER,
                recipient_email=test_patron.email,
                subject=f"Test Subject {i}",
                context_data={"test": f"data {i}"},
                sent_at=datetime.now(),
                success=True,
            )
            test_db.add(history)
            history_items.append(history)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get notification history
            response = await client.get(
                "/api/v1/notifications/history",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert "items" in data
            assert len(data["items"]) == 3
            assert data["items"][0]["notification_type"] == "due_date_reminder"

    @pytest.mark.asyncio
    async def test_notification_history_pagination(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that notification history is paginated"""
        from app.main import app
        from app.models.notification import NotificationHistory

        # Create many notification history records
        for i in range(25):
            history = NotificationHistory(
                user_id=test_patron.id,
                notification_type=NotificationType.DUE_DATE_REMINDER,
                recipient_email=test_patron.email,
                subject=f"Test Subject {i}",
                sent_at=datetime.now(),
                success=True,
            )
            test_db.add(history)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get first page
            response = await client.get(
                "/api/v1/notifications/history",
                params={"page": 1, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 10
            assert data["total"] == 25
            assert data["page"] == 1
            assert data["pages"] == 3

            # Get second page
            response = await client.get(
                "/api/v1/notifications/history",
                params={"page": 2, "per_page": 10},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 10
            assert data["page"] == 2

    @pytest.mark.asyncio
    async def test_user_can_filter_history_by_notification_type(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that user can filter notification history by type"""
        from app.main import app
        from app.models.notification import NotificationHistory

        # Create different notification types
        for notif_type in [NotificationType.CHECKOUT_RECEIPT, NotificationType.DUE_DATE_REMINDER, NotificationType.OVERDUE_NOTICE]:
            for i in range(2):
                history = NotificationHistory(
                    user_id=test_patron.id,
                    notification_type=notif_type,
                    recipient_email=test_patron.email,
                    subject=f"Test {notif_type.value}",
                    sent_at=datetime.now(),
                    success=True,
                )
                test_db.add(history)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Filter by notification type
            response = await client.get(
                "/api/v1/notifications/history",
                params={"notification_type": "overdue_notice"},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data["items"]) == 2
            for item in data["items"]:
                assert item["notification_type"] == "overdue_notice"


class TestNotificationAPIAuthentication:
    """Test notification API authentication requirements"""

    @pytest.mark.asyncio
    async def test_requires_authentication_to_access_preferences(self, test_db: AsyncSession):
        """Test that accessing preferences requires authentication"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Try without authentication
            response = await client.get("/api/v1/notifications/preferences")

            assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_requires_authentication_to_update_preferences(self, test_db: AsyncSession):
        """Test that updating preferences requires authentication"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Try without authentication
            response = await client.put(
                "/api/v1/notifications/preferences",
                json={"email_checkout_receipt": False}
            )

            assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_user_cannot_access_other_users_preferences(
        self, test_db: AsyncSession, test_patron: User, test_staff: User
    ):
        """Test that users cannot access other users' preferences"""
        from app.main import app

        # Create preferences for staff user
        prefs = NotificationPreferences(
            user_id=test_staff.id,
            email_checkout_receipt=False,
        )
        test_db.add(prefs)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login as patron
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Try to access staff user's preferences (should only see own)
            response = await client.get(
                f"/api/v1/notifications/preferences/{test_staff.id}",
                headers={"Authorization": f"Bearer {token}"}
            )

            # Should either return 403 or only show own preferences
            assert response.status_code in [403, 404]


class TestNotificationAPIEdgeCases:
    """Test notification API edge cases"""

    @pytest.mark.asyncio
    async def test_handles_empty_notification_history(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that empty notification history is handled gracefully"""
        from app.main import app

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Get notification history (empty)
            response = await client.get(
                "/api/v1/notifications/history",
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["items"] == []
            assert data["total"] == 0

    @pytest.mark.asyncio
    async def test_partial_preference_update(
        self, test_db: AsyncSession, test_patron: User
    ):
        """Test that partial preference updates work correctly"""
        from app.main import app

        # Create initial preferences
        prefs = NotificationPreferences(
            user_id=test_patron.id,
            email_checkout_receipt=True,
            email_due_date_reminder=True,
            due_date_reminder_days=2,
        )
        test_db.add(prefs)
        await test_db.commit()

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Login
            login_response = await client.post(
                "/api/v1/auth/login",
                json={"email": test_patron.email, "password": "TestPassword123!"}
            )
            token = login_response.json()["access_token"]

            # Update only one field
            response = await client.patch(
                "/api/v1/notifications/preferences",
                json={"email_checkout_receipt": False},
                headers={"Authorization": f"Bearer {token}"}
            )

            assert response.status_code == 200
            data = response.json()
            assert data["email_checkout_receipt"] is False
            # Other fields should remain unchanged
            assert data["email_due_date_reminder"] is True
            assert data["due_date_reminder_days"] == 2
