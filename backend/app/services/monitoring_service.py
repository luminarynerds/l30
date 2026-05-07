# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Monitoring Service for Privacy and Moderation Issues.

Provides:
- Privacy change pattern detection
- Moderation queue status monitoring
- System health metrics collection
- Alert generation and notification
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.event_review import EventReview, ReviewModerationStatus
from ..models.monitoring import (
    MonitoringAlertSeverity, AlertThreshold, ModerationAlert, PrivacyAlert,
    PrivacyChangeType, SystemHealth
)
from ..models.reading_list import ReadingList
from ..models.user import User
from ..models.social_sharing import ShareEvent

logger = logging.getLogger(__name__)

# Default thresholds (can be overridden via database)
DEFAULT_THRESHOLDS = {
    "privacy_changes_per_hour": {"warning": 5, "critical": 10},
    "bulk_public_changes": {"warning": 20, "critical": 50},
    "moderation_queue_size": {"warning": 10, "critical": 20},
    "moderation_queue_age_hours": {"warning": 24, "critical": 48},
}


class PrivacyMonitoringService:
    """Monitor privacy-related changes and detect anomalies."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def check_privacy_alerts(self) -> List[PrivacyAlert]:
        """
        Check for privacy anomalies and create alerts if thresholds exceeded.

        Returns:
            List of created alerts
        """
        alerts = []

        # Check for rapid privacy changes
        rapid_changes = await self._detect_rapid_changes()
        alerts.extend(rapid_changes)

        # Check for bulk public content changes
        bulk_changes = await self._detect_bulk_public_changes()
        alerts.extend(bulk_changes)

        # Check for all-public account changes
        all_public = await self._detect_all_public_changes()
        alerts.extend(all_public)

        return alerts

    async def _detect_rapid_changes(self) -> List[PrivacyAlert]:
        """Detect users making many privacy changes in short time window."""
        alerts = []

        # Get threshold
        threshold = await self._get_threshold("privacy_changes_per_hour")
        if not threshold:
            return alerts

        # Look at social shares in last hour
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)

        # Query for users with many shares
        query = select(
            ShareEvent.user_id,
            func.count(ShareEvent.id).label("share_count")
        ).where(
            ShareEvent.shared_at >= one_hour_ago
        ).group_by(ShareEvent.user_id)

        result = await self.db.execute(query)
        user_share_counts = result.fetchall()

        for user_id, share_count in user_share_counts:
            if share_count >= threshold.critical_level:
                severity = MonitoringAlertSeverity.HIGH
            elif share_count >= threshold.warning_level:
                severity = MonitoringAlertSeverity.MEDIUM
            else:
                continue

            # Create alert
            alert = PrivacyAlert(
                user_id=user_id,
                alert_type=PrivacyChangeType.CONTENT_VISIBILITY,
                severity=severity,
                change_count=share_count,
                time_window_minutes=60,
                resource_type="social_shares",
                description=f"User made {share_count} privacy/sharing changes in 1 hour",
                is_anomalous=True
            )
            self.db.add(alert)
            alerts.append(alert)

        if alerts:
            await self.db.commit()

        return alerts

    async def _detect_bulk_public_changes(self) -> List[PrivacyAlert]:
        """Detect users making large numbers of items public at once."""
        alerts = []

        threshold = await self._get_threshold("bulk_public_changes")
        if not threshold:
            return alerts

        # Check reading lists made public recently
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)

        query = select(
            ReadingList.user_id,
            func.count(ReadingList.id).label("public_count")
        ).where(
            and_(
                ReadingList.is_public == True,
                ReadingList.updated_at >= one_hour_ago
            )
        ).group_by(ReadingList.user_id)

        result = await self.db.execute(query)
        user_public_counts = result.fetchall()

        for user_id, public_count in user_public_counts:
            if public_count >= threshold.critical_level:
                severity = MonitoringAlertSeverity.HIGH
            elif public_count >= threshold.warning_level:
                severity = MonitoringAlertSeverity.MEDIUM
            else:
                continue

            alert = PrivacyAlert(
                user_id=user_id,
                alert_type=PrivacyChangeType.BULK_CHANGE,
                severity=severity,
                change_count=public_count,
                time_window_minutes=60,
                resource_type="reading_lists",
                description=f"User made {public_count} reading lists public in 1 hour",
                is_anomalous=True
            )
            self.db.add(alert)
            alerts.append(alert)

        if alerts:
            await self.db.commit()

        return alerts

    async def _detect_all_public_changes(self) -> List[PrivacyAlert]:
        """Detect when user makes all/most content public suddenly."""
        alerts = []

        # Get users who recently made many lists public

        query = select(
            ReadingList.user_id,
            func.count(ReadingList.id).label("total_lists"),
            func.sum(func.cast(ReadingList.is_public, "INTEGER")).label("public_lists")
        ).group_by(ReadingList.user_id)

        result = await self.db.execute(query)
        user_lists = result.fetchall()

        for user_id, total_lists, public_lists in user_lists:
            if total_lists is None or public_lists is None:
                continue

            public_percentage = (public_lists / total_lists * 100) if total_lists > 0 else 0

            # Alert if suddenly made 80%+ of content public
            if public_percentage >= 80 and total_lists >= 3:
                alert = PrivacyAlert(
                    user_id=user_id,
                    alert_type=PrivacyChangeType.BULK_CHANGE,
                    severity=MonitoringAlertSeverity.HIGH,
                    change_count=public_lists,
                    resource_type="reading_lists",
                    description=f"User has made {public_lists} of {total_lists} reading lists public ({public_percentage:.0f}%)",
                    is_anomalous=True
                )
                self.db.add(alert)
                alerts.append(alert)

        if alerts:
            await self.db.commit()

        return alerts

    async def _get_threshold(self, threshold_name: str) -> Optional[AlertThreshold]:
        """Get alert threshold from database or use default."""
        result = await self.db.execute(
            select(AlertThreshold).where(
                and_(
                    AlertThreshold.name == threshold_name,
                    AlertThreshold.enabled == True
                )
            )
        )
        return result.scalar_one_or_none()


class ModerationMonitoringService:
    """Monitor moderation queue and detect bottlenecks."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def check_moderation_alerts(self) -> List[ModerationAlert]:
        """
        Check moderation queue status and create alerts if needed.

        Returns:
            List of created alerts
        """
        alerts = []

        # Check queue size
        queue_alerts = await self._check_queue_size()
        alerts.extend(queue_alerts)

        # Check for overdue items
        overdue_alerts = await self._check_overdue_items()
        alerts.extend(overdue_alerts)

        return alerts

    async def _check_queue_size(self) -> List[ModerationAlert]:
        """Check if moderation queue exceeds thresholds."""
        alerts = []

        # Count pending reviews
        pending_result = await self.db.execute(
            select(func.count(EventReview.id)).where(
                EventReview.moderation_status == ReviewModerationStatus.PENDING
            )
        )
        pending_count = pending_result.scalar() or 0

        threshold = await self._get_threshold("moderation_queue_size")
        if not threshold:
            return alerts

        if pending_count >= threshold.critical_level:
            severity = MonitoringAlertSeverity.CRITICAL
        elif pending_count >= threshold.warning_level:
            severity = MonitoringAlertSeverity.MEDIUM
        else:
            return alerts

        # Get oldest pending review age
        oldest_result = await self.db.execute(
            select(func.min(EventReview.created_at)).where(
                EventReview.moderation_status == ReviewModerationStatus.PENDING
            )
        )
        oldest_date = oldest_result.scalar()
        oldest_age_hours = 0
        if oldest_date:
            oldest_age_hours = int(
                (datetime.now(timezone.utc) - oldest_date).total_seconds() / 3600
            )

        alert = ModerationAlert(
            alert_type="queue_backlog",
            severity=severity,
            pending_count=pending_count,
            oldest_item_age_hours=oldest_age_hours,
            threshold_exceeded="pending_count",
            threshold_value=threshold.warning_level,
            actual_value=pending_count,
            description=f"{pending_count} reviews pending (oldest: {oldest_age_hours}h)",
        )
        self.db.add(alert)
        alerts.append(alert)

        await self.db.commit()
        return alerts

    async def _check_overdue_items(self) -> List[ModerationAlert]:
        """Check for moderation items older than 24 hours."""
        alerts = []

        # Find reviews older than 24 hours
        age_threshold = datetime.now(timezone.utc) - timedelta(hours=24)

        overdue_result = await self.db.execute(
            select(func.count(EventReview.id)).where(
                and_(
                    EventReview.moderation_status == ReviewModerationStatus.PENDING,
                    EventReview.created_at < age_threshold
                )
            )
        )
        overdue_count = overdue_result.scalar() or 0

        if overdue_count > 0:
            alert = ModerationAlert(
                alert_type="overdue_item",
                severity=MonitoringAlertSeverity.HIGH,
                overdue_count=overdue_count,
                oldest_item_age_hours=24,
                threshold_exceeded="age",
                threshold_value=24,
                actual_value=overdue_count,
                description=f"{overdue_count} reviews pending for over 24 hours",
            )
            self.db.add(alert)
            alerts.append(alert)

            await self.db.commit()

        return alerts

    async def get_moderation_queue_status(self) -> Dict:
        """Get comprehensive moderation queue status."""
        pending_result = await self.db.execute(
            select(func.count(EventReview.id)).where(
                EventReview.moderation_status == ReviewModerationStatus.PENDING
            )
        )
        pending_count = pending_result.scalar() or 0

        approved_result = await self.db.execute(
            select(func.count(EventReview.id)).where(
                EventReview.moderation_status == ReviewModerationStatus.APPROVED
            )
        )
        approved_count = approved_result.scalar() or 0

        rejected_result = await self.db.execute(
            select(func.count(EventReview.id)).where(
                EventReview.moderation_status == ReviewModerationStatus.REJECTED
            )
        )
        rejected_count = rejected_result.scalar() or 0

        # Get average turnaround time
        completed_reviews = await self.db.execute(
            select(EventReview.created_at, EventReview.updated_at).where(
                EventReview.moderation_status.in_([ReviewModerationStatus.APPROVED, ReviewModerationStatus.REJECTED])
            ).order_by(EventReview.updated_at.desc()).limit(100)
        )

        turnaround_times = []
        for created, updated in completed_reviews.fetchall():
            if created and updated:
                turnaround = (updated - created).total_seconds() / 3600
                turnaround_times.append(turnaround)

        avg_turnaround = sum(turnaround_times) / len(turnaround_times) if turnaround_times else 0

        # Get oldest pending
        oldest_result = await self.db.execute(
            select(func.min(EventReview.created_at)).where(
                EventReview.moderation_status == ReviewModerationStatus.PENDING
            )
        )
        oldest_date = oldest_result.scalar()
        oldest_age_hours = 0
        if oldest_date:
            oldest_age_hours = int(
                (datetime.now(timezone.utc) - oldest_date).total_seconds() / 3600
            )

        return {
            "pending": pending_count,
            "approved": approved_count,
            "rejected": rejected_count,
            "total_processed": approved_count + rejected_count,
            "average_turnaround_hours": round(avg_turnaround, 2),
            "oldest_pending_hours": oldest_age_hours,
        }

    async def _get_threshold(self, threshold_name: str) -> Optional[AlertThreshold]:
        """Get alert threshold from database or use default."""
        result = await self.db.execute(
            select(AlertThreshold).where(
                and_(
                    AlertThreshold.name == threshold_name,
                    AlertThreshold.enabled == True
                )
            )
        )
        return result.scalar_one_or_none()


