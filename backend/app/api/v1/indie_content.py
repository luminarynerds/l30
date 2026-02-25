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

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ...schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse,
    AuthorDashboardStats,
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary,
    IndieEbookVersionResponse, IndieEbookVersionListResponse,
    IndieEbookRevertRequest, IndieEbookRevertResponse,
    IndieEbookDeleteRequest, IndieEbookDeleteResponse, FileCleanupDetail
)
from .auth import get_current_user
from ...services.indie_ebook_service import get_file_service
from ...services.virus_scanner import get_virus_scanner, ScanResult
from ...core.file_validation import validate_file_type, validate_file_size
from .._core.indie_common import (
    get_author_profile, get_author_ebook, check_duplicate_title,
    log_author_action, log_ebook_action
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-content"])


# ============================================================================
# Helper Functions - Author Verification
# ============================================================================

async def require_verified_author(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> IndieAuthor:
    """Require the user to be a verified indie author."""
    author = await get_author_profile(user, db)
    if author.verification_status != AuthorVerificationStatus.VERIFIED:
        raise HTTPException(
            status_code=403,
            detail="Your author account must be verified to perform this action"
        )
    return author


# ============================================================================
# Version History Helpers
# ============================================================================

async def create_version_record(
    ebook: IndieEbook,
    changed_fields: list[str],
    user_id: int,
    db: AsyncSession,
    change_reason: Optional[str] = None
) -> IndieEbookVersion:
    """
    Create a version history record before applying changes to an ebook.

    Args:
        ebook: The ebook being modified
        changed_fields: List of field names that are being changed
        user_id: ID of the user making the change
        db: Database session
        change_reason: Optional description of why the change was made

    Returns:
        The created version record
    """
    result = await db.execute(
        select(func.coalesce(func.max(IndieEbookVersion.version_number), 0))
        .where(IndieEbookVersion.ebook_id == ebook.id)
    )
    current_max_version = result.scalar()
    next_version = current_max_version + 1

    snapshot = {}
    for field in IndieEbookVersion.VERSIONED_FIELDS:
        value = getattr(ebook, field, None)
        if hasattr(value, 'value'):
            value = value.value
        snapshot[field] = value

    version = IndieEbookVersion(
        ebook_id=ebook.id,
        version_number=next_version,
        snapshot=snapshot,
        changed_fields=changed_fields,
        changed_by_id=user_id,
        change_reason=change_reason
    )

    db.add(version)
    return version


async def get_latest_version_number(ebook_id: int, db: AsyncSession) -> int:
    """Get the latest version number for an ebook, or 0 if no versions exist."""
    result = await db.execute(
        select(func.coalesce(func.max(IndieEbookVersion.version_number), 0))
        .where(IndieEbookVersion.ebook_id == ebook_id)
    )
    return result.scalar()


# ============================================================================
# Author Profile Endpoints
# ============================================================================

@router.post("/authors/register", response_model=IndieAuthorResponse)
@limiter.limit("5/hour")
async def register_as_author(
    request: Request,
    author_data: IndieAuthorCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Register current user as an indie author.
    Requires accepting the author agreement.
    """
    existing = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already registered as an author")

    author = IndieAuthor(
        user_id=current_user.id,
        pen_name=author_data.pen_name,
        bio=author_data.bio,
        website_url=author_data.website_url,
        goodreads_url=author_data.goodreads_url,
        amazon_author_url=author_data.amazon_author_url,
        agreement_accepted=True,
        agreement_accepted_at=datetime.now(timezone.utc),
        agreement_version="1.0",
        verification_status=AuthorVerificationStatus.PENDING
    )

    db.add(author)
    await db.commit()
    await db.refresh(author)

    log_author_action("author_registered", author.id, current_user.id)

    return author


@router.get("/authors/me", response_model=IndieAuthorResponse)
async def get_my_author_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's author profile."""
    return await get_author_profile(current_user, db)


@router.patch("/authors/me", response_model=IndieAuthorResponse)
async def update_my_author_profile(
    update_data: IndieAuthorUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update current user's author profile."""
    author = await get_author_profile(current_user, db)

    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(author, field, value)

    await db.commit()
    await db.refresh(author)

    log_author_action("author_updated", author.id, current_user.id)

    return author


@router.get("/authors/me/dashboard", response_model=AuthorDashboardStats)
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get dashboard statistics for the author."""
    author = await get_author_profile(current_user, db)

    result = await db.execute(
        select(
            func.count(IndieEbook.id).label("total"),
            func.count(IndieEbook.id).filter(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
            ).label("published"),
            func.count(IndieEbook.id).filter(
                IndieEbook.submission_status.in_([
                    EbookSubmissionStatus.SUBMITTED,
                    EbookSubmissionStatus.AI_REVIEW,
                    EbookSubmissionStatus.STAFF_REVIEW
                ])
            ).label("pending"),
            func.sum(IndieEbook.total_borrows).label("total_borrows"),
            func.sum(IndieEbook.current_borrows).label("current_borrows"),
            func.avg(IndieEbook.average_rating).label("avg_rating"),
            func.sum(IndieEbook.rating_count).label("total_ratings")
        ).where(IndieEbook.author_id == author.id)
    )
    stats = result.one()

    return AuthorDashboardStats(
        total_books=stats.total or 0,
        published_books=stats.published or 0,
        pending_review=stats.pending or 0,
        total_borrows=stats.total_borrows or 0,
        current_borrows=stats.current_borrows or 0,
        average_rating=float(stats.avg_rating) if stats.avg_rating else None,
        total_ratings=stats.total_ratings or 0,
        trust_level=author.trust_level,
        verification_status=author.verification_status
    )


# ============================================================================
# Ebook Management Endpoints
# ============================================================================

@router.post("/ebooks", response_model=IndieEbookResponse)
async def create_ebook(
    ebook_data: IndieEbookCreate,
    author: IndieAuthor = Depends(require_verified_author),
    db: AsyncSession = Depends(get_db)
):
    """Create a new ebook entry (metadata only). File is uploaded separately."""
    await check_duplicate_title(ebook_data.title, author.id, db)

    ebook = IndieEbook(
        author_id=author.id,
        title=ebook_data.title,
        description=ebook_data.description,
        genre=ebook_data.genre,
        subjects=ebook_data.subjects,
        language=ebook_data.language,
        isbn=ebook_data.isbn,
        publication_year=ebook_data.publication_year,
        content_rating=ebook_data.content_rating,
        content_warnings=ebook_data.content_warnings,
        submission_status=EbookSubmissionStatus.DRAFT
    )

    author.total_submissions += 1

    db.add(ebook)
    await db.commit()
    await db.refresh(ebook)

    log_ebook_action("ebook_created", ebook.id, author.id, ebook.author.user_id)

    return ebook


@router.get("/ebooks/mine", response_model=list[AuthorEbookSummary])
async def list_my_ebooks(
    status: Optional[EbookSubmissionStatus] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all ebooks by the current author."""
    author = await get_author_profile(current_user, db)

    query = select(IndieEbook).where(IndieEbook.author_id == author.id)

    if status:
        query = query.where(IndieEbook.submission_status == status)

    query = query.order_by(IndieEbook.created_at.desc())

    result = await db.execute(query)
    ebooks = result.scalars().all()

    return [AuthorEbookSummary.model_validate(e) for e in ebooks]


@router.get("/ebooks/mine/{ebook_id}", response_model=IndieEbookResponse)
async def get_my_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get details of a specific ebook owned by the author."""
    author = await get_author_profile(current_user, db)
    return await get_author_ebook(ebook_id, author, db)


@router.patch("/ebooks/mine/{ebook_id}", response_model=IndieEbookResponse)
async def update_my_ebook(
    ebook_id: int,
    update_data: IndieEbookUpdate,
    change_reason: Optional[str] = Query(None, max_length=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Update ebook metadata. Only allowed for draft/revision_requested status.
    Creates a version history record before applying changes.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(status_code=400, detail="Cannot edit ebook in current status")

    update_dict = update_data.model_dump(exclude_unset=True)

    if 'title' in update_dict:
        await check_duplicate_title(
            update_dict['title'],
            author.id,
            db,
            exclude_ebook_id=ebook_id
        )

    versioned_changes = [
        field for field in update_dict.keys()
        if field in IndieEbookVersion.VERSIONED_FIELDS
    ]

    if versioned_changes:
        await create_version_record(
            ebook=ebook,
            changed_fields=versioned_changes,
            user_id=current_user.id,
            db=db,
            change_reason=change_reason
        )

    for field, value in update_dict.items():
        setattr(ebook, field, value)

    await db.commit()
    await db.refresh(ebook)

    log_ebook_action("ebook_updated", ebook.id, author.id, current_user.id)

    return ebook


@router.post("/ebooks/mine/{ebook_id}/upload", response_model=FileUploadResponse)
@limiter.limit("10/hour")
async def upload_ebook_file(
    request: Request,
    ebook_id: int,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload the ebook file. Validates file type and size, scans for issues."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    file_service = get_file_service()

    file_content = await file.read()
    file_size = len(file_content)
    await file.seek(0)

    # Magic-byte validation: reject files whose content doesn't match an allowed type
    content_start = file_content[:16]
    detected_mime = validate_file_type(content_start, file.filename or "unknown")
    if detected_mime is None:
        raise HTTPException(
            status_code=400,
            detail="File type not allowed. Accepted types: PDF, EPUB, MOBI, PNG, JPEG, GIF, WebP"
        )

    # Size validation by category
    size_category = 'manuscript' if detected_mime in (
        'application/pdf', 'application/epub+zip'
    ) else 'image'
    if not validate_file_size(file_size, size_category):
        max_mb = file_size // (1024 * 1024)
        raise HTTPException(
            status_code=400,
            detail=f"File too large for {size_category} category"
        )

    is_valid, error_msg, file_format = file_service.validate_file(
        file.filename or "unknown",
        file_size,
        file.content_type or "application/octet-stream"
    )

    if not is_valid:
        raise HTTPException(status_code=400, detail=error_msg)

    virus_scanner = get_virus_scanner()
    scan_result = await virus_scanner.scan_file(
        file_content=file_content,
        filename=file.filename or "unknown",
        expected_format=file_format.value if file_format else "unknown"
    )

    if not scan_result.is_safe:
        logger.warning(
            f"File upload rejected for ebook {ebook_id}: "
            f"status={scan_result.status.value}, message={scan_result.message}"
        )

        if scan_result.status == ScanResult.ERROR:
            raise HTTPException(
                status_code=503,
                detail="Virus scanning service is unavailable. Please try again later."
            )
        elif scan_result.status == ScanResult.INFECTED:
            detail = "The uploaded file has been flagged as potentially harmful and cannot be accepted."
        elif scan_result.status == ScanResult.SUSPICIOUS:
            detail = f"The uploaded file failed security validation: {scan_result.message}."
        else:
            detail = "Unable to complete security scan of the uploaded file."

        raise HTTPException(status_code=400, detail=detail)

    file_obj = BytesIO(file_content)

    file_path, file_hash, saved_size = await file_service.save_file(
        file_obj,
        author.id,
        ebook.id,
        file.filename or "ebook"
    )

    ebook.file_path = file_path
    ebook.file_format = file_format
    ebook.file_size_bytes = saved_size
    ebook.file_hash = file_hash
    ebook.original_filename = file.filename

    word_count, page_count = await file_service.estimate_word_count(
        file_path, file_format
    )
    ebook.word_count = word_count
    ebook.page_count_estimate = page_count

    await db.commit()

    logger.info(
        "Upload audit: user_id=%s filename=%s size=%s mime=%s ebook_id=%s timestamp=%s",
        current_user.id,
        file.filename,
        saved_size,
        detected_mime,
        ebook.id,
        datetime.now(timezone.utc).isoformat(),
    )

    log_ebook_action("ebook_file_uploaded", ebook.id, author.id, current_user.id,
                    {"file_size": saved_size, "word_count": word_count})

    return FileUploadResponse(
        success=True,
        file_format=file_format,
        file_size_bytes=saved_size,
        file_hash=file_hash,
        word_count=word_count,
        page_count_estimate=page_count,
        message="File uploaded successfully"
    )


@router.post("/ebooks/mine/{ebook_id}/submit", response_model=IndieEbookResponse)
async def submit_ebook_for_review(
    ebook_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Submit ebook for review. Triggers AI review process."""
    from .indie_circulation import run_ai_review

    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(status_code=400, detail="Ebook is not in a submittable state")

    if not ebook.file_path:
        raise HTTPException(status_code=400, detail="Please upload the ebook file before submitting")

    ebook.submission_status = EbookSubmissionStatus.SUBMITTED
    ebook.submitted_at = datetime.now(timezone.utc)

    await db.commit()

    background_tasks.add_task(run_ai_review, ebook.id)

    await db.refresh(ebook)

    log_ebook_action("ebook_submitted", ebook.id, author.id, current_user.id)

    return ebook


@router.patch("/ebooks/mine/{ebook_id}/lending", response_model=IndieEbookResponse)
async def update_ebook_lending_config(
    ebook_id: int,
    config: IndieEbookLendingConfig,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update lending configuration for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    update_dict = config.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(ebook, field, value)

    await db.commit()
    await db.refresh(ebook)

    log_ebook_action("ebook_lending_config_updated", ebook.id, author.id, current_user.id)

    return ebook


@router.post("/ebooks/mine/{ebook_id}/unpublish", response_model=IndieEbookResponse)
async def unpublish_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Unpublish an ebook (remove from catalog but keep data)."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(status_code=400, detail="Only published ebooks can be unpublished")

    ebook.submission_status = EbookSubmissionStatus.UNPUBLISHED
    ebook.lending_enabled = False

    author.approved_books = max(0, author.approved_books - 1)

    await db.commit()
    await db.refresh(ebook)

    log_ebook_action("ebook_unpublished", ebook.id, author.id, current_user.id)

    return ebook


# ============================================================================
# Version History Endpoints
# ============================================================================

@router.get("/ebooks/mine/{ebook_id}/versions", response_model=IndieEbookVersionListResponse)
async def get_ebook_versions(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get version history for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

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


# ============================================================================
# Ebook Deletion Endpoint
# ============================================================================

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

