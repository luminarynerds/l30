# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Download event logging and anomaly detection service."""
import hashlib
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, func, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.download_event import DownloadEvent, DownloadAnomaly, AnomalyType, AnomalyStatus

logger = logging.getLogger(__name__)

# Anomaly thresholds
RAPID_DOWNLOAD_WINDOW_MINUTES = 5
RAPID_DOWNLOAD_THRESHOLD = 10
MULTIPLE_IP_WINDOW_HOURS = 1
MULTIPLE_IP_THRESHOLD = 5
EXCESSIVE_VOLUME_WINDOW_HOURS = 24
EXCESSIVE_VOLUME_THRESHOLD = 50


class DownloadTrackingService:
    """Logs download events and detects anomalous patterns."""

    def _hash_ip(self, ip: str) -> str:
        settings = get_settings()
        salt = settings.download_ip_hash_salt
        return hashlib.sha256(f"{salt}:{ip}".encode()).hexdigest()

    async def log_download(
        self, borrow_id: int, user_id: int, ebook_id: int,
        ip_address: str, user_agent: str | None,
        file_format: str | None, file_size: int | None,
        watermark_id: str | None, is_range: bool,
        db: AsyncSession,
    ) -> DownloadEvent:
        """Log a download event and check for anomalies."""
        event = DownloadEvent(
            borrow_id=borrow_id,
            user_id=user_id,
            ebook_id=ebook_id,
            ip_hash=self._hash_ip(ip_address),
            user_agent=user_agent[:500] if user_agent else None,
            file_format=file_format,
            file_size_bytes=file_size,
            watermark_id=watermark_id,
            is_range_request=is_range,
        )
        db.add(event)
        await db.flush()

        # Check anomalies (non-blocking)
        try:
            await self._check_anomalies(user_id, ebook_id, ip_address, db)
        except Exception as e:
            logger.warning("Anomaly check failed: %s", e)

        return event

    async def _check_anomalies(self, user_id: int, ebook_id: int, ip: str, db: AsyncSession):
        now = datetime.now(timezone.utc)
        ip_hash = self._hash_ip(ip)

        # 1. Rapid downloads
        rapid_window = now - timedelta(minutes=RAPID_DOWNLOAD_WINDOW_MINUTES)
        rapid_result = await db.execute(
            select(func.count(DownloadEvent.id)).where(
                DownloadEvent.user_id == user_id,
                DownloadEvent.created_at >= rapid_window,
            )
        )
        if (rapid_result.scalar() or 0) >= RAPID_DOWNLOAD_THRESHOLD:
            await self._create_anomaly(user_id, ebook_id, AnomalyType.RAPID_DOWNLOADS,
                                       f"{RAPID_DOWNLOAD_THRESHOLD}+ downloads in {RAPID_DOWNLOAD_WINDOW_MINUTES}min", db)

        # 2. Multiple IPs
        multi_ip_window = now - timedelta(hours=MULTIPLE_IP_WINDOW_HOURS)
        ip_result = await db.execute(
            select(func.count(func.distinct(DownloadEvent.ip_hash))).where(
                DownloadEvent.user_id == user_id,
                DownloadEvent.created_at >= multi_ip_window,
            )
        )
        if (ip_result.scalar() or 0) >= MULTIPLE_IP_THRESHOLD:
            await self._create_anomaly(user_id, ebook_id, AnomalyType.MULTIPLE_IPS,
                                       f"{MULTIPLE_IP_THRESHOLD}+ distinct IPs in {MULTIPLE_IP_WINDOW_HOURS}h", db)

        # 3. Excessive volume
        volume_window = now - timedelta(hours=EXCESSIVE_VOLUME_WINDOW_HOURS)
        volume_result = await db.execute(
            select(func.count(DownloadEvent.id)).where(
                DownloadEvent.user_id == user_id,
                DownloadEvent.created_at >= volume_window,
            )
        )
        if (volume_result.scalar() or 0) >= EXCESSIVE_VOLUME_THRESHOLD:
            await self._create_anomaly(user_id, ebook_id, AnomalyType.EXCESSIVE_VOLUME,
                                       f"{EXCESSIVE_VOLUME_THRESHOLD}+ downloads in {EXCESSIVE_VOLUME_WINDOW_HOURS}h", db)

    async def _create_anomaly(self, user_id: int, ebook_id: int | None, anomaly_type: AnomalyType,
                               details: str, db: AsyncSession):
        # Don't create duplicate open anomalies
        existing = await db.execute(
            select(DownloadAnomaly).where(
                DownloadAnomaly.user_id == user_id,
                DownloadAnomaly.anomaly_type == anomaly_type,
                DownloadAnomaly.status == AnomalyStatus.OPEN,
            )
        )
        if existing.scalar_one_or_none():
            return

        anomaly = DownloadAnomaly(
            user_id=user_id,
            ebook_id=ebook_id,
            anomaly_type=anomaly_type,
            details=details,
        )
        db.add(anomaly)
        logger.warning("Download anomaly flagged: user=%d type=%s", user_id, anomaly_type.value)

    async def purge_old_events(self, db: AsyncSession) -> int:
        """Purge download events older than retention period."""
        settings = get_settings()
        cutoff = datetime.now(timezone.utc) - timedelta(days=settings.download_retention_days)
        result = await db.execute(
            delete(DownloadEvent).where(DownloadEvent.created_at < cutoff)
        )
        await db.commit()
        count = result.rowcount
        if count:
            logger.info("Purged %d download events older than %d days", count, settings.download_retention_days)
        return count


_service: DownloadTrackingService | None = None


def get_download_tracking_service() -> DownloadTrackingService:
    global _service
    if _service is None:
        _service = DownloadTrackingService()
    return _service
