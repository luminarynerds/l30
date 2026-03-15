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



