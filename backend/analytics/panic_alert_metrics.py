# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Analytics and Metrics for Panic Alert System

Provides tracking and analysis of panic alert metrics including:
- Alert creation rates and patterns
- Resolution time analysis
- False alert detection
- Email delivery tracking
- Response time metrics
"""

from datetime import datetime, timedelta
from typing import Any, Optional

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.panic_alert import PanicAlert, PanicAlertStatus
from app.core.datetime_utils import utc_now


class PanicAlertMetrics:
    """
    Analytics and metrics collection for panic alert system.

    Provides methods for tracking alert patterns, response times,
    and identifying potential issues or false alerts.
    """

    @staticmethod
    async def get_alert_creation_rate(
        session: AsyncSession,
        hours: int = 24,
    ) -> dict[str, Any]:
        """
        Calculate alert creation rate over specified time period.

        Args:
            session: Database session
            hours: Time window in hours

        Returns:
            Dictionary with alert creation metrics
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        # Total alerts in time window
        result = await session.execute(
            select(func.count(PanicAlert.id)).where(PanicAlert.created_at >= cutoff_time)
        )
        total_alerts = result.scalar() or 0

        # Alerts by status
        status_result = await session.execute(
            select(PanicAlert.status, func.count(PanicAlert.id))
            .where(PanicAlert.created_at >= cutoff_time)
            .group_by(PanicAlert.status)
        )
        alerts_by_status = {status: count for status, count in status_result.all()}

        # Calculate rate per hour
        rate_per_hour = total_alerts / hours if hours > 0 else 0

        return {
            "time_window_hours": hours,
            "total_alerts": total_alerts,
            "rate_per_hour": round(rate_per_hour, 2),
            "alerts_by_status": alerts_by_status,
            "period_start": cutoff_time.isoformat(),
            "period_end": utc_now().isoformat(),
        }

    @staticmethod
    async def get_resolution_time_metrics(
        session: AsyncSession,
        hours: int = 168,  # Default 1 week
    ) -> dict[str, Any]:
        """
        Calculate resolution time metrics for alerts.

        Args:
            session: Database session
            hours: Time window in hours

        Returns:
            Dictionary with resolution time statistics
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        # Get resolved alerts with resolution times
        result = await session.execute(
            select(
                PanicAlert.id,
                PanicAlert.created_at,
                PanicAlert.acknowledged_at,
                PanicAlert.resolved_at,
                PanicAlert.status,
            ).where(
                and_(
                    PanicAlert.created_at >= cutoff_time,
                    PanicAlert.resolved_at.isnot(None),
                )
            )
        )
        alerts = result.all()

        if not alerts:
            return {
                "time_window_hours": hours,
                "total_resolved": 0,
                "avg_resolution_time_seconds": None,
                "avg_response_time_seconds": None,
                "min_resolution_time_seconds": None,
                "max_resolution_time_seconds": None,
            }

        # Calculate resolution times
        resolution_times = []
        response_times = []

        for alert in alerts:
            if alert.resolved_at and alert.created_at:
                resolution_seconds = (alert.resolved_at - alert.created_at).total_seconds()
                resolution_times.append(resolution_seconds)

            if alert.acknowledged_at and alert.created_at:
                response_seconds = (alert.acknowledged_at - alert.created_at).total_seconds()
                response_times.append(response_seconds)

        # Calculate statistics
        avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else None
        avg_response = sum(response_times) / len(response_times) if response_times else None

        return {
            "time_window_hours": hours,
            "total_resolved": len(alerts),
            "avg_resolution_time_seconds": round(avg_resolution, 2) if avg_resolution else None,
            "avg_response_time_seconds": round(avg_response, 2) if avg_response else None,
            "min_resolution_time_seconds": round(min(resolution_times), 2) if resolution_times else None,
            "max_resolution_time_seconds": round(max(resolution_times), 2) if resolution_times else None,
            "p50_resolution_time_seconds": (
                round(sorted(resolution_times)[len(resolution_times) // 2], 2)
                if resolution_times
                else None
            ),
            "p95_resolution_time_seconds": (
                round(sorted(resolution_times)[int(len(resolution_times) * 0.95)], 2)
                if len(resolution_times) > 0
                else None
            ),
        }

    @staticmethod
    async def detect_false_alerts(
        session: AsyncSession,
        hours: int = 168,  # Default 1 week
        quick_resolution_threshold_seconds: int = 300,  # 5 minutes
    ) -> dict[str, Any]:
        """
        Detect potential false alerts based on resolution patterns.

        A false alert is typically characterized by:
        - Very quick resolution time (< 5 minutes)
        - Status cancelled instead of resolved
        - No acknowledgment before resolution

        Args:
            session: Database session
            hours: Time window in hours
            quick_resolution_threshold_seconds: Threshold for "quick" resolution

        Returns:
            Dictionary with false alert statistics
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        # Get all resolved/cancelled alerts
        result = await session.execute(
            select(
                PanicAlert.id,
                PanicAlert.created_at,
                PanicAlert.acknowledged_at,
                PanicAlert.resolved_at,
                PanicAlert.status,
            ).where(
                and_(
                    PanicAlert.created_at >= cutoff_time,
                    PanicAlert.status.in_([PanicAlertStatus.RESOLVED, PanicAlertStatus.CANCELLED]),
                )
            )
        )
        alerts = result.all()

        if not alerts:
            return {
                "time_window_hours": hours,
                "total_alerts": 0,
                "potential_false_alerts": 0,
                "false_alert_rate": 0.0,
                "cancelled_alerts": 0,
            }

        # Detect false alerts
        potential_false_alerts = 0
        cancelled_count = 0
        quick_resolutions = 0

        for alert in alerts:
            # Count cancelled alerts
            if alert.status == PanicAlertStatus.CANCELLED:
                cancelled_count += 1
                potential_false_alerts += 1
                continue

            # Check for quick resolution without acknowledgment
            if alert.resolved_at and alert.created_at:
                resolution_time = (alert.resolved_at - alert.created_at).total_seconds()
                if resolution_time < quick_resolution_threshold_seconds:
                    quick_resolutions += 1
                    if not alert.acknowledged_at:
                        potential_false_alerts += 1

        false_alert_rate = (potential_false_alerts / len(alerts) * 100) if alerts else 0.0

        return {
            "time_window_hours": hours,
            "total_alerts": len(alerts),
            "potential_false_alerts": potential_false_alerts,
            "false_alert_rate": round(false_alert_rate, 2),
            "cancelled_alerts": cancelled_count,
            "quick_resolutions": quick_resolutions,
            "quick_resolution_threshold_seconds": quick_resolution_threshold_seconds,
        }

    @staticmethod
    async def get_alert_patterns_by_time(
        session: AsyncSession,
        hours: int = 168,  # Default 1 week
    ) -> dict[str, Any]:
        """
        Analyze alert patterns by time of day and day of week.

        Args:
            session: Database session
            hours: Time window in hours

        Returns:
            Dictionary with temporal patterns
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        result = await session.execute(
            select(PanicAlert.created_at).where(PanicAlert.created_at >= cutoff_time)
        )
        alerts = result.scalars().all()

        if not alerts:
            return {
                "time_window_hours": hours,
                "total_alerts": 0,
                "alerts_by_hour": {},
                "alerts_by_day": {},
            }

        # Analyze by hour of day
        alerts_by_hour = {}
        alerts_by_day = {}

        for alert_time in alerts:
            hour = alert_time.hour
            day = alert_time.strftime("%A")  # Day name

            alerts_by_hour[hour] = alerts_by_hour.get(hour, 0) + 1
            alerts_by_day[day] = alerts_by_day.get(day, 0) + 1

        return {
            "time_window_hours": hours,
            "total_alerts": len(alerts),
            "alerts_by_hour": alerts_by_hour,
            "alerts_by_day": alerts_by_day,
            "peak_hour": max(alerts_by_hour, key=alerts_by_hour.get) if alerts_by_hour else None,
            "peak_day": max(alerts_by_day, key=alerts_by_day.get) if alerts_by_day else None,
        }

    @staticmethod
    async def get_alert_patterns_by_location(
        session: AsyncSession,
        hours: int = 168,  # Default 1 week
    ) -> dict[str, Any]:
        """
        Analyze alert patterns by branch/location.

        Args:
            session: Database session
            hours: Time window in hours

        Returns:
            Dictionary with location-based patterns
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        result = await session.execute(
            select(PanicAlert.branch_id, func.count(PanicAlert.id))
            .where(PanicAlert.created_at >= cutoff_time)
            .group_by(PanicAlert.branch_id)
        )
        alerts_by_branch = {branch_id or "unknown": count for branch_id, count in result.all()}

        total_alerts = sum(alerts_by_branch.values())

        return {
            "time_window_hours": hours,
            "total_alerts": total_alerts,
            "alerts_by_branch": alerts_by_branch,
            "branch_count": len(alerts_by_branch),
        }

    @staticmethod
    async def get_alert_patterns_by_source(
        session: AsyncSession,
        hours: int = 168,  # Default 1 week
    ) -> dict[str, Any]:
        """
        Analyze alert patterns by activation source.

        Args:
            session: Database session
            hours: Time window in hours

        Returns:
            Dictionary with activation source patterns
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        result = await session.execute(
            select(PanicAlert.activation_source, func.count(PanicAlert.id))
            .where(PanicAlert.created_at >= cutoff_time)
            .group_by(PanicAlert.activation_source)
        )
        alerts_by_source = {str(source): count for source, count in result.all()}

        total_alerts = sum(alerts_by_source.values())

        return {
            "time_window_hours": hours,
            "total_alerts": total_alerts,
            "alerts_by_source": alerts_by_source,
        }

    @staticmethod
    async def get_user_alert_frequency(
        session: AsyncSession,
        user_id: int,
        hours: int = 720,  # Default 30 days
    ) -> dict[str, Any]:
        """
        Analyze alert frequency for a specific user.

        Can help identify users who may need additional training
        or support if they trigger many false alerts.

        Args:
            session: Database session
            user_id: User ID to analyze
            hours: Time window in hours

        Returns:
            Dictionary with user-specific metrics
        """
        cutoff_time = utc_now() - timedelta(hours=hours)

        # Total alerts by user
        result = await session.execute(
            select(func.count(PanicAlert.id)).where(
                and_(
                    PanicAlert.triggered_by_user_id == user_id,
                    PanicAlert.created_at >= cutoff_time,
                )
            )
        )
        total_alerts = result.scalar() or 0

        # Alerts by status
        status_result = await session.execute(
            select(PanicAlert.status, func.count(PanicAlert.id))
            .where(
                and_(
                    PanicAlert.triggered_by_user_id == user_id,
                    PanicAlert.created_at >= cutoff_time,
                )
            )
            .group_by(PanicAlert.status)
        )
        alerts_by_status = {str(status): count for status, count in status_result.all()}

        # Calculate false alert rate
        cancelled = alerts_by_status.get(str(PanicAlertStatus.CANCELLED), 0)
        false_rate = (cancelled / total_alerts * 100) if total_alerts > 0 else 0.0

        return {
            "user_id": user_id,
            "time_window_hours": hours,
            "total_alerts": total_alerts,
            "alerts_by_status": alerts_by_status,
            "false_alert_rate": round(false_rate, 2),
            "alerts_per_day": round(total_alerts / (hours / 24), 2) if hours > 0 else 0,
        }

    @staticmethod
    async def get_system_health_metrics(
        session: AsyncSession,
    ) -> dict[str, Any]:
        """
        Get current system health metrics.

        Args:
            session: Database session

        Returns:
            Dictionary with current system status
        """
        # Count active alerts
        active_result = await session.execute(
            select(func.count(PanicAlert.id)).where(
                PanicAlert.status == PanicAlertStatus.ACTIVE
            )
        )
        active_alerts = active_result.scalar() or 0

        # Count alerts in last hour
        one_hour_ago = utc_now() - timedelta(hours=1)
        recent_result = await session.execute(
            select(func.count(PanicAlert.id)).where(PanicAlert.created_at >= one_hour_ago)
        )
        recent_alerts = recent_result.scalar() or 0

        # Get oldest unresolved alert
        oldest_result = await session.execute(
            select(PanicAlert.created_at)
            .where(PanicAlert.status == PanicAlertStatus.ACTIVE)
            .order_by(PanicAlert.created_at.asc())
            .limit(1)
        )
        oldest_alert = oldest_result.scalar_one_or_none()
        oldest_alert_age_seconds = (
            (utc_now() - oldest_alert).total_seconds() if oldest_alert else None
        )

        return {
            "active_alerts": active_alerts,
            "alerts_last_hour": recent_alerts,
            "oldest_unresolved_alert_age_seconds": (
                round(oldest_alert_age_seconds, 2) if oldest_alert_age_seconds else None
            ),
            "timestamp": utc_now().isoformat(),
        }


# Email delivery tracking metrics
class EmailDeliveryMetrics:
    """
    Track email delivery metrics for panic alert notifications.

    Note: This requires integration with the email service to track
    send attempts, successes, and failures. Metrics are derived from logs.
    """

    @staticmethod
    def calculate_delivery_rate(
        total_attempts: int,
        successful_deliveries: int,
    ) -> float:
        """
        Calculate email delivery success rate.

        Args:
            total_attempts: Total email send attempts
            successful_deliveries: Number of successful deliveries

        Returns:
            Delivery rate as percentage
        """
        if total_attempts == 0:
            return 0.0
        return round((successful_deliveries / total_attempts) * 100, 2)

    @staticmethod
    def calculate_avg_send_time(
        send_times: list[float],
    ) -> Optional[float]:
        """
        Calculate average email send time.

        Args:
            send_times: List of send times in seconds

        Returns:
            Average send time in seconds, or None if no data
        """
        if not send_times:
            return None
        return round(sum(send_times) / len(send_times), 3)

    @staticmethod
    def detect_delivery_issues(
        delivery_rate: float,
        threshold: float = 90.0,
    ) -> bool:
        """
        Detect if email delivery rate is below acceptable threshold.

        Args:
            delivery_rate: Current delivery rate percentage
            threshold: Minimum acceptable delivery rate

        Returns:
            True if there are delivery issues
        """
        return delivery_rate < threshold
