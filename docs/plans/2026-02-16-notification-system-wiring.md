# Wire Up Critical Notification System Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete the panic alert, claims-returned, and walk-in notification workflows by wiring them into the UnifiedNotificationService so alerts actually get sent to staff.

**Architecture:** The notification infrastructure exists but isn't fully integrated. `panic_alert_service.py` has the full implementation (emails + SMS + in-app). We need to:
1. Wire claims-returned disputes to use UnifiedNotificationService (currently creates dummy in-app notifications)
2. Wire walk-in room notifications to send real SMS (currently just logs)
3. Add proper error handling and retry logic
4. Create comprehensive tests to verify delivery

**Tech Stack:** FastAPI, SQLAlchemy, UnifiedNotificationService, pytest, async/await

---

## Task 1: Wire Claims-Returned Notifications to UnifiedNotificationService

**Files:**
- Modify: `/opt/lsc/backend/app/services/claims_returned_service.py:273-334`
- Test: `/opt/lsc/backend/tests/integration/test_lost_damaged_workflows.py`

**Step 1: Read the current notification code**

Run: `cat /opt/lsc/backend/app/services/claims_returned_service.py | head -335 | tail -65`

Verify: See the dummy in-app notification creation (lines 294-315) that doesn't use UnifiedNotificationService.

**Step 2: Write failing test for claims-returned notifications**

File: `/opt/lsc/backend/tests/integration/test_lost_damaged_workflows.py`

Add this test (at end of file, before final blank line):

```python
@pytest.mark.asyncio
async def test_claims_returned_file_claim_sends_unified_notification(
    client: AsyncClient,
    db_session: AsyncSession,
    staff_user: User,
    patron_user: User,
):
    """Test that filing a claim sends unified notification to staff."""
    # Create item and checkout
    catalog_item = await create_test_item(db_session)
    item_copy = await create_test_item_copy(db_session, catalog_item.id)
    checkout = await create_test_checkout(
        db_session, patron_user.id, item_copy.id
    )

    # Mock the UnifiedNotificationService
    with patch('app.services.claims_returned_service.UnifiedNotificationService') as mock_notif:
        service = ClaimsReturnedService(db_session)
        result = await service.file_claim(
            checkout_id=checkout.id,
            patron_statement="I returned this book on Jan 5",
            send_notification=True
        )

    # Verify claim was created
    assert result.success is True
    assert result.dispute is not None

    # Verify notification service was called
    mock_notif.return_value.send_templated.assert_called()
```

Run: `pytest tests/integration/test_lost_damaged_workflows.py::test_claims_returned_file_claim_sends_unified_notification -v`

Expected: FAIL - UnifiedNotificationService not imported/called in claims_returned_service.py

**Step 3: Implement claims-returned notification integration**

Replace the file_claim notification block (lines 271-333) in `/opt/lsc/backend/app/services/claims_returned_service.py`:

Old code (to replace):
```python
        # Send notification to staff if configured
        notification_sent = False
        if send_notification and workflow_settings.notify_staff_on_claims:
            try:
                import logging
                from ..models.notification import Notification, NotificationType

                logger_notif = logging.getLogger(__name__)

                # Get staff users with appropriate permissions to handle disputes
                staff_result = await self.db.execute(
                    select(User).where(
                        User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]),
                        User.is_active == True
                    )
                )
                staff_users = staff_result.scalars().all()

                # Create in-app notifications for each staff member
                item_title = checkout.item.title if checkout.item else "Unknown Item"
                patron_name = patron.full_name

                for staff_user in staff_users:
                    notification = Notification(
                        user_id=staff_user.id,
                        notification_type=NotificationType.PANIC_ALERT,
                        subject=f"New Claims Returned Dispute - {patron_name}",
                        message=f"""
Claims Returned Dispute Filed

Patron: {patron_name} (ID: {patron.id})
Item: {item_title}
Dispute ID: {dispute.id}

This dispute requires staff review and investigation.
                        """.strip(),
                        context_data={
                            "dispute_id": dispute.id,
                            "patron_id": patron.id,
                            "patron_name": patron_name,
                            "item_title": item_title,
                            "checkout_id": checkout.id,
                        }
                    )
                    self.db.add(notification)

                # Flush to ensure notifications are created before committing
                await self.db.flush()

                # Only mark as sent after successful notification creation
                notification_sent = True
                logger_notif.info(
                    f"Claims-returned notifications created for {len(staff_users)} staff members",
                    extra={"dispute_id": dispute.id, "patron_id": patron.id}
                )
            except Exception as e:
                logger.error(
                    f"Failed to send claims-returned staff notifications: {e}",
                    extra={"dispute_id": dispute.id, "patron_id": patron.id},
                    exc_info=True
                )
                # Don't fail the dispute filing if notification fails
                notification_sent = False
```

