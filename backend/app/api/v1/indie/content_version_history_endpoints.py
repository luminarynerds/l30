"""
Indie Content Management - Consolidated Author & Ebook Management

Unified endpoints for:
- Author registration and profile management
- Author dashboard and statistics
- Ebook creation and metadata management
- File upload and validation
- Submission workflow
- Lending configuration
- Version history management
- Ebook deletion

This module consolidates indie_authors.py and indie_ebooks.py
for better code organization and reduced duplication.
"""
import logging
from datetime import datetime, timezone
from typing import Optional
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, Request, Query, UploadFile, File, BackgroundTasks, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ....schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse,
    AuthorDashboardStats,
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary,
    IndieEbookVersionResponse, IndieEbookVersionListResponse,
    IndieEbookRevertRequest, IndieEbookRevertResponse,
    IndieEbookDeleteRequest, IndieEbookDeleteResponse, FileCleanupDetail
)
from ..auth import get_current_user
from ....services.indie_ebook_service import get_file_service
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....utils.patron_hash import generate_patron_hash
from ....services.virus_scanner import get_virus_scanner, ScanResult
from ....core.file_validation import validate_file_type, validate_file_size
from .._core.indie_common import (
    get_author_profile, get_author_ebook, check_duplicate_title,
    log_author_action, log_ebook_action
)

logger = logging.getLogger(__name__)


router = APIRouter()


@router.get("/ebooks/mine/{ebook_id}/versions", response_model=IndieEbookVersionListResponse)
async def get_ebook_versions(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get version history for an ebook."""
    author = await get_author_profile(current_user, db)
    await get_author_ebook(ebook_id, author, db)

    result = await db.execute(
        select(IndieEbookVersion)
        .where(IndieEbookVersion.ebook_id == ebook_id)
        .order_by(IndieEbookVersion.version_number.desc())
    )
    versions = result.scalars().all()

    current_version = await get_latest_version_number(ebook_id, db)

    return IndieEbookVersionListResponse(
        items=[IndieEbookVersionResponse.model_validate(v) for v in versions],
        total=len(versions),
        ebook_id=ebook_id,
        current_version=current_version
    )


@router.get("/ebooks/mine/{ebook_id}/versions/{version_id}", response_model=IndieEbookVersionResponse)
async def get_ebook_version(
    ebook_id: int,
    version_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific version record for an ebook."""
    author = await get_author_profile(current_user, db)
    await get_author_ebook(ebook_id, author, db)

    result = await db.execute(
        select(IndieEbookVersion)
        .where(
            IndieEbookVersion.id == version_id,
            IndieEbookVersion.ebook_id == ebook_id
        )
    )
    version = result.scalar_one_or_none()

    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

    return IndieEbookVersionResponse.model_validate(version)


@router.post("/ebooks/mine/{ebook_id}/versions/revert", response_model=IndieEbookRevertResponse)
async def revert_ebook_to_version(
    ebook_id: int,
    revert_request: IndieEbookRevertRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Revert an ebook to a previous version."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(status_code=400, detail="Cannot revert ebook in current status")

    result = await db.execute(
        select(IndieEbookVersion)
        .where(
            IndieEbookVersion.id == revert_request.version_id,
            IndieEbookVersion.ebook_id == ebook_id
        )
    )
    target_version = result.scalar_one_or_none()

    if not target_version:
        raise HTTPException(status_code=404, detail="Version not found")

    reason = revert_request.reason or f"Reverted to version {target_version.version_number}"
    all_versioned_fields = list(IndieEbookVersion.VERSIONED_FIELDS)

    await create_version_record(
        ebook=ebook,
        changed_fields=all_versioned_fields,
        user_id=current_user.id,
        db=db,
        change_reason=reason
    )

    restored_fields = []
    snapshot = target_version.snapshot

    for field in IndieEbookVersion.VERSIONED_FIELDS:
        if field in snapshot:
            old_value = snapshot[field]
            current_value = getattr(ebook, field, None)

            if field == 'content_rating' and old_value is not None:
                from ..models.indie_author import ContentRating
                try:
                    old_value = ContentRating(old_value)
                except ValueError:
                    logger.warning("Invalid ContentRating enum value: %s", old_value)
                    pass

            if hasattr(current_value, 'value'):
                current_value = current_value.value
            if old_value != current_value:
                restored_fields.append(field)

            setattr(ebook, field, old_value)

    await db.commit()
    await db.refresh(ebook)

    new_version = await get_latest_version_number(ebook_id, db)

    log_ebook_action("ebook_reverted", ebook.id, author.id, current_user.id,
                    {"revert_version": target_version.version_number})

    return IndieEbookRevertResponse(
        success=True,
        reverted_to_version=target_version.version_number,
        new_version_number=new_version,
        restored_fields=restored_fields,
        message=f"Successfully reverted to version {target_version.version_number}"
    )


