"""
Indie Watermark / Social DRM — Admin forensic trace endpoint.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....schemas.watermark import WatermarkTraceResponse
from ....services.watermark_service import get_watermark_service
from ...v1.auth import get_current_user
from ..indie.error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/watermark", tags=["indie-watermark"])


def _require_admin(user: User) -> None:
    if user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail("ADMIN_REQUIRED"),
        )


@router.post("/trace", response_model=WatermarkTraceResponse)
async def trace_watermark(
    file: UploadFile,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a suspect EPUB or PDF. Extracts the embedded watermark and returns
    the associated patron (hashed), library, borrow ID, and timestamp.

    Admin only.
    """
    _require_admin(current_user)

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_detail("VALIDATION_ERROR"),
        )

    service = get_watermark_service()
    record = await service.trace_file(file_bytes, db)

    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=error_detail("WATERMARK_NOT_FOUND"),
        )

    ebook_title = record.ebook.title if record.ebook else ""
    user_email = record.user.email if record.user else None

    return WatermarkTraceResponse(
        watermark_id=record.watermark_id,
        patron_hash=record.patron_hash,
        library_id=record.library_id,
        borrow_id=record.borrow_id,
        ebook_id=record.ebook_id,
        ebook_title=ebook_title,
        user_id=record.user_id,
        user_email=user_email,
        borrow_timestamp=record.borrow_timestamp,
        file_format=record.file_format,
        file_sha256=record.file_sha256,
    )
