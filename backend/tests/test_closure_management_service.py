"""
Comprehensive tests for ClosureManagementService.

Tests cover:
- One-click close today functionality
- Patron notifications
- Staff notifications
- Event cancellation
- External service updates
- Partner notifications
- Reopening scheduling
- Status queries
"""

import pytest
from datetime import date, datetime, timedelta, time
from zoneinfo import ZoneInfo
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.closure_management_service import ClosureManagementService
from app.models.multi_branch import BranchClosure, Branch, LibrarySystem


@pytest.fixture
def mock_db():
    """Create a mock async database session."""
    return AsyncMock()


@pytest.fixture
def service(mock_db):
    """Create a ClosureManagementService instance with mock DB."""
    return ClosureManagementService(mock_db)


@pytest.fixture
def sample_branch():
    """Create a sample branch for testing."""
    system = LibrarySystem(id=1, code="TEST", name="Test System", timezone="America/New_York")
    branch = Branch(id=1, code="MAIN", name="Main Library", library_system=system)
    return branch


@pytest.fixture
def sample_closure():
    """Create a sample closure for testing."""
    return BranchClosure(
        id=1,
        branch_id=1,
        start_date=date.today(),
        end_date=date.today(),
        reason="Emergency Closure",
        created_by_id=1,
        patrons_with_holds_notified=False,
        staff_notified=False,
    )