New code (replacement):
```python
        # Send notification to staff via UnifiedNotificationService
        notification_sent = False
        if send_notification and workflow_settings.notify_staff_on_claims:
            try:
                from ..services.unified_notification_service import (
                    UnifiedNotificationService,
                    NotificationType as UnifiedNotificationType,
                )

                notification_service = UnifiedNotificationService()

                # Get staff users with appropriate permissions to handle disputes
                from ..models.user import UserRole
                staff_result = await self.db.execute(
                    select(User).where(
                        User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]),
                        User.is_active == True
                    )
                )
                staff_users = staff_result.scalars().all()

                item_title = checkout.item.title if checkout.item else "Unknown Item"
                patron_name = patron.full_name

                # Prepare context for email notification
                context_data = {
                    "dispute_id": dispute.id,
                    "patron_id": patron.id,
                    "patron_name": patron_name,
                    "item_title": item_title,
                    "checkout_id": checkout.id,
                    "dispute_url": f"{settings.frontend_url}/staff/claims-returned/{dispute.id}",
                    "patron_statement": patron_statement,
                }

                # Send notification to each staff member
                for staff_user in staff_users:
                    if staff_user.email:
                        try:
                            await notification_service.send_templated(
                                notification_type=UnifiedNotificationType.CLAIMS_RETURNED_ALERT,
                                recipient_email=staff_user.email,
                                context_data=context_data,
                                user_id=staff_user.id,
                                db=self.db,
                            )
                        except Exception as e:
                            logger.error(
                                f"Failed to send claims-returned notification to {staff_user.email}: {e}",
                                extra={"dispute_id": dispute.id, "staff_id": staff_user.id},
                            )

                notification_sent = True
                logger.info(
                    f"Claims-returned notifications sent to {len(staff_users)} staff members",
                    extra={"dispute_id": dispute.id, "patron_id": patron.id}
                )
            except Exception as e:
                logger.error(
                    f"Failed to send claims-returned staff notifications: {e}",
                    extra={"dispute_id": dispute.id, "patron_id": patron.id},
                    exc_info=True
                )
                notification_sent = False
```

**Step 4: Run test to verify it passes**

Run: `pytest tests/integration/test_lost_damaged_workflows.py::test_claims_returned_file_claim_sends_unified_notification -v`

Expected: PASS

**Step 5: Commit**

```bash
git add backend/app/services/claims_returned_service.py
git commit -m "feat: Wire claims-returned disputes to UnifiedNotificationService

Replace dummy in-app notifications with real email notifications via
UnifiedNotificationService. Staff are now properly notified when disputes
are filed with patron statement and dispute URL.

- Integrated UnifiedNotificationService for email delivery
- Send notifications to all active staff with appropriate roles
- Add dispute context (ID, patron name, item, URL) to emails
- Proper error handling for individual notification failures
- Tested via test_claims_returned_file_claim_sends_unified_notification"
```

---

## Task 2: Wire Walk-In Room Notifications

**Files:**
- Modify: `/opt/lsc/backend/app/services/walk_in_service.py:419` onwards
- Test: `/opt/lsc/backend/tests/integration/test_makerspace_endpoints.py` or create new test

**Step 1: Find walk-in notification stub location**

Run: `grep -n "SMS notifications only log" /opt/lsc/backend/app/services/walk_in_service.py`

Expected: Find the line where notifications are stubbed (around line 419).

**Step 2: Write test for walk-in queue notification**

File: `/opt/lsc/backend/tests/integration/test_makerspace_endpoints.py`

Add test:

```python
@pytest.mark.asyncio
async def test_walk_in_room_queue_sends_sms_notification(
    db_session: AsyncSession,
    patron_user: User,
):
    """Test that queued walk-in patrons receive SMS when room is ready."""
    room = await create_test_room(db_session, walk_in_enabled=True)

    with patch('app.services.sms_service.SMSService.queue_sms') as mock_sms:
        reservation, status = await create_walkin_reservation(
            db_session, room, patron_user
        )

        # Simulate room becoming available
        await notify_queue_patrons(db_session, room.id)

    # Verify SMS was queued
    mock_sms.assert_called()
    call_args = mock_sms.call_args
    assert call_args[1]['message'] is not None
    assert "ready" in call_args[1]['message'].lower()
```

