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

from fastapi import APIRouter, Depends, HTTPException, Request, Query, UploadFile, File, BackgroundTasks
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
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
from ....services.virus_scanner import get_virus_scanner, ScanResult
from ....core.file_validation import validate_file_type, validate_file_size
from ._core.indie_common import (
    get_author_profile, get_author_ebook, check_duplicate_title,
    log_author_action, log_ebook_action
)

logger = logging.getLogger(__name__)


router = APIRouter()


@router.delete("/ebooks/mine/{ebook_id}", response_model=IndieEbookDeleteResponse)
async def delete_my_ebook(
    ebook_id: int,
    delete_request: IndieEbookDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete an ebook and all associated files."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    allowed_statuses = [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REJECTED,
        EbookSubmissionStatus.UNPUBLISHED,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]

    if ebook.submission_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete ebook in '{ebook.submission_status.value}' status."
        )

    ebook_title = ebook.title
    file_path = ebook.file_path
    cover_url = ebook.cover_url

    version_file_paths = []
    for version in ebook.versions:
        if version.snapshot and 'file_path' in version.snapshot:
            version_file_path = version.snapshot.get('file_path')
            if version_file_path and version_file_path != file_path:
                version_file_paths.append(version_file_path)

    file_service = get_file_service()
    cleanup_result = await file_service.cleanup_ebook_files(
        ebook_id=ebook_id,
        author_id=author.id,
        file_path=file_path,
        cover_url=cover_url,
        version_file_paths=version_file_paths if version_file_paths else None,
        soft_delete=delete_request.soft_delete
    )

    log_ebook_action("ebook_deleted", ebook_id, author.id, current_user.id,
                    {"title": ebook_title, "soft_delete": delete_request.soft_delete})

    if ebook.submission_status == EbookSubmissionStatus.REJECTED:
        author.rejected_books = max(0, author.rejected_books - 1)
    author.total_submissions = max(0, author.total_submissions - 1)

    await db.delete(ebook)
    await db.commit()

    file_cleanup_detail = FileCleanupDetail(
        ebook_file_deleted=cleanup_result.ebook_file_deleted,
        cover_file_deleted=cleanup_result.cover_file_deleted,
        version_files_deleted=cleanup_result.version_files_deleted,
        files_moved_to_trash=cleanup_result.files_moved_to_trash,
        deleted_paths=cleanup_result.deleted_paths,
        trash_paths=cleanup_result.trash_paths,
        errors=cleanup_result.errors
    )

    message = f"Ebook '{ebook_title}' has been deleted successfully."
    if delete_request.soft_delete and cleanup_result.files_moved_to_trash > 0:
        message += f" {cleanup_result.files_moved_to_trash} file(s) moved to trash."
    elif cleanup_result.ebook_file_deleted or cleanup_result.cover_file_deleted:
        total_deleted = (
            (1 if cleanup_result.ebook_file_deleted else 0) +
            (1 if cleanup_result.cover_file_deleted else 0) +
            cleanup_result.version_files_deleted
        )
        message += f" {total_deleted} file(s) permanently deleted."

    if cleanup_result.errors:
        message += f" Warning: {len(cleanup_result.errors)} file operation(s) had errors."

    return IndieEbookDeleteResponse(
        success=True,
        ebook_id=ebook_id,
        title=ebook_title,
        message=message,
        soft_delete=delete_request.soft_delete,
        file_cleanup=file_cleanup_detail
    )