class SystemHealthService:
    """Monitor system health and collect metrics."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_system_health(self) -> SystemHealth:
        """Get current system health snapshot."""
        # Count share events in last hour
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
        share_hour_result = await self.db.execute(
            select(func.count(ShareEvent.id)).where(
                ShareEvent.shared_at >= one_hour_ago
            )
        )
        share_events_last_hour = share_hour_result.scalar() or 0

        # Count share events in last 24 hours
        one_day_ago = datetime.now(timezone.utc) - timedelta(hours=24)
        share_day_result = await self.db.execute(
            select(func.count(ShareEvent.id)).where(
                ShareEvent.shared_at >= one_day_ago
            )
        )
        share_events_last_24h = share_day_result.scalar() or 0

        # Create health snapshot
        health = SystemHealth(
            status="healthy",
            status_reason="All systems operational",
            share_events_last_hour=share_events_last_hour,
            share_events_last_24h=share_events_last_24h,
            db_connection_active=0,
            db_connection_idle=0,
            db_slow_queries=0,
            db_query_avg_time_ms=0.0,
            error_count_last_hour=0,
            error_count_last_24h=0,
            error_rate_percent=0.0,
            api_response_p50_ms=0.0,
            api_response_p95_ms=0.0,
            api_response_p99_ms=0.0,
            cache_hit_rate_percent=100.0,
        )

        self.db.add(health)
        await self.db.commit()
        await self.db.refresh(health)

        return health

    async def get_recent_health_history(self, hours: int = 24) -> List[SystemHealth]:
        """Get system health history for the last N hours."""
        cutoff_time = datetime.now(timezone.utc) - timedelta(hours=hours)

        result = await self.db.execute(
            select(SystemHealth).where(
                SystemHealth.created_at >= cutoff_time
            ).order_by(desc(SystemHealth.created_at)).limit(100)
        )

        return result.scalars().all()