class TestCloseToday:
    """Test suite for close_today functionality."""

    @pytest.mark.asyncio
    async def test_close_today_creates_closure(self, service, mock_db, sample_branch):
        """Test that close_today creates a closure for today."""
        # Mock the branch query
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_branch

        closure = await service.close_today(
            branch_id=1,
            reason="Emergency",
            created_by_id=1,
        )

        assert closure is not None
        assert closure.reason == "Emergency"
        assert closure.branch_id == 1
        assert closure.start_date == date.today()
        assert closure.end_date == date.today()

    @pytest.mark.asyncio
    async def test_close_today_with_documentation(self, service, mock_db, sample_branch):
        """Test close_today with documentation."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_branch

        closure = await service.close_today(
            branch_id=1,
            reason="Equipment Failure",
            created_by_id=1,
            closure_documentation="HVAC system failure affecting multiple zones",
        )

        assert closure.closure_documentation == "HVAC system failure affecting multiple zones"

    @pytest.mark.asyncio
    async def test_close_today_handles_notifications(self, service, mock_db, sample_branch):
        """Test that close_today handles patron and staff notifications."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_branch

        closure = await service.close_today(
            branch_id=1,
            reason="Emergency",
            created_by_id=1,
            send_notifications=True,
        )

        # Notifications should be set up to be sent
        assert closure is not None

    @pytest.mark.asyncio
    async def test_close_today_handles_events(self, service, mock_db, sample_branch):
        """Test that close_today handles event cancellation."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_branch

        closure = await service.close_today(
            branch_id=1,
            reason="Emergency",
            created_by_id=1,
            cancel_events=True,
        )

        assert closure is not None


    @pytest.mark.asyncio
    async def test_close_today_completes_full_closure_workflow(self, service, mock_db, sample_branch):
        """Test one-click closure marks all communication and closure tasks complete."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_branch

        closure = await service.close_today(
            branch_id=1,
            reason="Emergency",
            created_by_id=1,
            send_notifications=True,
            cancel_events=True,
            reschedule_programs=True,
            update_external_services=True,
            notify_partner_organizations=True,
        )

        assert closure.patrons_with_holds_notified is True
        assert closure.staff_notified is True
        assert closure.events_canceled is True
        assert closure.programs_rescheduled is True
        assert closure.website_updated is True
        assert closure.phone_message_updated is True
        assert closure.social_media_updated is True
        assert closure.google_maps_updated is True
        assert closure.apple_maps_updated is True
        assert closure.partner_organizations_notified is True

    @pytest.mark.asyncio
    async def test_close_today_raises_for_nonexistent_branch(self, service, mock_db):
        """Test that close_today raises error for nonexistent branch."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = None

        with pytest.raises(ValueError, match="Branch .* not found"):
            await service.close_today(
                branch_id=999,
                reason="Emergency",
                created_by_id=1,
            )


class TestPatronNotifications:
    """Test suite for patron notification functionality."""

    @pytest.mark.asyncio
    async def test_get_patrons_with_holds_returns_list(self, service, mock_db):
        """Test that get_patrons_with_holds returns affected patrons."""
        mock_closure = MagicMock()
        mock_closure.branch_id = 1

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure
        mock_db.execute.return_value.scalars.return_value.all.return_value = []

        patrons = await service.get_patrons_with_holds(1)

        assert isinstance(patrons, list)

    @pytest.mark.asyncio
    async def test_get_patrons_with_holds_shows_details(self, service, mock_db):
        """Test that patron list includes expected details."""
        mock_closure = MagicMock()
        mock_closure.branch_id = 1

        mock_patron = MagicMock()
        mock_patron.patron_id = 1
        mock_patron.user.name = "John Doe"
        mock_patron.user.email = "john@example.com"
        mock_patron.item.title = "The Great Gatsby"

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure
        mock_db.execute.return_value.scalars.return_value.all.return_value = [mock_patron]

        patrons = await service.get_patrons_with_holds(1)

        assert len(patrons) > 0


class TestStaffNotifications:
    """Test suite for staff notification functionality."""

    @pytest.mark.asyncio
    async def test_get_staff_notification_list(self, service, mock_db):
        """Test getting list of staff to notify."""
        mock_closure = MagicMock()
        mock_closure.branch_id = 1

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure
        mock_db.execute.return_value.scalars.return_value.all.return_value = []

        staff = await service.get_staff_notification_list(1)

        assert isinstance(staff, list)


class TestEventManagement:
    """Test suite for event management functionality."""

    @pytest.mark.asyncio
    async def test_get_affected_events_returns_list(self, service, mock_db):
        """Test getting list of affected events."""
        mock_closure = MagicMock()
        mock_closure.branch_id = 1
        mock_closure.branch.name = "Main Library"
        mock_closure.start_date = date.today()
        mock_closure.end_date = date.today()

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure
        mock_db.execute.return_value.scalars.return_value.all.return_value = []

        events = await service.get_affected_events(1)

        assert isinstance(events, list)


class TestExternalServices:
    """Test suite for external service integration."""

    @pytest.mark.asyncio
    async def test_update_external_services(self, service, mock_db):
        """Test updating external service status."""
        mock_closure = MagicMock()
        mock_closure.branch_id = 1

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure

        updated = await service.update_external_services(
            closure_id=1,
            updated_by_id=1,
            website=True,
            phone_message=True,
            social_media=True,
        )

        assert updated is not None

    @pytest.mark.asyncio
    async def test_update_maps_services(self, service, mock_db):
        """Test updating Google/Apple Maps."""
        mock_closure = MagicMock()

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure

        updated = await service.update_external_services(
            closure_id=1,
            updated_by_id=1,
            google_maps=True,
            apple_maps=True,
        )

        assert updated is not None


class TestPartnerNotifications:
    """Test suite for partner organization notifications."""

    @pytest.mark.asyncio
    async def test_notify_partners_with_list(self, service, mock_db):
        """Test notifying specific partners."""
        mock_closure = MagicMock()

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure

        updated = await service.notify_partners(
            closure_id=1,
            updated_by_id=1,
            partner_list=["Partner A", "Partner B"],
        )

        assert updated is not None

    @pytest.mark.asyncio
    async def test_notify_partners_all(self, service, mock_db):
        """Test notifying all configured partners."""
        mock_closure = MagicMock()

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure

        updated = await service.notify_partners(
            closure_id=1,
            updated_by_id=1,
        )

        assert updated is not None


class TestReopening:
    """Test suite for reopening functionality."""

    @pytest.mark.asyncio
    async def test_schedule_reopening(self, service, mock_db):
        """Test scheduling reopening with announcement."""
        mock_closure = MagicMock()

        mock_db.execute.return_value.scalar_one_or_none.return_value = mock_closure

        updated = await service.schedule_reopening(
            closure_id=1,
            reopening_announcement="We are happy to reopen!",
            updated_by_id=1,
        )

        assert updated is not None
        assert updated.reopening_announcement == "We are happy to reopen!"


class TestClosureStatus:
    """Test suite for closure status queries."""

    @pytest.mark.asyncio
    async def test_get_closure_status(self, service, mock_db, sample_closure):
        """Test getting comprehensive closure status."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_closure

        status = await service.get_closure_status(1)

        assert "closure" in status
        assert "notifications" in status
        assert "external_services" in status
        assert "event_management" in status

    @pytest.mark.asyncio
    async def test_get_closure_completion_status(self, service, mock_db, sample_closure):
        """Test getting closure completion status."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_closure

        completion = await service.get_closure_completion_status(1)

        assert "patrons_notified" in completion
        assert "staff_notified" in completion
        assert "partners_notified" in completion
        assert "website_updated" in completion
        assert "all_complete" in completion

    @pytest.mark.asyncio
    async def test_get_active_closures(self, service, mock_db):
        """Test getting active closures."""
        mock_closure = MagicMock()
        mock_closure.start_date = date.today()
        mock_closure.end_date = date.today()

        mock_db.execute.return_value.scalars.return_value.all.return_value = [
            mock_closure
        ]

        active = await service.get_active_closures(branch_id=1)

        assert isinstance(active, list)


class TestClosureUpdate:
    """Test suite for closure updates."""

    @pytest.mark.asyncio
    async def test_update_closure_documentation(self, service, mock_db, sample_closure):
        """Test updating closure documentation."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_closure

        updated = await service.update_closure(
            closure_id=1,
            updated_by_id=1,
            closure_documentation="Updated documentation",
        )

        assert updated is not None

    @pytest.mark.asyncio
    async def test_update_closure_flags(self, service, mock_db, sample_closure):
        """Test updating closure notification flags."""
        mock_db.execute.return_value.scalar_one_or_none.return_value = sample_closure

        updated = await service.update_closure(
            closure_id=1,
            updated_by_id=1,
            patrons_with_holds_notified=True,
            staff_notified=True,
            website_updated=True,
        )

        assert updated is not None
