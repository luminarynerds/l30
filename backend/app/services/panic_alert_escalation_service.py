# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Panic Alert Escalation Service

Handles automatic escalation of panic alerts after 5 minutes of no acknowledgment.
Escalates to managers and higher-level staff.
"""

from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.panic_alert import PanicAlert, PanicAlertStatus, PanicAlertNotificationPreferences, PanicAlertHistory
from ..models.user import User
from ..core.datetime_utils import utc_now
from ..services.unified_notification_service import (
    UnifiedNotificationService,
    NotificationType as UnifiedNotificationType,
)
from ..core.logging import get_logger

logger = get_logger(__name__)


class PanicAlertEscalationService:
    """Service for handling panic alert escalation"""

    # Escalation levels
    LEVEL_0_INITIAL = 0  # Initial alert
    LEVEL_1_MANAGER = 1  # Escalated to manager (5 minutes)
    LEVEL_2_DIRECTOR = 2  # Escalated to director (10 minutes)
    LEVEL_3_EMERGENCY = 3  # Emergency services contacted (15 minutes)

    # Time delays for each escalation level (in minutes)
    ESCALATION_DELAYS = {
        LEVEL_1_MANAGER: 5,
        LEVEL_2_DIRECTOR: 10,
        LEVEL_3_EMERGENCY: 15,
    }

    @staticmethod
    async def check_and_escalate_alerts(session: AsyncSession) -> int:
        """
        Check all active alerts and escalate if necessary.
        This should be called periodically (e.g., every minute) by a background job.

        Returns:
            Number of alerts escalated
        """
        escalated_count = 0

        # Get all active alerts
        query = select(PanicAlert).where(PanicAlert.status == PanicAlertStatus.ACTIVE)
        result = await session.execute(query)
        active_alerts = result.scalars().all()

        for alert in active_alerts:
            # Check if this alert needs escalation
            if await PanicAlertEscalationService._should_escalate(alert):
                await PanicAlertEscalationService._escalate_alert(session, alert)
                escalated_count += 1

        await session.commit()
        return escalated_count

    @staticmethod
    async def _should_escalate(alert: PanicAlert) -> bool:
        """
        Determine if an alert should be escalated.

        Args:
            alert: The panic alert to check

        Returns:
            True if the alert should be escalated
        """
        # Don't escalate if already at max level
        if alert.escalation_level >= PanicAlertEscalationService.LEVEL_3_EMERGENCY:
            return False

        # Calculate how long alert has been active
        time_since_created = utc_now() - alert.created_at

        # Get the threshold for the next escalation level
        next_level = alert.escalation_level + 1
        threshold_minutes = PanicAlertEscalationService.ESCALATION_DELAYS.get(next_level)

        if threshold_minutes is None:
            return False

        # Escalate if threshold has been exceeded
        return time_since_created >= timedelta(minutes=threshold_minutes)

    @staticmethod
    async def _escalate_alert(session: AsyncSession, alert: PanicAlert) -> None:
        """
        Escalate an alert to the next level.

        Args:
            session: Database session
            alert: The panic alert to escalate
        """
        old_level = alert.escalation_level
        alert.escalation_level += 1
        alert.escalated_at = utc_now()

        # Log escalation in history
        history_entry = PanicAlertHistory(
            panic_alert_id=alert.id,
            action="escalated",
            performed_by_user_id=None,  # System action
            old_status=f"level_{old_level}",
            new_status=f"level_{alert.escalation_level}",
            notes=f"Auto-escalated from level {old_level} to level {alert.escalation_level}",
            metadata={
                "escalation_reason": "no_acknowledgment",
                "time_elapsed_minutes": (utc_now() - alert.created_at).total_seconds() / 60,
            }
        )
        session.add(history_entry)

        # Send escalation notifications
        await PanicAlertEscalationService._send_escalation_notifications(session, alert)

        logger.warning(
            f"Panic alert {alert.id} escalated to level {alert.escalation_level}",
            extra={
                "alert_id": alert.id,
                "old_level": old_level,
                "new_level": alert.escalation_level,
                "time_elapsed_minutes": (utc_now() - alert.created_at).total_seconds() / 60,
            }
        )

    @staticmethod
    async def _send_escalation_notifications(session: AsyncSession, alert: PanicAlert) -> None:
        """
        Send notifications to appropriate recipients based on escalation level.

        Args:
            session: Database session
            alert: The escalated panic alert
        """
        # Get alert triggerer info
        triggerer_result = await session.execute(
            select(User).where(User.id == alert.triggered_by_user_id)
        )
        triggerer = triggerer_result.scalar_one_or_none()
        staff_name = triggerer.full_name if triggerer else "Unknown Staff"

        # Get branch info if available
        location = "Unknown Location"
        if alert.branch_id:
            from ..models.branch import Branch
            branch_result = await session.execute(
                select(Branch).where(Branch.id == alert.branch_id)
            )
            branch = branch_result.scalar_one_or_none()
            location = branch.name if branch else f"Branch ID {alert.branch_id}"

        # Determine recipients based on escalation level
        recipients = await PanicAlertEscalationService._get_escalation_recipients(
            session, alert.escalation_level, alert.branch_id
        )

        # Prepare context data
        alert_number = f"PA-{alert.id:06d}"
        escalation_level_text = PanicAlertEscalationService._get_escalation_level_text(alert.escalation_level)

        context_data = {
            "alert_number": alert_number,
            "location": location,
            "triggered_at": alert.created_at.strftime("%Y-%m-%d %H:%M:%S %Z"),
            "escalated_at": alert.escalated_at.strftime("%Y-%m-%d %H:%M:%S %Z") if alert.escalated_at else "N/A",
            "staff_name": staff_name,
            "escalation_level": alert.escalation_level,
            "escalation_level_text": escalation_level_text,
            "time_elapsed": f"{int((utc_now() - alert.created_at).total_seconds() / 60)} minutes",
            "situation_notes": (
                f'<p style="background-color: #FFF9F0; padding: 15px; border-radius: 5px;">'
                f'<strong>Notes:</strong> {alert.situation_notes}</p>'
                if alert.situation_notes else ''
            ),
        }

        # Initialize notification service
        notification_service = UnifiedNotificationService()

        # Send notifications to escalation recipients
        for user in recipients:
            if user.email:
                try:
                    # For now, reuse PANIC_ALERT template with escalation context
                    await notification_service.send_templated(
                        notification_type=UnifiedNotificationType.PANIC_ALERT,
                        recipient_email=user.email,
                        context_data=context_data,
                        user_id=user.id,
                        db=session,
                    )
                except Exception as e:
                    logger.error(
                        f"Failed to send escalation notification to {user.email}: {e}",
                        extra={"alert_id": alert.id, "user_id": user.id, "escalation_level": alert.escalation_level}
                    )

        logger.info(
            f"Sent escalation notifications for alert {alert_number} to {len(recipients)} recipients",
            extra={
                "alert_id": alert.id,
                "escalation_level": alert.escalation_level,
                "recipient_count": len(recipients)
            }
        )

    @staticmethod
    async def _get_escalation_recipients(
        session: AsyncSession,
        escalation_level: int,
        branch_id: Optional[int] = None
    ) -> list[User]:
        """
        Get the appropriate recipients for a given escalation level.

        Args:
            session: Database session
            escalation_level: Current escalation level
            branch_id: Optional branch ID to filter by

        Returns:
            List of users to notify
        """
        recipients = []

        # Get users with panic alert preferences
        query = select(PanicAlertNotificationPreferences).where(
            PanicAlertNotificationPreferences.receive_panic_alerts == True
        )
        result = await session.execute(query)
        preferences = result.scalars().all()

        # Filter by branch if needed
        if branch_id:
            filtered_prefs = [
                p for p in preferences
                if p.notify_for_all_branches or (p.branch_ids and branch_id in p.branch_ids)
            ]
        else:
            filtered_prefs = [p for p in preferences if p.notify_for_all_branches]

        # Get user details
        for pref in filtered_prefs:
            user_result = await session.execute(
                select(User).where(User.id == pref.user_id)
            )
            user = user_result.scalar_one_or_none()
            if user:
                # For now, send to all notification recipients
                # In a real system, you would filter by role/permissions based on escalation level
                recipients.append(user)

        return recipients

    @staticmethod
    def _get_escalation_level_text(level: int) -> str:
        """Get human-readable text for escalation level"""
        level_texts = {
            0: "Initial Alert",
            1: "Manager Escalation",
            2: "Director Escalation",
            3: "Emergency Services",
        }
        return level_texts.get(level, f"Level {level}")


async def add_history_entry(
    session: AsyncSession,
    alert_id: int,
    action: str,
    performed_by_user_id: Optional[int] = None,
    old_status: Optional[str] = None,
    new_status: Optional[str] = None,
    notes: Optional[str] = None,
    metadata: Optional[dict] = None,
) -> PanicAlertHistory:
    """
    Helper function to add a history entry for a panic alert.

    Args:
        session: Database session
        alert_id: ID of the panic alert
        action: Action performed (e.g., "triggered", "acknowledged", "resolved")
        performed_by_user_id: ID of user who performed the action (None for system actions)
        old_status: Previous status
        new_status: New status
        notes: Additional notes
        metadata: Additional metadata

    Returns:
        Created history entry
    """
    history_entry = PanicAlertHistory(
        panic_alert_id=alert_id,
        action=action,
        performed_by_user_id=performed_by_user_id,
        old_status=old_status,
        new_status=new_status,
        notes=notes,
        metadata=metadata,
    )
    session.add(history_entry)
    await session.flush()
    return history_entry