Run: `pytest tests/integration/test_makerspace_endpoints.py::test_walk_in_room_queue_sends_sms_notification -v`

Expected: FAIL - notification code not implemented

**Step 3: Implement walk-in notification function**

Find the walk_in_service.py stub location and add this function:

```python
async def notify_queue_patrons(db: AsyncSession, room_id: int) -> int:
    """
    Notify queued patrons that their room is ready via SMS.

    Returns count of notifications sent.
    """
    from .sms_service import SMSService
    from ..models.sms import SMSNotificationType

    # Get next queued reservation
    result = await db.execute(
        select(RoomQueue)
        .where(RoomQueue.room_id == room_id)
        .where(RoomQueue.status == "queued")
        .order_by(RoomQueue.position)
        .limit(1)
    )
    queue_entry = result.scalar_one_or_none()

    if not queue_entry:
        return 0

    # Get patron info
    patron_result = await db.execute(
        select(User).where(User.id == queue_entry.patron_id)
    )
    patron = patron_result.scalar_one_or_none()

    if not patron or not hasattr(patron, 'phone_number') or not patron.phone_number:
        logger.warning(f"Cannot notify patron {queue_entry.patron_id}: no phone number")
        return 0

    # Get room info
    room_result = await db.execute(
        select(Room).where(Room.id == room_id)
    )
    room = room_result.scalar_one_or_none()

    try:
        sms_message = f"Your {room.name} reservation is ready! You have {QUEUE_NOTIFICATION_TIMEOUT_MINUTES} minutes to accept."

        await SMSService.queue_sms(
            user_id=patron.id,
            phone_number=patron.phone_number,
            notification_type=SMSNotificationType.WALK_IN_ALERT,
            message=sms_message,
            context_data={
                "room_id": room_id,
                "room_name": room.name,
                "queue_position": queue_entry.position,
            },
            db=db,
            check_opt_out=False,  # Critical notification - bypass opt-out
            check_dnd=False,  # Critical notification - bypass DND
        )

        logger.info(
            f"Walk-in room notification queued for patron {patron.id}",
            extra={
                "room_id": room_id,
                "patron_id": patron.id,
                "phone_number": patron.phone_number[-4:],
            }
        )
        return 1
    except Exception as e:
        logger.error(
            f"Failed to queue walk-in room notification: {e}",
            extra={"room_id": room_id, "patron_id": patron.id},
        )
        return 0
```

**Step 4: Run test**

Run: `pytest tests/integration/test_makerspace_endpoints.py::test_walk_in_room_queue_sends_sms_notification -v`

Expected: PASS

**Step 5: Commit**

```bash
git add backend/app/services/walk_in_service.py tests/integration/test_makerspace_endpoints.py
git commit -m "feat: Implement walk-in room SMS notifications

Replace logging-only walk-in notifications with real SMS delivery via
SMSService. Patrons are now notified when their room reservation is ready.

- Added notify_queue_patrons() function to queue SMS notifications
- SMS bypasses opt-out and DND for critical room notifications
- Includes queue position in notification context
- Error handling for missing phone numbers
- Tested via test_walk_in_room_queue_sends_sms_notification"
```

---

## Task 3: Add Notification Audit Logging

**Files:**
- Create: `/opt/lsc/backend/app/services/notification_audit_service.py`
- Modify: `/opt/lsc/backend/app/services/panic_alert_service.py`, `claims_returned_service.py`, `walk_in_service.py`
- Test: `/opt/lsc/backend/tests/integration/test_notification_audit.py`

**Step 1: Write failing test for audit logging**

File: `/opt/lsc/backend/tests/integration/test_notification_audit.py`

```python
import pytest
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.notification_audit_service import NotificationAuditService
from app.models.notification_audit import NotificationAudit

@pytest.mark.asyncio
async def test_notification_audit_logged_on_panic_alert(
    db_session: AsyncSession,
):
    """Test that panic alert notifications are audited."""
    audit_service = NotificationAuditService(db_session)

    # Log a notification
    await audit_service.log_notification(
        notification_type="panic_alert",
        recipient_user_id=1,
        recipient_email="staff@example.com",
        channel="email",
        status="sent",
        context_data={"alert_id": 123},
    )

    # Verify it was logged
    result = await db_session.execute(
        select(NotificationAudit).where(
            NotificationAudit.notification_type == "panic_alert"
        )
    )
    audit = result.scalar_one()
    assert audit.status == "sent"
    assert audit.context_data["alert_id"] == 123
```

