# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
System Status Service

Proactive monitoring, health checking, and transparent status management.
Automatically detects degradation, notifies staff before patrons ask,
and manages graceful degradation of services.

Philosophy: Honesty about tech problems reduces stress for everyone.
Staff are never blamed for technology failures.
"""
import logging
import time
from datetime import datetime, timedelta
from typing import Optional

import redis.asyncio as aioredis
from sqlalchemy import and_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.system_status import (
    IssueComponent,
    StaffNotificationType,
    StaffStatusNotification,
    SystemHealthMetrics,
    SystemStatus,
    SystemStatusLog,
)
from app.core.datetime_utils import utc_now

settings = get_settings()
logger = logging.getLogger(__name__)

# Thresholds for automatic status detection
SLOW_RESPONSE_THRESHOLD_MS = 2000  # p95 > 2s = slow
DEGRADED_RESPONSE_THRESHOLD_MS = 5000  # p95 > 5s = degraded
HIGH_ERROR_RATE_THRESHOLD = 5.0  # > 5% error rate = degraded
CRITICAL_ERROR_RATE_THRESHOLD = 15.0  # > 15% = partial outage
HIGH_CPU_THRESHOLD = 85.0
HIGH_MEMORY_THRESHOLD = 90.0
HIGH_DISK_THRESHOLD = 90.0


class SystemStatusService:
    """
    Service for monitoring system health and managing transparent status reporting.
    """

    async def collect_health_metrics(self, db: AsyncSession) -> SystemHealthMetrics:
        """
        Collect current health metrics from all subsystems.

        Measures database latency, cache health, and system resources.
        Automatically flags slow or degraded states.
        """
        metrics = SystemHealthMetrics(
            organization_id=1,
            recorded_at=utc_now(),
        )

        # Measure database latency
        try:
            start = time.monotonic()
            await db.execute(text("SELECT 1"))
            db_latency = (time.monotonic() - start) * 1000
            metrics.db_query_latency_ms = round(db_latency, 2)
        except Exception as e:
            logger.error(f"Database health check failed: {e}")
            metrics.db_query_latency_ms = -1

        # Measure Redis latency
        redis_client = None
        try:
            redis_client = aioredis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
            )
            start = time.monotonic()
            await redis_client.ping()
            cache_latency = (time.monotonic() - start) * 1000
            metrics.cache_latency_ms = round(cache_latency, 2)

            # Get cache stats
            info = await redis_client.info("stats")
            hits = info.get("keyspace_hits", 0)
            misses = info.get("keyspace_misses", 0)
            total = hits + misses
            metrics.cache_hit_rate_percent = round((hits / total * 100) if total > 0 else 100, 2)
        except Exception as e:
            logger.error(f"Redis health check failed: {e}")
            metrics.cache_latency_ms = -1
        finally:
            if redis_client:
                await redis_client.close()

        # Determine flags
        is_slow = False
        is_degraded = False
        slow_reason = None

        if metrics.db_query_latency_ms and metrics.db_query_latency_ms > 500:
            is_slow = True
            slow_reason = "Database responding slowly"
        if metrics.cache_latency_ms and metrics.cache_latency_ms > 200:
            is_slow = True
            slow_reason = "Cache responding slowly"
        if metrics.db_query_latency_ms and metrics.db_query_latency_ms < 0:
            is_degraded = True
            slow_reason = "Database unreachable"
        if metrics.cache_latency_ms and metrics.cache_latency_ms < 0:
            is_degraded = True
            slow_reason = "Cache unreachable"

        metrics.is_slow = is_slow
        metrics.is_degraded = is_degraded
        metrics.slow_reason = slow_reason

        db.add(metrics)
        await db.commit()
        await db.refresh(metrics)

        return metrics

    async def check_and_auto_report(self, db: AsyncSession) -> Optional[SystemStatusLog]:
        """
        Check current health and automatically create a status report if issues detected.

        This ensures staff are always aware of problems before patrons notice.
        """
        metrics = await self.collect_health_metrics(db)

        if not metrics.is_slow and not metrics.is_degraded:
            return None

        # Check if there's already an active issue for this problem
        result = await db.execute(
            select(SystemStatusLog).where(
                and_(
                    SystemStatusLog.resolved_at.is_(None),
                    SystemStatusLog.status.in_([
                        SystemStatus.SLOW,
                        SystemStatus.DEGRADED,
                        SystemStatus.PARTIAL_OUTAGE,
                    ]),
                )
            )
        )
        existing = result.scalar_one_or_none()
        if existing:
            return existing

        # Auto-create issue
        if metrics.is_degraded:
            status = SystemStatus.DEGRADED
            title = "Automatic detection: System degradation"
        else:
            status = SystemStatus.SLOW
            title = "Automatic detection: Slow performance"

        issue = SystemStatusLog(
            organization_id=1,
            status=status,
            title=title,
            description=f"Automatically detected: {metrics.slow_reason or 'performance issue'}",
            patron_message=(
                "Things are running slower than usual today. "
                "We're aware and working on it. Thank you for your patience."
            ),
            technical_details=f"DB latency: {metrics.db_query_latency_ms}ms, "
                             f"Cache latency: {metrics.cache_latency_ms}ms",
            is_public=True,
            notified_staff=True,
            staff_notified_at=utc_now(),
        )
        db.add(issue)
        await db.commit()
        await db.refresh(issue)

        # Notify staff
        notification = StaffStatusNotification(
            organization_id=1,
            issue_id=issue.id,
            notification_type=StaffNotificationType.DEGRADATION_WARNING,
            title=f"Auto-detected: {title}",
            message=f"The system has automatically detected performance issues. "
                    f"{metrics.slow_reason or 'Unknown cause'}.",
            patron_talking_points=(
                "If patrons notice slowness: 'Yes, our system is running a bit slow right now. "
                "Our technical team is already aware and working on it. "
                "This is a technology issue, not anything anyone did wrong.'"
            ),
            workaround_instructions=(
                "Most operations should still work but may be slower. "
                "If the system becomes completely unresponsive, switch to paper backup procedures."
            ),
            channels=["dashboard"],
            sent_at=utc_now(),
        )
        db.add(notification)
        await db.commit()

        logger.warning(f"Auto-reported system issue: {title} - {metrics.slow_reason}")
        return issue

    async def auto_resolve_if_healthy(self, db: AsyncSession) -> bool:
        """
        If system is healthy again, auto-resolve the auto-detected issue
        and send a 'we're back' notification.
        """
        metrics = await self.collect_health_metrics(db)

        if metrics.is_slow or metrics.is_degraded:
            return False

        # Find auto-detected issues
        result = await db.execute(
            select(SystemStatusLog).where(
                and_(
                    SystemStatusLog.resolved_at.is_(None),
                    SystemStatusLog.title.like("Automatic detection:%"),
                )
            )
        )
        auto_issues = result.scalars().all()

        if not auto_issues:
            return False

        for issue in auto_issues:
            issue.resolved_at = utc_now()
            issue.resolution_notes = "Automatically resolved - system performance returned to normal."
            issue.recovery_alert_sent = True
            issue.recovery_alert_sent_at = utc_now()

            # Send recovery notification
            duration_minutes = int((utc_now() - issue.started_at).total_seconds() / 60)
            notification = StaffStatusNotification(
                organization_id=1,
                issue_id=issue.id,
                notification_type=StaffNotificationType.RECOVERY_COMPLETE,
                title="Systems Back to Normal",
                message=f"Performance has returned to normal (issue lasted {duration_minutes} minutes). "
                        "All features are working as expected.",
                patron_talking_points=(
                    "Good news - everything is back to normal speed. "
                    "Thank you for your patience."
                ),
                channels=["dashboard"],
                sent_at=utc_now(),
            )
            db.add(notification)

        await db.commit()
        logger.info("Auto-resolved performance issues - system healthy again")
        return True

    async def get_component_status(self, db: AsyncSession) -> dict:
        """
        Get the status of each system component.

        Returns a clear, honest assessment of what's working and what's not.
        """
        components = {}

        # Check database
        try:
            start = time.monotonic()
            await db.execute(text("SELECT 1"))
            latency = (time.monotonic() - start) * 1000
            components["database"] = {
                "status": "operational" if latency < 500 else "slow",
                "latency_ms": round(latency, 2),
            }
        except Exception:
            components["database"] = {"status": "down", "latency_ms": None}

        # Check Redis
        redis_client = None
        try:
            redis_client = aioredis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
            )
            start = time.monotonic()
            await redis_client.ping()
            latency = (time.monotonic() - start) * 1000
            components["cache"] = {
                "status": "operational" if latency < 200 else "slow",
                "latency_ms": round(latency, 2),
            }
        except Exception:
            components["cache"] = {"status": "down", "latency_ms": None}
        finally:
            if redis_client:
                await redis_client.close()

        # Check for active issues per component
        result = await db.execute(
            select(SystemStatusLog).where(
                SystemStatusLog.resolved_at.is_(None)
            )
        )
        active_issues = result.scalars().all()

        for issue in active_issues:
            if issue.component:
                comp_name = str(issue.component)
                components[comp_name] = {
                    "status": str(issue.status),
                    "issue": issue.title,
                    "estimated_fix": (
                        issue.estimated_fix_time.isoformat()
                        if issue.estimated_fix_time else None
                    ),
                }

        return components


# Singleton instance
system_status_service = SystemStatusService()
