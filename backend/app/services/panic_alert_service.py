"""
Staff Panic Alert Service

Handles the creation, management, and notification of discreet panic alerts
for staff safety.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import and_, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..models.panic_alert import PanicAlert, PanicAlertNotificationPreferences, PanicAlertStatus
from ..models.user import User
from ..schemas.panic_alert import (
    PanicAlertCreate,
    PanicAlertNotificationPreferencesCreate,
    PanicAlertResponse,
    PanicAlertListResponse,
)
from app.core.datetime_utils import utc_now


class PanicAlertService:
    """Service for managing staff panic alerts"""

    @staticmethod
    async def trigger_alert(
        session: AsyncSession,
        user_id: int,
        alert_data: PanicAlertCreate,
        branch_id: Optional[int] = None,
    ) -> PanicAlertResponse:
        """
        Trigger a panic alert for a staff member.

        Args:
            session: Database session
            user_id: ID of the staff member triggering the alert
            alert_data: Alert details
            branch_id: Optional branch where alert was triggered

        Returns:
            Created panic alert response
        """
        db_alert = PanicAlert(
            triggered_by_user_id=user_id,
            branch_id=branch_id,
            activation_source=alert_data.activation_source,
            situation_notes=alert_data.situation_notes,
            metadata=alert_data.metadata,
            status=PanicAlertStatus.ACTIVE,
        )

        session.add(db_alert)
        await session.flush()

        # Notify relevant managers/security staff
        await PanicAlertService._notify_alert_recipients(session, db_alert)

        await session.commit()
        return PanicAlertResponse.model_validate(db_alert)

    @staticmethod
    async def acknowledge_alert(
        session: AsyncSession, alert_id: int, acknowledged_by_user_id: int
    ) -> PanicAlertResponse:
        """
        Acknowledge a panic alert (staff member responding)

        Args:
            session: Database session
            alert_id: ID of the alert to acknowledge
            acknowledged_by_user_id: ID of user acknowledging

        Returns:
            Updated panic alert response
        """
        result = await session.execute(select(PanicAlert).where(PanicAlert.id == alert_id))
        alert = result.scalar_one_or_none()

        if not alert:
            raise ValueError(f"Panic alert {alert_id} not found")

        alert.status = PanicAlertStatus.ACKNOWLEDGED
        alert.acknowledged_by_user_id = acknowledged_by_user_id
        alert.acknowledged_at = utc_now()

        await session.commit()
        return PanicAlertResponse.model_validate(alert)

    @staticmethod
    async def resolve_alert(
        session: AsyncSession,
        alert_id: int,
        resolution_notes: Optional[str] = None,
    ) -> PanicAlertResponse:
        """
        Resolve a panic alert (situation handled)

        Args:
            session: Database session
            alert_id: ID of the alert to resolve
            resolution_notes: Notes about how the situation was resolved

        Returns:
            Updated panic alert response
        """
        result = await session.execute(select(PanicAlert).where(PanicAlert.id == alert_id))
        alert = result.scalar_one_or_none()

        if not alert:
            raise ValueError(f"Panic alert {alert_id} not found")

        alert.status = PanicAlertStatus.RESOLVED
        alert.resolution_notes = resolution_notes
        alert.resolved_at = utc_now()

        await session.commit()
        return PanicAlertResponse.model_validate(alert)

    @staticmethod
    async def get_alert(session: AsyncSession, alert_id: int) -> Optional[PanicAlertResponse]:
        """Get a specific panic alert"""
        result = await session.execute(select(PanicAlert).where(PanicAlert.id == alert_id))
        alert = result.scalar_one_or_none()

        if not alert:
            return None

        return PanicAlertResponse.model_validate(alert)

    @staticmethod
    async def get_active_alerts(
        session: AsyncSession,
        branch_id: Optional[int] = None,
        limit: int = 100,
    ) -> list[PanicAlertListResponse]:
        """
        Get active panic alerts, optionally filtered by branch.

        Args:
            session: Database session
            branch_id: Optional branch to filter by
            limit: Maximum number of results

        Returns:
            List of active panic alerts
        """
        query = select(PanicAlert).where(PanicAlert.status == PanicAlertStatus.ACTIVE)

        if branch_id:
            query = query.where(PanicAlert.branch_id == branch_id)

        query = query.order_by(PanicAlert.created_at.desc()).limit(limit)

        result = await session.execute(query)
        alerts = result.scalars().all()

        return [PanicAlertListResponse.model_validate(alert) for alert in alerts]

    @staticmethod
    async def get_recent_alerts(
        session: AsyncSession,
        user_id: int,
        hours: int = 24,
        limit: int = 50,
    ) -> list[PanicAlertListResponse]:
        """
        Get recent panic alerts for a specific user.

        Args:
            session: Database session
            user_id: User ID to filter by
            hours: How many hours back to look
            limit: Maximum number of results

        Returns:
            List of recent panic alerts
        """
        # Calculate timestamp for lookback
        from datetime import timedelta

        cutoff_time = utc_now() - timedelta(hours=hours)

        query = (
            select(PanicAlert)
            .where(
                and_(
                    PanicAlert.triggered_by_user_id == user_id,
                    PanicAlert.created_at >= cutoff_time,
                )
            )
            .order_by(PanicAlert.created_at.desc())
            .limit(limit)
        )

        result = await session.execute(query)
        alerts = result.scalars().all()

        return [PanicAlertListResponse.model_validate(alert) for alert in alerts]

    @staticmethod
    async def _notify_alert_recipients(session: AsyncSession, alert: PanicAlert) -> None:
        """
        Notify appropriate staff members about a panic alert.

        This would send notifications to managers, security, etc.
        Preferences are checked via PanicAlertNotificationPreferences.

        Args:
            session: Database session
            alert: The panic alert that was triggered
        """
        # Get users who want to receive panic alerts
        query = select(PanicAlertNotificationPreferences).where(
            and_(
                PanicAlertNotificationPreferences.receive_panic_alerts == True,
                # Check if they notify for all branches or this specific branch
            )
        )

        result = await session.execute(query)
        preferences = result.scalars().all()

        # Filter by branch if needed
        if alert.branch_id:
            filtered_prefs = [
                p
                for p in preferences
                if p.notify_for_all_branches or (p.branch_ids and alert.branch_id in p.branch_ids)
            ]
        else:
            filtered_prefs = [p for p in preferences if p.notify_for_all_branches]

        # In a real implementation, you would:
        # - Send email notifications (if notify_via_email is True)
        # - Send SMS notifications (if notify_via_sms is True)
        # - Send in-app push notifications (if notify_via_in_app is True)
        # - Queue these in the notification system

        # For now, just log that notifications would be sent
        for pref in filtered_prefs:
            # TODO: Integrate with notification service
            # await notification_service.send_panic_alert_notification(
            #     user_id=pref.user_id,
            #     alert_id=alert.id,
            #     preferences=pref,
            # )
            pass

    @staticmethod
    async def get_notification_preferences(
        session: AsyncSession, user_id: int
    ) -> Optional[PanicAlertNotificationPreferences]:
        """Get notification preferences for a user"""
        result = await session.execute(
            select(PanicAlertNotificationPreferences).where(
                PanicAlertNotificationPreferences.user_id == user_id
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def set_notification_preferences(
        session: AsyncSession,
        user_id: int,
        preferences: PanicAlertNotificationPreferencesCreate,
    ) -> PanicAlertNotificationPreferences:
        """Create or update notification preferences for a user"""
        result = await session.execute(
            select(PanicAlertNotificationPreferences).where(
                PanicAlertNotificationPreferences.user_id == user_id
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            # Update existing preferences
            existing.receive_panic_alerts = preferences.receive_panic_alerts
            existing.notify_via_email = preferences.notify_via_email
            existing.notify_via_sms = preferences.notify_via_sms
            existing.notify_via_in_app = preferences.notify_via_in_app
            existing.notify_for_all_branches = preferences.notify_for_all_branches
            existing.branch_ids = preferences.branch_ids
            existing.sound_enabled = preferences.sound_enabled
            existing.vibration_enabled = preferences.vibration_enabled
        else:
            # Create new preferences
            existing = PanicAlertNotificationPreferences(
                user_id=user_id,
                receive_panic_alerts=preferences.receive_panic_alerts,
                notify_via_email=preferences.notify_via_email,
                notify_via_sms=preferences.notify_via_sms,
                notify_via_in_app=preferences.notify_via_in_app,
                notify_for_all_branches=preferences.notify_for_all_branches,
                branch_ids=preferences.branch_ids,
                sound_enabled=preferences.sound_enabled,
                vibration_enabled=preferences.vibration_enabled,
            )
            session.add(existing)

        await session.commit()
        return existing
