"""
Indie Author Ebook Management API Endpoints

Provides endpoints for:
- Ebook creation and metadata management
- File upload and validation
- Submission workflow
- Lending configuration
"""
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request, BackgroundTasks, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...core.rate_limit import limiter
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ...schemas.indie_author import (
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary,
    IndieEbookVersionResponse, IndieEbookVersionListResponse,
    IndieEbookRevertRequest, IndieEbookRevertResponse,
    IndieEbookDeleteRequest, IndieEbookDeleteResponse, FileCleanupDetail
)
from ...services.indie_ebook_service import get_file_service
from ...services.virus_scanner import get_virus_scanner, ScanResult
from .auth import get_current_user
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-ebooks"])


# ============================================================================
# Helper Functions
# ============================================================================

async def get_author_profile(user: User, db: AsyncSession) -> IndieAuthor:
    """Get author profile for current user, raise 404 if not found."""
    author = await get_or_404(db, IndieAuthor, user.id, "Author profile not found")
    return author


async def require_verified_author(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> IndieAuthor:
    """Require the user to be a verified indie author."""
    author = await get_author_profile(user, db)
    if author.verification_status != AuthorVerificationStatus.VERIFIED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your author account must be verified to perform this action"
        )
    return author


async def get_author_ebook(
    ebook_id: int,
    author: IndieAuthor,
    db: AsyncSession
) -> IndieEbook:
    """Get an ebook owned by the author."""
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ebook not found")
    return ebook


async def check_duplicate_title(
    title: str,
    author_id: int,
    db: AsyncSession,
    exclude_ebook_id: Optional[int] = None
) -> None:
    """
    Check if an ebook with the same title already exists for this author.
    Uses case-insensitive comparison.

    Args:
        title: The title to check
        author_id: The author's ID
        db: Database session
        exclude_ebook_id: Optional ebook ID to exclude from the check (for updates)

    Raises:
        HTTPException: 409 Conflict if a duplicate title is found
    """
    query = select(IndieEbook).where(
        IndieEbook.author_id == author_id,
        func.lower(IndieEbook.title) == title.lower()
    )

    if exclude_ebook_id is not None:
        query = query.where(IndieEbook.id != exclude_ebook_id)

    result = await db.execute(query)
    existing_ebook = result.scalar_one_or_none()

    if existing_ebook:
        raise HTTPException(
            status_code=409,
            detail=f"You already have an ebook with the title '{existing_ebook.title}'. Please choose a different title."
        )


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
    # Get the next version number for this ebook
    result = await db.execute(
        select(func.coalesce(func.max(IndieEbookVersion.version_number), 0))
        .where(IndieEbookVersion.ebook_id == ebook.id)
    )
    current_max_version = result.scalar()
    next_version = current_max_version + 1

    # Create a snapshot of the current versioned field values
    snapshot = {}
    for field in IndieEbookVersion.VERSIONED_FIELDS:
        value = getattr(ebook, field, None)
        # Handle enum values by converting to string
        if hasattr(value, 'value'):
            value = value.value
        snapshot[field] = value

    # Create the version record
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
# Ebook Management Endpoints
# ============================================================================

