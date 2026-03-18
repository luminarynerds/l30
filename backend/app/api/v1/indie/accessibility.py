"""EPUB accessibility validation API endpoints."""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....models.indie_author import IndieEbook
from ....schemas.accessibility import (
    AccessibilityReportResponse, AccessibilitySummaryResponse, AccessibilityOverrideRequest,
)
from ....services.accessibility_service import get_accessibility_service
from ....services.indie_ebook_service import get_file_service
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/accessibility", tags=["indie-accessibility"])


@router.get("/{ebook_id}/report", response_model=AccessibilityReportResponse)
async def get_accessibility_report(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get accessibility report for an ebook (author or staff)."""
    result = await db.execute(select(IndieEbook).where(IndieEbook.id == ebook_id))
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    return AccessibilityReportResponse(
        ebook_id=ebook_id,
        score=ebook.accessibility_score,
        metadata=ebook.accessibility_metadata,
        violations=ebook.accessibility_metadata.get("violations", []) if ebook.accessibility_metadata else [],
        violation_count=len(ebook.accessibility_metadata.get("violations", [])) if ebook.accessibility_metadata else 0,
        critical_count=ebook.accessibility_metadata.get("critical_count", 0) if ebook.accessibility_metadata else 0,
        serious_count=ebook.accessibility_metadata.get("serious_count", 0) if ebook.accessibility_metadata else 0,
        minor_count=ebook.accessibility_metadata.get("minor_count", 0) if ebook.accessibility_metadata else 0,
    )


@router.get("/{ebook_id}/summary", response_model=AccessibilitySummaryResponse)
async def get_accessibility_summary(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get brief accessibility summary (public)."""
    result = await db.execute(select(IndieEbook).where(IndieEbook.id == ebook_id))
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    return AccessibilitySummaryResponse(
        ebook_id=ebook_id,
        score=ebook.accessibility_score,
        violation_count=ebook.accessibility_metadata.get("violation_count", 0) if ebook.accessibility_metadata else 0,
        critical_count=ebook.accessibility_metadata.get("critical_count", 0) if ebook.accessibility_metadata else 0,
        reviewed_at=str(ebook.accessibility_reviewed_at) if ebook.accessibility_reviewed_at else None,
    )


@router.post("/{ebook_id}/recheck", response_model=AccessibilityReportResponse)
async def recheck_accessibility(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-run accessibility check (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))

    result = await db.execute(select(IndieEbook).where(IndieEbook.id == ebook_id))
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    if not ebook.file_path:
        raise HTTPException(status_code=400, detail=error_detail("FILE_NOT_FOUND"))

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)
    if not file_path:
        raise HTTPException(status_code=404, detail=error_detail("FILE_NOT_ON_SERVER"))

    service = get_accessibility_service()
    fmt = ebook.file_format.value if ebook.file_format else "epub"

    if fmt in ("epub", "application/epub+zip"):
        report = await service.check_epub(str(file_path))
    elif fmt in ("pdf", "application/pdf"):
        report = await service.check_pdf(str(file_path))
    else:
        report = {"score": None, "error": f"Unsupported format: {fmt}", "violations": []}

    # Update ebook
    from datetime import datetime, timezone as tz
    ebook.accessibility_score = report.get("score")
    ebook.accessibility_metadata = report
    ebook.accessibility_reviewed_at = datetime.now(tz.utc)
    await db.commit()

    return AccessibilityReportResponse(
        ebook_id=ebook_id,
        **report,
    )


@router.post("/{ebook_id}/override", response_model=AccessibilitySummaryResponse)
async def override_accessibility_score(
    ebook_id: int,
    body: AccessibilityOverrideRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff override of accessibility score with notes."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("ADMIN_REQUIRED"))

    result = await db.execute(select(IndieEbook).where(IndieEbook.id == ebook_id))
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    from datetime import datetime, timezone as tz
    ebook.accessibility_score = body.score
    meta = ebook.accessibility_metadata or {}
    meta["override"] = {"score": body.score, "notes": body.notes, "by": current_user.id}
    ebook.accessibility_metadata = meta
    ebook.accessibility_reviewed_at = datetime.now(tz.utc)
    await db.commit()

    return AccessibilitySummaryResponse(
        ebook_id=ebook_id,
        score=body.score,
        reviewed_at=str(ebook.accessibility_reviewed_at),
    )