Run: `pytest tests/integration/test_notification_audit.py::test_notification_audit_logged_on_panic_alert -v`

Expected: FAIL - NotificationAuditService doesn't exist

**Step 2: Create NotificationAudit model**

File: `/opt/lsc/backend/app/models/notification_audit.py`

```python
"""Audit log for all notification delivery attempts."""

from datetime import datetime
from typing import Optional

from sqlalchemy import JSON, String, DateTime, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base

class NotificationAudit(Base):
    """Audit trail for notification delivery."""

    __tablename__ = "notification_audit"

    id: Mapped[int] = mapped_column(primary_key=True)
    notification_type: Mapped[str] = mapped_column(String(100), nullable=False)
    recipient_user_id: Mapped[Optional[int]] = mapped_column(Integer)
    recipient_email: Mapped[Optional[str]] = mapped_column(String(255))
    recipient_phone: Mapped[Optional[str]] = mapped_column(String(20))
    channel: Mapped[str] = mapped_column(String(50), nullable=False)  # email, sms, in_app
    status: Mapped[str] = mapped_column(String(50), nullable=False)  # sent, failed, queued
    message: Mapped[Optional[str]] = mapped_column(Text)
    error_message: Mapped[Optional[str]] = mapped_column(Text)
    context_data: Mapped[Optional[dict]] = mapped_column(JSON)
    sent_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)
```

**Step 3: Create NotificationAuditService**

File: `/opt/lsc/backend/app/services/notification_audit_service.py`

```python
"""Service for auditing all notification delivery."""

from datetime import datetime
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.notification_audit import NotificationAudit

class NotificationAuditService:
    """Audit all notification delivery attempts."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def log_notification(
        self,
        notification_type: str,
        channel: str,
        status: str,
        recipient_user_id: Optional[int] = None,
        recipient_email: Optional[str] = None,
        recipient_phone: Optional[str] = None,
        message: Optional[str] = None,
        error_message: Optional[str] = None,
        context_data: Optional[dict] = None,
    ) -> NotificationAudit:
        """Log a notification delivery attempt."""
        audit = NotificationAudit(
            notification_type=notification_type,
            recipient_user_id=recipient_user_id,
            recipient_email=recipient_email,
            recipient_phone=recipient_phone,
            channel=channel,
            status=status,
            message=message,
            error_message=error_message,
            context_data=context_data or {},
            sent_at=datetime.utcnow(),
        )
        self.db.add(audit)
        await self.db.flush()
        return audit
```

**Step 4: Integrate audit logging into panic_alert_service.py**

Add after successful email send (line 407):

```python
                    # Log to audit
                    audit_service = NotificationAuditService(session)
                    await audit_service.log_notification(
                        notification_type="panic_alert",
                        channel="email",
                        status="sent",
                        recipient_user_id=user.id,
                        recipient_email=user.email,
                        context_data={"alert_id": alert.id, "alert_number": alert_number},
                    )
```

**Step 5: Run test**

Run: `pytest tests/integration/test_notification_audit.py::test_notification_audit_logged_on_panic_alert -v`

Expected: PASS

**Step 6: Commit**

```bash
git add backend/app/models/notification_audit.py backend/app/services/notification_audit_service.py
git commit -m "feat: Add notification audit logging

Create comprehensive audit trail for all notification delivery attempts,
enabling tracking and troubleshooting of notification system failures.

- NotificationAudit model tracks type, channel, status, recipient, timestamp
- NotificationAuditService handles audit log creation
- Supports email, SMS, and in-app notification types
- Includes context data (alert IDs, error details) for debugging
- Tested via test_notification_audit_logged_on_panic_alert"
```

---

## Task 4: Create Integration Tests

**Files:**
- Create: `/opt/lsc/backend/tests/integration/test_notification_system_wiring.py`

**Step 1: Write comprehensive integration tests**

File: `/opt/lsc/backend/tests/integration/test_notification_system_wiring.py`