@router.get("/ebooks", response_model=list[IndieEbookResponse])
async def get_public_ebooks(
    genre: Optional[str] = Query(None, max_length=100),
    content_rating: Optional[ContentRating] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get public indie ebooks (approved, published books available for borrowing).
    Returns paginated list of published ebooks with basic metadata.
    Filters by genre and content rating if specified.
    """
    from sqlalchemy import and_

    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    query = select(IndieEbook).where(base_filter)

    if genre:
        query = query.where(IndieEbook.genre == genre)

    if content_rating:
        query = query.where(IndieEbook.content_rating == content_rating)

    query = (
        query
        .order_by(IndieEbook.total_borrows.desc(), IndieEbook.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    result = await db.execute(query)
    ebooks = result.scalars().all()

    return [IndieEbookResponse.model_validate(e) for e in ebooks]



@router.get("/ebooks/mine/{ebook_id}/lending", response_model=IndieEbookLendingConfig)
async def get_ebook_lending_config(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get the lending configuration for an author's ebook.
    Returns lending status, copy limits, and borrow duration settings.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return IndieEbookLendingConfig(
        lending_enabled=ebook.lending_enabled,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        current_borrows=ebook.current_borrows,
        available_copies=ebook.available_copies
    )



@router.get("/ebooks/mine/{ebook_id}/submit")
async def get_ebook_submission_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get submission status and readiness information for an ebook.
    Validates whether the ebook can be submitted for review and returns
    current status, validation errors, and submission requirements.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    submission_errors = []

    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        submission_errors.append(
            f"Ebook cannot be submitted in '{ebook.submission_status.value}' status"
        )

    if not ebook.file_path:
        submission_errors.append("Ebook file has not been uploaded")

    if not ebook.title:
        submission_errors.append("Ebook title is required")

    if not ebook.description:
        submission_errors.append("Ebook description is required")

    return {
        "ebook_id": ebook.id,
        "title": ebook.title,
        "current_status": ebook.submission_status.value,
        "can_submit": len(submission_errors) == 0,
        "submission_errors": submission_errors,
        "file_uploaded": bool(ebook.file_path),
        "word_count": ebook.word_count,
        "page_count_estimate": ebook.page_count_estimate,
        "has_cover": bool(ebook.cover_url),
        "submitted_at": ebook.submitted_at
    }



@router.get("/ebooks/mine/{ebook_id}/unpublish")
async def get_ebook_unpublish_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get unpublish eligibility and status information for an ebook.
    Returns whether the ebook can be unpublished and relevant metadata
    (borrow activity, status, implications).
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    can_unpublish = ebook.submission_status == EbookSubmissionStatus.APPROVED
    unpublish_warnings = []

    if not can_unpublish:
        unpublish_warnings.append(
            f"Only published books can be unpublished. Current status: {ebook.submission_status.value}"
        )

    if ebook.current_borrows > 0:
        unpublish_warnings.append(
            f"This book currently has {ebook.current_borrows} active borrows. "
            "Existing patrons can continue reading but no new borrows will be allowed."
        )

    return {
        "ebook_id": ebook.id,
        "title": ebook.title,
        "current_status": ebook.submission_status.value,
        "can_unpublish": can_unpublish,
        "unpublish_warnings": unpublish_warnings,
        "lending_enabled": ebook.lending_enabled,
        "total_borrows": ebook.total_borrows,
        "current_borrows": ebook.current_borrows,
        "average_rating": ebook.average_rating,
        "rating_count": ebook.rating_count
    }



@router.get("/ebooks/mine/{ebook_id}/upload")
async def get_ebook_upload_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get upload status and file information for an ebook.
    Returns whether a file is uploaded and detailed file metadata
    (size, format, hash, word count, page estimate).
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return {
        "ebook_id": ebook.id,
        "title": ebook.title,
        "file_uploaded": bool(ebook.file_path),
        "file_format": ebook.file_format.value if ebook.file_format else None,
        "file_size_bytes": ebook.file_size_bytes,
        "file_size_mb": round(ebook.file_size_bytes / (1024 * 1024), 2) if ebook.file_size_bytes else None,
        "original_filename": ebook.original_filename,
        "file_hash": ebook.file_hash,
        "word_count": ebook.word_count,
        "page_count_estimate": ebook.page_count_estimate,
        "uploaded_at": ebook.updated_at,
        "can_upload": ebook.submission_status in [
            EbookSubmissionStatus.DRAFT,
            EbookSubmissionStatus.REVISION_REQUESTED
        ]
    }



@router.get("/ebooks/mine/{ebook_id}/versions/revert", response_model=IndieEbookVersionListResponse)
async def get_revertible_versions(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get list of versions available for reverting (excluding current state).
    Only returns versions if the ebook is in a state that allows reverting
    (DRAFT or REVISION_REQUESTED status).
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot revert ebook in '{ebook.submission_status.value}' status. "
                   "Only draft or revision_requested ebooks can be reverted."
        )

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

