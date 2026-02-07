"""
Alert Notification Service (Unified Facade)

Provides notifications for Privacy and Moderation Issues.
Now delegates to unified_notification_service for consistency.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.monitoring import AlertSeverity, ModerationAlert, PrivacyAlert
from ..models.user import User, UserRole
from .unified_notification_service import notification_factory, NotificationType

logger = logging.getLogger(__name__)
settings = get_settings()


class AlertNotificationService:
    """Send notifications for alerts (privacy, moderation, etc)."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def notify_privacy_alert(self, alert: PrivacyAlert) -> bool:
        """Send notification for a privacy alert."""
        try:
            # Only notify for high-severity alerts
            if alert.severity not in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                return False

            # Get admin users
            admin_result = await self.db.execute(
                select(User).where(
                    User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
                )
            )
            admins = admin_result.scalars().all()

            if not admins:
                logger.warning("No admin users found for alert notification")
                return False

            # Build email content
            subject = f"Privacy Alert: {alert.alert_type.value.replace('_', ' ').title()}"
            body = self._format_privacy_alert_email(alert)

            # Send to all admins via unified service
            for admin in admins:
                if admin.email:
                    context = {
                        "severity": alert.severity.value,
                        "user_id": alert.user_id,
                        "change_count": alert.change_count,
                    }
                    await notification_factory.send_alert_notification(
                        notification_type=NotificationType.PRIVACY_ALERT,
                        recipient_email=admin.email,
                        subject=subject,
                        body=body,
                        context_data=context,
                    )

            logger.info(
                f"Privacy alert notification sent for alert {alert.id}",
                extra={"severity": alert.severity, "user_id": alert.user_id}
            )
            return True

        except Exception as e:
            logger.error(
                f"Failed to send privacy alert notification: {e}",
                exc_info=True,
                extra={"alert_id": alert.id}
            )
            return False

    async def notify_moderation_alert(self, alert: ModerationAlert) -> bool:
        """Send notification for a moderation alert."""
        try:
            # Only notify for high-severity alerts
            if alert.severity not in (AlertSeverity.HIGH, AlertSeverity.CRITICAL):
                return False

            # Get admin users
            admin_result = await self.db.execute(
                select(User).where(
                    User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
                )
            )
            admins = admin_result.scalars().all()

            if not admins:
                logger.warning("No admin users found for alert notification")
                return False

            # Build email content
            subject = f"Moderation Alert: {alert.alert_type.replace('_', ' ').title()}"
            body = self._format_moderation_alert_email(alert)

            # Send to all admins via unified service
            for admin in admins:
                if admin.email:
                    context = {
                        "severity": alert.severity.value,
                        "pending_count": alert.pending_count,
                    }
                    await notification_factory.send_alert_notification(
                        notification_type=NotificationType.MODERATION_ALERT,
                        recipient_email=admin.email,
                        subject=subject,
                        body=body,
                        context_data=context,
                    )

            logger.info(
                f"Moderation alert notification sent for alert {alert.id}",
                extra={"severity": alert.severity, "pending_count": alert.pending_count}
            )
            return True

        except Exception as e:
            logger.error(
                f"Failed to send moderation alert notification: {e}",
                exc_info=True,
                extra={"alert_id": alert.id}
            )
            return False

    async def send_daily_digest(self) -> bool:
        """Send daily digest of all alerts to admins."""
        try:
            # Get alerts from last 24 hours
            one_day_ago = datetime.now(timezone.utc) - timedelta(hours=24)

            privacy_result = await self.db.execute(
                select(PrivacyAlert).where(
                    PrivacyAlert.detected_at >= one_day_ago
                )
            )
            privacy_alerts = privacy_result.scalars().all()

            mod_result = await self.db.execute(
                select(ModerationAlert).where(
                    ModerationAlert.triggered_at >= one_day_ago
                )
            )
            mod_alerts = mod_result.scalars().all()

            # Get admin users
            admin_result = await self.db.execute(
                select(User).where(
                    User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
                )
            )
            admins = admin_result.scalars().all()

            if not admins:
                logger.warning("No admin users found for daily digest")
                return False

            # Build digest
            subject = f"Daily Alert Digest - {datetime.now().strftime('%Y-%m-%d')}"
            body = self._format_daily_digest_email(privacy_alerts, mod_alerts)

            # Send to all admins via unified service
            for admin in admins:
                if admin.email:
                    context = {
                        "privacy_alerts": len(privacy_alerts),
                        "moderation_alerts": len(mod_alerts),
                    }
                    await notification_factory.send_alert_notification(
                        notification_type=NotificationType.DAILY_DIGEST,
                        recipient_email=admin.email,
                        subject=subject,
                        body=body,
                        context_data=context,
                    )

            logger.info(
                "Daily alert digest sent",
                extra={
                    "privacy_alerts": len(privacy_alerts),
                    "moderation_alerts": len(mod_alerts),
                    "recipients": len(admins)
                }
            )
            return True

        except Exception as e:
            logger.error(f"Failed to send daily digest: {e}", exc_info=True)
            return False

    def _format_privacy_alert_email(self, alert: PrivacyAlert) -> str:
        """Format privacy alert as email body."""
        return f"""
Privacy Alert Notification
===========================

Severity: {alert.severity.value.upper()}
Type: {alert.alert_type.value.replace('_', ' ').title()}
User ID: {alert.user_id}
Detected: {alert.detected_at.isoformat()}

Description:
{alert.description}

Details:
- Changes Made: {alert.change_count}
- Time Window: {alert.time_window_minutes} minutes
- Resource Type: {alert.resource_type}
- Anomalous Pattern: {alert.is_anomalous}

Action Required:
Please review this alert in the monitoring dashboard and take appropriate action.

Alert ID: {alert.id}
"""

    def _format_moderation_alert_email(self, alert: ModerationAlert) -> str:
        """Format moderation alert as email body."""
        return f"""
Moderation Alert Notification
==============================

Severity: {alert.severity.value.upper()}
Type: {alert.alert_type.replace('_', ' ').title()}
Triggered: {alert.triggered_at.isoformat()}

Description:
{alert.description}

Queue Metrics:
- Pending Items: {alert.pending_count}
- Overdue Items: {alert.overdue_count}
- Oldest Item Age: {alert.oldest_item_age_hours} hours
- Average Turnaround: {alert.average_turnaround_hours:.1f} hours

Threshold Exceeded:
{alert.threshold_exceeded}: {alert.actual_value} (threshold: {alert.threshold_value})

Action Required:
Please address the moderation backlog immediately.

Alert ID: {alert.id}
"""

    def _format_daily_digest_email(
        self,
        privacy_alerts: List[PrivacyAlert],
        mod_alerts: List[ModerationAlert]
    ) -> str:
        """Format daily digest as email body."""
        # Count by severity
        privacy_by_severity = {}
        for alert in privacy_alerts:
            severity = alert.severity.value
            privacy_by_severity[severity] = privacy_by_severity.get(severity, 0) + 1

        mod_by_severity = {}
        for alert in mod_alerts:
            severity = alert.severity.value
            mod_by_severity[severity] = mod_by_severity.get(severity, 0) + 1

        privacy_section = self._format_severity_section("Privacy Alerts", privacy_by_severity)
        mod_section = self._format_severity_section("Moderation Alerts", mod_by_severity)

        return f"""
Daily Alert Digest
==================

Generated: {datetime.now().isoformat()}

{privacy_section}

{mod_section}

Summary:
- Total Privacy Alerts: {len(privacy_alerts)}
- Total Moderation Alerts: {len(mod_alerts)}
- Critical Issues: {sum(1 for a in privacy_alerts if a.severity == AlertSeverity.CRITICAL) + sum(1 for a in mod_alerts if a.severity == AlertSeverity.CRITICAL)}

Please review the monitoring dashboard for details on all alerts.
"""

    def _format_severity_section(self, title: str, by_severity: Dict[str, int]) -> str:
        """Format severity section for digest."""
        if not by_severity:
            return f"{title}: None"

        lines = [f"{title}:"]
        for severity in [AlertSeverity.CRITICAL.value, AlertSeverity.HIGH.value,
                         AlertSeverity.MEDIUM.value, AlertSeverity.LOW.value]:
            count = by_severity.get(severity, 0)
            if count > 0:
                lines.append(f"  - {severity.title()}: {count}")

        return "\n".join(lines)
