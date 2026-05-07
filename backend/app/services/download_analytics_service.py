# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Download analytics aggregation service."""
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.download_event import DownloadEvent, DownloadAnomaly, AnomalyStatus

logger = logging.getLogger(__name__)


class DownloadAnalyticsService:
    """Aggregation queries for download stats."""

    async def get_system_stats(self, db: AsyncSession, days: int = 30) -> dict:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)

        total = await db.execute(
            select(func.count(DownloadEvent.id)).where(DownloadEvent.created_at >= cutoff)
        )
        users = await db.execute(
            select(func.count(func.distinct(DownloadEvent.user_id))).where(DownloadEvent.created_at >= cutoff)
        )
        ebooks = await db.execute(
            select(func.count(func.distinct(DownloadEvent.ebook_id))).where(DownloadEvent.created_at >= cutoff)
        )
        anomalies = await db.execute(
            select(func.count(DownloadAnomaly.id)).where(DownloadAnomaly.status == AnomalyStatus.OPEN)
        )

        return {
            "total_downloads": total.scalar() or 0,
            "unique_users": users.scalar() or 0,
            "unique_ebooks": ebooks.scalar() or 0,
            "anomalies_open": anomalies.scalar() or 0,
            "period_days": days,
        }

    async def get_ebook_stats(self, ebook_id: int, db: AsyncSession, days: int = 30) -> dict:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)

        total = await db.execute(
            select(func.count(DownloadEvent.id)).where(
                DownloadEvent.ebook_id == ebook_id,
                DownloadEvent.created_at >= cutoff,
            )
        )
        users = await db.execute(
            select(func.count(func.distinct(DownloadEvent.user_id))).where(
                DownloadEvent.ebook_id == ebook_id,
                DownloadEvent.created_at >= cutoff,
            )
        )

        return {
            "ebook_id": ebook_id,
            "total_downloads": total.scalar() or 0,
            "unique_users": users.scalar() or 0,
            "period_days": days,
        }

    async def get_open_anomalies(self, db: AsyncSession) -> list[DownloadAnomaly]:
        result = await db.execute(
            select(DownloadAnomaly)
            .where(DownloadAnomaly.status == AnomalyStatus.OPEN)
            .order_by(DownloadAnomaly.created_at.desc())
        )
        return list(result.scalars().all())


_service: DownloadAnalyticsService | None = None


def get_download_analytics_service() -> DownloadAnalyticsService:
    global _service
    if _service is None:
        _service = DownloadAnalyticsService()
    return _service
