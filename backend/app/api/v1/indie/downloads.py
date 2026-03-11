"""Download tracking admin endpoints."""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....models.download_event import DownloadAnomaly, AnomalyStatus
from ....schemas.download_tracking import (
    DownloadAnomalyResponse, AnomalyReviewRequest,
    DownloadStatsResponse, EbookDownloadStats,
)
from ....services.download_analytics_service import get_download_analytics_service
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/downloads", tags=["indie-downloads"])


def _require_staff(user: User):
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))


@router.get("/stats", response_model=DownloadStatsResponse)
async def get_download_stats(
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """System-wide download stats (staff only)."""
    _require_staff(current_user)
    service = get_download_analytics_service()
    stats = await service.get_system_stats(db, days)
    return DownloadStatsResponse(**stats)


@router.get("/stats/{ebook_id}", response_model=EbookDownloadStats)
async def get_ebook_download_stats(
    ebook_id: int,
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Per-ebook download stats (staff only)."""
    _require_staff(current_user)
    service = get_download_analytics_service()
    stats = await service.get_ebook_stats(ebook_id, db, days)
    return EbookDownloadStats(**stats)


@router.get("/anomalies", response_model=list[DownloadAnomalyResponse])
async def list_anomalies(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List open download anomalies (staff only)."""
    _require_staff(current_user)
    service = get_download_analytics_service()
    anomalies = await service.get_open_anomalies(db)
    return [DownloadAnomalyResponse.model_validate(a) for a in anomalies]


@router.post("/anomalies/{anomaly_id}/review", response_model=DownloadAnomalyResponse)
async def review_anomaly(
    anomaly_id: int,
    body: AnomalyReviewRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Review a download anomaly (staff only)."""
    _require_staff(current_user)

    from sqlalchemy import select
    result = await db.execute(select(DownloadAnomaly).where(DownloadAnomaly.id == anomaly_id))
    anomaly = result.scalar_one_or_none()
    if not anomaly:
        raise HTTPException(status_code=404, detail=error_detail("NOT_FOUND"))

    status_map = {"dismissed": AnomalyStatus.DISMISSED, "confirmed": AnomalyStatus.CONFIRMED}
    if body.decision not in status_map:
        raise HTTPException(status_code=400, detail=error_detail("VALIDATION_ERROR"))

    anomaly.status = status_map[body.decision]
    anomaly.reviewer_id = current_user.id
    anomaly.review_notes = body.notes
    anomaly.reviewed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(anomaly)
    return DownloadAnomalyResponse.model_validate(anomaly)