@router.post("/ebooks", response_model=IndieEbookResponse, status_code=status.HTTP_201_CREATED)
async def create_ebook(
    ebook_data: IndieEbookCreate,
    author: IndieAuthor = Depends(require_verified_author),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new ebook entry (metadata only).
    File is uploaded separately.
    """
    # Check for duplicate title by this author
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
    change_reason: Optional[str] = Query(None, max_length=500, description="Optional reason for the change"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Update ebook metadata. Only allowed for draft/revision_requested status.
    Creates a version history record before applying changes.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Only allow edits in certain states
    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot edit ebook in current status"
        )

    update_dict = update_data.model_dump(exclude_unset=True)

    # Check for duplicate title if title is being updated
    if 'title' in update_dict:
        await check_duplicate_title(
            update_dict['title'],
            author.id,
            db,
            exclude_ebook_id=ebook_id
        )

    # Only create a version record if there are actual changes to versioned fields
    versioned_changes = [
        field for field in update_dict.keys()
        if field in IndieEbookVersion.VERSIONED_FIELDS
    ]

    if versioned_changes:
        # Create version record before applying changes (stores the "before" state)
        await create_version_record(
            ebook=ebook,
            changed_fields=versioned_changes,
            user_id=current_user.id,
            db=db,
            change_reason=change_reason
        )

    # Apply the updates
    for field, value in update_dict.items():
        setattr(ebook, field, value)

    await db.commit()
    await db.refresh(ebook)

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
    """
    Upload the ebook file.
    Validates file type and size, scans for issues.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Validate file
    file_service = get_file_service()

    # Read file size
    file_content = await file.read()
    file_size = len(file_content)
    await file.seek(0)

    is_valid, error_msg, file_format = file_service.validate_file(
        file.filename or "unknown",
        file_size,
        file.content_type or "application/octet-stream"
    )

    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)

    # Compute file hash and check against public domain database
    file_hash = file_service.compute_file_hash(file_content)

    is_public_domain, pd_title, pd_author = await file_service.check_public_domain_hash(
        file_hash, db
    )

    if is_public_domain:
        logger.warning(
            f"Public domain upload rejected for ebook {ebook_id}: "
            f"matches '{pd_title}' by {pd_author or 'Unknown'}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"This file appears to be a copy of the public domain work "
                f"'{pd_title}'{f' by {pd_author}' if pd_author else ''}. "
                "The Indie Author Program is for original works only. "
                "Please upload your own original content."
            )
        )

    # Perform virus/malware scan before accepting the file
    virus_scanner = get_virus_scanner()
    scan_result = await virus_scanner.scan_file(
        file_content=file_content,
        filename=file.filename or "unknown",
        expected_format=file_format.value if file_format else "unknown"
    )

    if not scan_result.is_safe:
        logger.warning(
            f"File upload rejected for ebook {ebook_id}: "
            f"status={scan_result.status.value}, "
            f"message={scan_result.message}, "
            f"threat={scan_result.threat_name}"
        )

        # Provide user-friendly error messages based on scan result
        if scan_result.status == ScanResult.INFECTED:
            detail = (
                "The uploaded file has been flagged as potentially harmful and cannot be accepted. "
                "Please ensure you are uploading a legitimate ebook file."
            )
        elif scan_result.status == ScanResult.SUSPICIOUS:
            detail = (
                f"The uploaded file failed security validation: {scan_result.message}. "
                "Please verify the file is a valid ebook and try again."
            )
        else:  # ERROR
            detail = (
                "Unable to complete security scan of the uploaded file. "
                "Please try again later or contact support if the issue persists."
            )

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)

    # Save file
    from io import BytesIO
    file_obj = BytesIO(file_content)

    file_path, file_hash, saved_size = await file_service.save_file(
        file_obj,
        author.id,
        ebook.id,
        file.filename or "ebook"
    )

    # Update ebook record
    ebook.file_path = file_path
    ebook.file_format = file_format
    ebook.file_size_bytes = saved_size
    ebook.file_hash = file_hash
    ebook.original_filename = file.filename

    # Estimate word count (async in background for large files)
    word_count, page_count = await file_service.estimate_word_count(
        file_path, file_format
    )
    ebook.word_count = word_count
    ebook.page_count_estimate = page_count

    await db.commit()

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
    """
    Submit ebook for review.
    Triggers AI review process.
    """
    from .indie_review import run_ai_review

    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Validate can submit
    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ebook is not in a submittable state"
        )

    if not ebook.file_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload the ebook file before submitting"
        )

    # Update status
    ebook.submission_status = EbookSubmissionStatus.SUBMITTED
    ebook.submitted_at = datetime.now(timezone.utc)

    await db.commit()

    # Trigger AI review in background
    background_tasks.add_task(run_ai_review, ebook.id)

    await db.refresh(ebook)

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
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only published ebooks can be unpublished")

    ebook.submission_status = EbookSubmissionStatus.UNPUBLISHED
    ebook.lending_enabled = False

    author.approved_books = max(0, author.approved_books - 1)

    await db.commit()
    await db.refresh(ebook)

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
    """
    Get version history for an ebook.
    Returns all version records ordered by version number descending (newest first).
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Get all versions for this ebook
    result = await db.execute(
        select(IndieEbookVersion)
        .where(IndieEbookVersion.ebook_id == ebook_id)
        .order_by(IndieEbookVersion.version_number.desc())
    )
    versions = result.scalars().all()

    # Get the current version number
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
    # Verify ownership
    await get_author_ebook(ebook_id, author, db)

    # Get the specific version
    result = await db.execute(
        select(IndieEbookVersion)
        .where(
            IndieEbookVersion.id == version_id,
            IndieEbookVersion.ebook_id == ebook_id
        )
    )
    version = result.scalar_one_or_none()

    if not version:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")

    return IndieEbookVersionResponse.model_validate(version)


@router.post("/ebooks/mine/{ebook_id}/versions/revert", response_model=IndieEbookRevertResponse)
async def revert_ebook_to_version(
    ebook_id: int,
    revert_request: IndieEbookRevertRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Revert an ebook to a previous version.
    This creates a new version record (for audit trail) and applies the old values.
    Only allowed for draft/revision_requested status.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Only allow reverts in certain states
    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot revert ebook in current status"
        )

    # Get the version to revert to
    result = await db.execute(
        select(IndieEbookVersion)
        .where(
            IndieEbookVersion.id == revert_request.version_id,
            IndieEbookVersion.ebook_id == ebook_id
        )
    )
    target_version = result.scalar_one_or_none()

    if not target_version:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")

    # Create a version record for the current state before reverting
    # This ensures we have a complete audit trail
    reason = revert_request.reason or f"Reverted to version {target_version.version_number}"
    all_versioned_fields = list(IndieEbookVersion.VERSIONED_FIELDS)

    await create_version_record(
        ebook=ebook,
        changed_fields=all_versioned_fields,
        user_id=current_user.id,
        db=db,
        change_reason=reason
    )

    # Apply the snapshot values from the target version
    restored_fields = []
    snapshot = target_version.snapshot

    for field in IndieEbookVersion.VERSIONED_FIELDS:
        if field in snapshot:
            old_value = snapshot[field]
            current_value = getattr(ebook, field, None)

            # Handle enum conversion for content_rating
            if field == 'content_rating' and old_value is not None:
                from ...models.indie_author import ContentRating
                try:
                    old_value = ContentRating(old_value)
                except ValueError:
                    pass  # Keep string value if enum conversion fails

            # Only track as restored if the value actually changed
            if hasattr(current_value, 'value'):
                current_value = current_value.value
            if old_value != current_value:
                restored_fields.append(field)

            setattr(ebook, field, old_value)

    await db.commit()
    await db.refresh(ebook)

    # Get the new version number
    new_version = await get_latest_version_number(ebook_id, db)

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

@router.delete("/ebooks/mine/{ebook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_ebook(
    ebook_id: int,
    delete_request: IndieEbookDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Delete an ebook and all associated files.

    This endpoint permanently deletes an ebook record and cleans up all associated files:
    - The ebook file itself (PDF, EPUB, etc.)
    - The cover image if it's a local file
    - Any version history files

    By default, files are permanently deleted. Set soft_delete=true to move files
    to a trash folder instead, allowing for potential recovery.

    Only allowed for ebooks in DRAFT, REJECTED, or UNPUBLISHED status.
    Published (APPROVED) ebooks must first be unpublished before deletion.

    Requires confirmation via the confirm=true parameter.
    """
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Only allow deletion of ebooks in certain statuses
    allowed_statuses = [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REJECTED,
        EbookSubmissionStatus.UNPUBLISHED,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]

    if ebook.submission_status not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete ebook in '{ebook.submission_status.value}' status. "
                   f"Allowed statuses: {', '.join(s.value for s in allowed_statuses)}. "
                   "Published ebooks must be unpublished first."
        )

    # Store ebook info for response before deletion
    ebook_title = ebook.title
    file_path = ebook.file_path
    cover_url = ebook.cover_url

    # Collect version file paths if any versions have associated files
    # (currently versions only track metadata, but this is future-proof)
    version_file_paths = []
    for version in ebook.versions:
        if version.snapshot and 'file_path' in version.snapshot:
            version_file_path = version.snapshot.get('file_path')
            if version_file_path and version_file_path != file_path:
                version_file_paths.append(version_file_path)

    # Clean up files
    file_service = get_file_service()
    cleanup_result = await file_service.cleanup_ebook_files(
        ebook_id=ebook_id,
        author_id=author.id,
        file_path=file_path,
        cover_url=cover_url,
        version_file_paths=version_file_paths if version_file_paths else None,
        soft_delete=delete_request.soft_delete
    )

    # Log the deletion for audit purposes
    logger.info(
        f"Ebook deletion initiated: ebook_id={ebook_id}, title='{ebook_title}'",
        extra={
            "action": "ebook_deleted",
            "ebook_id": ebook_id,
            "ebook_title": ebook_title,
            "author_id": author.id,
            "user_id": current_user.id,
            "soft_delete": delete_request.soft_delete,
            "file_cleanup_success": cleanup_result.success,
            "ebook_file_deleted": cleanup_result.ebook_file_deleted,
            "cover_file_deleted": cleanup_result.cover_file_deleted,
            "version_files_deleted": cleanup_result.version_files_deleted
        }
    )

    # Update author stats
    if ebook.submission_status == EbookSubmissionStatus.REJECTED:
        author.rejected_books = max(0, author.rejected_books - 1)
    author.total_submissions = max(0, author.total_submissions - 1)

    # Delete the ebook record (cascades to versions, reviews, borrows, etc.)
    await db.delete(ebook)
    await db.commit()

    # Prepare the response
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