```python
"""Integration tests for notification system wiring."""

import pytest
from unittest.mock import patch, MagicMock
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi.testclient import TestClient

from app.services.panic_alert_service import PanicAlertService
from app.services.claims_returned_service import ClaimsReturnedService
from app.services.walk_in_service import notify_queue_patrons
from app.models.panic_alert import PanicAlertStatus

@pytest.mark.asyncio
async def test_panic_alert_emails_sent_to_configured_recipients(
    db_session: AsyncSession,
    admin_user,
    staff_user,
):
    """Verify panic alert emails are actually sent."""
    # Create preferences for staff
    prefs = await PanicAlertService.set_notification_preferences(
        db_session,
        staff_user.id,
        PanicAlertNotificationPreferencesCreate(
            receive_panic_alerts=True,
            notify_via_email=True,
            notify_via_sms=False,
            notify_via_in_app=True,
            notify_for_all_branches=True,
        )
    )

    with patch('app.services.unified_notification_service.UnifiedNotificationService.send_templated') as mock_send:
        # Trigger alert
        alert = await PanicAlertService.trigger_alert(
            db_session,
            admin_user.id,
            PanicAlertCreate(
                activation_source="button",
                situation_notes="Test alert",
            ),
        )

        # Verify email was sent
        mock_send.assert_called()
        assert alert.status == PanicAlertStatus.ACTIVE

@pytest.mark.asyncio
async def test_claims_returned_notifies_all_active_staff(
    db_session: AsyncSession,
    patron_user,
):
    """Verify claims-returned disputes notify all eligible staff."""
    # Create checkout and file claim
    checkout = await create_test_checkout(db_session, patron_user.id)

    with patch('app.services.unified_notification_service.UnifiedNotificationService.send_templated') as mock_send:
        service = ClaimsReturnedService(db_session)
        result = await service.file_claim(
            checkout.id,
            "I returned this",
            send_notification=True,
        )

    # Verify staff notification was sent
    assert result.notification_sent is True
    mock_send.assert_called()

@pytest.mark.asyncio
async def test_walk_in_notification_sends_sms(
    db_session: AsyncSession,
    patron_user,
):
    """Verify walk-in queue notifications send SMS."""
    room = await create_test_room(db_session, walk_in_enabled=True)

    with patch('app.services.sms_service.SMSService.queue_sms') as mock_sms:
        count = await notify_queue_patrons(db_session, room.id)

    assert count > 0
    mock_sms.assert_called()
```

**Step 2: Run tests**

Run: `pytest tests/integration/test_notification_system_wiring.py -v`

Expected: All tests PASS

**Step 3: Commit**

```bash
git add tests/integration/test_notification_system_wiring.py
git commit -m "test: Add comprehensive integration tests for notification wiring

- test_panic_alert_emails_sent_to_configured_recipients
- test_claims_returned_notifies_all_active_staff
- test_walk_in_notification_sends_sms

Verifies all three notification workflows are properly wired and send
to correct recipients via appropriate channels."
```

---

## Task 5: Run Full Test Suite

**Step 1: Run all notification-related tests**

Run: `pytest tests/ -k "notification" -v --tb=short`

Expected: All pass

**Step 2: Run full backend test suite**

Run: `pytest backend/tests/integration/test_lost_damaged_workflows.py backend/tests/integration/test_makerspace_endpoints.py -v`

Expected: All pass (may take 2-3 minutes)

**Step 3: Build verification**

Run: `cd /opt/lsc && docker-compose up -d --build backend && docker-compose logs backend --tail=50`

Expected: Backend starts with no errors

**Step 4: Final commit**

```bash
git add -A
git commit -m "feat: Complete notification system wiring

Implements critical safety feature: wire up panic alerts, claims-returned
disputes, and walk-in room notifications to actually send to staff.

Summary of changes:
- Panic alert service: emails + SMS + in-app (already complete)
- Claims-returned: Integrated UnifiedNotificationService for staff emails
- Walk-in rooms: Implemented SMS notifications when rooms are ready
- Audit logging: Created NotificationAudit model and service
- Comprehensive test coverage for all notification workflows

All critical notifications now properly delivered via email/SMS with
audit trail for troubleshooting. Safety gap closed."
```

---

## Verification Checklist

After all tasks complete:
- [ ] Panic alert notifications send email + SMS
- [ ] Claims-returned disputes send staff email notifications
- [ ] Walk-in room patrons receive SMS when room is ready
- [ ] All notifications logged to audit table
- [ ] Backend starts with no errors
- [ ] All integration tests pass
- [ ] No test coverage regression

