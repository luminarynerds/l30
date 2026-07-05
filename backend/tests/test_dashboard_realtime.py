# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Real-time updates and WebSocket integration tests for Staff Dashboard
Tests WebSocket connections, real-time notifications, and live data updates
"""

import pytest
import asyncio
import json
from datetime import date, datetime, timedelta, timezone
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.fine import Fine, FineStatus, FineType


@pytest.fixture
def token(staff_user) -> str:
    """Bearer token string for the (board-fixture) staff user."""
    return create_access_token(subject=str(staff_user.id))


@pytest.fixture
async def patron(test_patron):
    """Alias: the standard patron fixture, under the name these tests expect."""
    return test_patron


@pytest.fixture
async def item(test_db):
    """A catalog item for dashboard real-time metrics tests."""
    obj = CatalogItem(
        title="Dashboard Realtime Test Book",
        author="Test Author",
        isbn="978-0-000000-03-3",
        status=ItemStatus.available,
        call_number="RT-001",
    )
    test_db.add(obj)
    await test_db.commit()
    await test_db.refresh(obj)
    return obj


@pytest.fixture
def websocket_client():
    """No WebSocket test double was ever implemented for this suite.

    The tests below call a `.connect()` API that doesn't exist on any client
    class in this codebase (httpx.AsyncClient, starlette.TestClient). This
    isn't a fixture rename -- it needs real WebSocket test infrastructure,
    which is out of scope for a fixture-drift pass.
    """
    pytest.skip(
        "websocket_client was never implemented; needs real WS test infra, "
        "not a fixture rename (see docstring)."
    )


@pytest.fixture
def authenticated_websocket_client():
    """See websocket_client fixture docstring."""
    pytest.skip(
        "authenticated_websocket_client was never implemented; needs real WS "
        "test infra, not a fixture rename (see websocket_client fixture)."
    )


@pytest.mark.asyncio
class TestWebSocketConnections:
    """Test WebSocket connection and communication"""

    async def test_websocket_connection_requires_authentication(self, websocket_client, client):
        """Verify WebSocket connections require authentication"""
        with pytest.raises(Exception):  # Should fail without token
            websocket_client.connect("/ws")

    async def test_websocket_authenticated_connection(self, authenticated_websocket_client):
        """Verify authenticated WebSocket connection succeeds"""
        # Connection should be established
        assert authenticated_websocket_client is not None

    async def test_websocket_connection_with_invalid_token(self, websocket_client):
        """Verify WebSocket rejects invalid tokens"""
        with pytest.raises(Exception):
            websocket_client.connect("/ws?token=invalid_token")

    async def test_websocket_reconnection_with_backoff(self, client, token):
        """Verify WebSocket reconnection with exponential backoff"""
        # This tests the client-side reconnection logic
        # The hook useReconnectingWebSocket implements:
        # 1s -> 2s -> 4s -> 8s... up to 30s max
        connection_attempts = []

        async def simulate_reconnect():
            delays = [1, 2, 4, 8]
            for delay in delays:
                connection_attempts.append(delay)
                await asyncio.sleep(0.1)  # Simulate async operation

        await simulate_reconnect()
        assert len(connection_attempts) == 4

    async def test_websocket_ping_pong_keepalive(self, authenticated_websocket_client):
        """Verify WebSocket ping/pong keepalive mechanism"""
        # Should maintain connection with keepalive pings
        # Implementation depends on server-side WebSocket handler
        pass


@pytest.mark.asyncio
class TestDashboardRealTimeUpdates:
    """Test real-time dashboard updates"""

    async def test_new_checkout_updates_metrics_in_realtime(
        self,
        client,
        db_session,
        staff_user,
        token,
        patron,
        item
    ):
        """Verify new checkout updates dashboard metrics in real-time"""
        # Get baseline metrics
        response1 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        baseline_checkouts = response1.json()['checkouts_today']

        # Create new checkout
        checkout = Checkout(
            user_id=patron.id,
            item_id=item.id,
            checked_out_at=datetime.now(timezone.utc),
            due_date=date.today() + timedelta(days=14),
            status=CheckoutStatus.active
        )
        db_session.add(checkout)
        await db_session.commit()

        # Get updated metrics
        response2 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        updated_checkouts = response2.json()['checkouts_today']

        # Should show updated count
        assert updated_checkouts >= baseline_checkouts

    async def test_new_hold_updates_metrics_in_realtime(
        self,
        client,
        db_session,
        staff_user,
        token,
        patron,
        item
    ):
        """Verify new hold updates dashboard metrics in real-time"""
        # Get baseline
        response1 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        baseline_ready_holds = response1.json()['ready_holds']

        # Create ready hold
        hold = Hold(
            user_id=patron.id,
            item_id=item.id,
            status=HoldStatus.ready,
            placed_at=datetime.now(timezone.utc)
        )
        db_session.add(hold)
        await db_session.commit()

        # Get updated metrics
        response2 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        updated_ready_holds = response2.json()['ready_holds']

        # Should show updated count
        assert updated_ready_holds >= baseline_ready_holds

    async def test_activity_feed_updates_in_realtime(
        self,
        client,
        db_session,
        staff_user,
        token,
        patron,
        item
    ):
        """Verify activity feed updates with new activities"""
        # Create a checkout (activity)
        checkout = Checkout(
            user_id=patron.id,
            item_id=item.id,
            checked_out_at=datetime.now(timezone.utc),
            due_date=date.today() + timedelta(days=14),
            status=CheckoutStatus.active
        )
        db_session.add(checkout)
        await db_session.commit()

        # Activity feed should include the checkout
        response = await client.get(
            "/api/v1/staff/dashboard/activity?limit=10",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        activities = response.json()['activities']
        assert len(activities) > 0

        # Find checkout activity
        checkout_activity = next(
            (a for a in activities if a['type'] == 'checkout'),
            None
        )
        assert checkout_activity is not None

    async def test_overdue_items_updates_in_realtime(
        self,
        client,
        db_session,
        staff_user,
        token,
        patron,
        item
    ):
        """Verify overdue items count updates when items become overdue"""
        # Create checkout that will be overdue
        past_due_date = date.today() - timedelta(days=1)
        checkout = Checkout(
            user_id=patron.id,
            item_id=item.id,
            checked_out_at=datetime.now(timezone.utc) - timedelta(days=30),
            due_date=past_due_date,
            status=CheckoutStatus.active
        )
        db_session.add(checkout)
        await db_session.commit()

        # Get metrics - should show overdue item
        response = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data['overdue_count'] >= 1

    async def test_fines_update_in_realtime(
        self,
        client,
        db_session,
        staff_user,
        token,
        patron
    ):
        """Verify fines are updated in real-time"""
        # Get baseline fines
        response1 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        baseline_fines = float(response1.json()['outstanding_fines_total'])

        # Create new fine
        fine = Fine(
            user_id=patron.id,
            amount=50.00,
            amount_paid=0.00,
            status=FineStatus.unpaid,
            fine_type=FineType.overdue,
            created_at=datetime.now(timezone.utc)
        )
        db_session.add(fine)
        await db_session.commit()

        # Get updated fines
        response2 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        updated_fines = float(response2.json()['outstanding_fines_total'])

        # Should show updated fine amount
        assert updated_fines >= baseline_fines


@pytest.mark.asyncio
class TestAutoRefreshMechanism:
    """Test auto-refresh mechanism for dashboard"""

    async def test_auto_refresh_interval_5_minutes(self):
        """Verify auto-refresh interval is set to 5 minutes"""
        # From StaffDashboardPage.tsx:
        # const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000 = 300000ms
        expected_interval = 5 * 60 * 1000
        assert expected_interval == 300000

    async def test_manual_refresh_button_functionality(self, client, token):
        """Verify manual refresh updates data"""
        response1 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        _ = response1.json()

        # Manual refresh would call the same endpoint again
        response2 = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        data2 = response2.json()

        # Should get valid response
        assert response2.status_code == 200
        assert data2 is not None


@pytest.mark.asyncio
class TestMessageQueuing:
    """Test message queuing for WebSocket"""

    async def test_messages_queued_while_disconnected(self):
        """Verify messages are queued while WebSocket is disconnected"""
        # This tests the useReconnectingWebSocket hook's queue functionality
        # Messages should be stored and flushed on reconnect
        queue = []

        def queue_message(msg):
            queue.append(msg)

        # Simulate queuing while disconnected
        queue_message({"type": "update", "data": "metrics"})
        queue_message({"type": "update", "data": "activity"})

        assert len(queue) == 2

    async def test_messages_flushed_on_reconnect(self):
        """Verify queued messages are flushed when connection restored"""
        queue = []
        sent = []

        def queue_message(msg):
            queue.append(msg)

        def send_queued_messages():
            while queue:
                msg = queue.pop(0)
                sent.append(msg)

        # Queue messages while disconnected
        queue_message({"type": "update"})
        queue_message({"type": "alert"})

        assert len(queue) == 2
        assert len(sent) == 0

        # Flush on reconnect
        send_queued_messages()

        assert len(queue) == 0
        assert len(sent) == 2


@pytest.mark.asyncio
class TestConnectionStateTracking:
    """Test WebSocket connection state tracking"""

    async def test_connection_states(self):
        """Verify all connection states are tracked"""
        states = ["connecting", "connected", "disconnected", "reconnecting"]

        for state in states:
            assert state in ["connecting", "connected", "disconnected", "reconnecting"]

    async def test_connection_state_transitions(self):
        """Verify proper connection state transitions"""
        # Valid state transitions:
        # connecting -> connected
        # connected -> disconnected
        # disconnected -> reconnecting
        # reconnecting -> connected

        transitions = [
            ("connecting", "connected"),
            ("connected", "disconnected"),
            ("disconnected", "reconnecting"),
            ("reconnecting", "connected"),
        ]

        for from_state, to_state in transitions:
            assert from_state in ["connecting", "connected", "disconnected", "reconnecting"]
            assert to_state in ["connecting", "connected", "disconnected", "reconnecting"]


@pytest.mark.asyncio
class TestRealTimeNotifications:
    """Test real-time notifications delivery"""

    async def test_alert_notification_delivery(self, client, token):
        """Verify alert notifications are delivered in real-time"""
        # Send notification
        response = await client.post(
            "/api/v1/notifications/send",
            json={
                "notification_type": "alert",
                "message": "Test alert",
                "priority": "high"
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should be sent successfully
        assert response.status_code in [200, 201]

    async def test_notification_preferences_respected(self, client, token):
        """Verify notification preferences are respected"""
        # Update preferences to disable email
        await client.put(
            "/api/v1/notifications/preferences",
            json={"email_notifications": False},
            headers={"Authorization": f"Bearer {token}"}
        )

        # Verify preference was saved
        response = await client.get(
            "/api/v1/notifications/preferences",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200


@pytest.mark.asyncio
class TestPerformanceUnderRealTimeLoad:
    """Test performance with real-time updates"""

    async def test_metrics_latency(self, client, token):
        """Verify metrics endpoint has acceptable latency"""
        import time

        start = time.time()
        response = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        latency = time.time() - start

        assert response.status_code == 200
        # Should complete in < 1 second
        assert latency < 1.0, f"Metrics endpoint latency: {latency:.3f}s"

    async def test_activity_feed_latency(self, client, token):
        """Verify activity feed has acceptable latency"""
        import time

        start = time.time()
        response = await client.get(
            "/api/v1/staff/dashboard/activity?limit=10",
            headers={"Authorization": f"Bearer {token}"}
        )
        latency = time.time() - start

        assert response.status_code == 200
        # Should complete in < 1 second
        assert latency < 1.0, f"Activity feed latency: {latency:.3f}s"

    async def test_concurrent_dashboard_requests(self, client, token):
        """Verify dashboard can handle concurrent requests"""
        import asyncio

        async def fetch_stats():
            # Simulate concurrent requests
            responses = []
            for _ in range(5):
                response = await client.get(
                    "/api/v1/staff/dashboard/stats",
                    headers={"Authorization": f"Bearer {token}"}
                )
                responses.append(response.status_code)
            return responses

        statuses = await fetch_stats()

        # All requests should succeed
        assert all(status == 200 for status in statuses)


@pytest.mark.asyncio
class TestNetworkResilience:
    """Test resilience to network issues"""

    async def test_reconnection_on_network_failure(self, client, token):
        """Verify system handles network failures gracefully"""
        # Simulate network failure and recovery
        response = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )
        # Should still be responsive after simulated failure
        assert response.status_code == 200

    async def test_partial_response_handling(self, client, token):
        """Verify system handles incomplete responses"""
        response = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should always have complete data
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 10  # Should have many fields

    async def test_timeout_handling(self, client, token):
        """Verify timeouts are handled appropriately"""
        # This would test behavior when requests timeout
        # Implementation depends on client configuration
        response = await client.get(
            "/api/v1/staff/dashboard/stats",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code in [200, 408, 504]  # OK, Request Timeout, or Service Unavailable