@router.get("/ebooks", response_model=list[AuthorEbookSummary])
async def get_ebooks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get list of publicly available ebooks (published/approved ebooks)."""
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        ).order_by(IndieEbook.created_at.desc())
    )
    ebooks = result.scalars().all()

    return [AuthorEbookSummary.model_validate(e) for e in ebooks]



@router.get("/ebooks/mine/{ebook_id}/lending", response_model=IndieEbookResponse)
async def get_ebooks_mine__ebook_id__lending(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get lending configuration for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return ebook



@router.get("/ebooks/mine/{ebook_id}/submit", response_model=IndieEbookResponse)
async def get_ebooks_mine__ebook_id__submit(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get submission status and details for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return ebook



@router.get("/ebooks/mine/{ebook_id}/unpublish", response_model=IndieEbookResponse)
async def get_ebooks_mine__ebook_id__unpublish(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get unpublish status and information for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return ebook



@router.get("/ebooks/mine/{ebook_id}/upload", response_model=IndieEbookResponse)
async def get_ebooks_mine__ebook_id__upload(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get upload status and file information for an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    return ebook



@router.get("/ebooks/mine/{ebook_id}/versions/revert", response_model=IndieEbookVersionListResponse)
async def get_ebooks_mine__ebook_id__versions_revert(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get version history for reverting an ebook."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Only allow viewing revert options in certain states
    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot revert ebook in current status"
        )

    # Get all versions for this ebook
    result = await db.execute(
        select(IndieEbookVersion)
        .where(IndieEbookVersion.ebook_id == ebook_id)
        .order_by(IndieEbookVersion.version_number.desc())
    )
    versions = result.scalars().all()

    # Get the current version number
    current_version = await get_latest_version_number(ebook_id, db)

    return IndieEbookVersionListResponse(
        items=[IndieEbookVersionResponse.model_validate(v) for v in versions],
        total=len(versions),
        ebook_id=ebook_id,
        current_version=current_version
    )

