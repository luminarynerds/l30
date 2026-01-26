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

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request, BackgroundTasks
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ...schemas.indie_author import (
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary
)
from ...services.indie_ebook_service import get_file_service
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-ebooks"])


# ============================================================================
# Helper Functions
# ============================================================================

async def get_author_profile(user: User, db: AsyncSession) -> IndieAuthor:
    """Get author profile for current user, raise 404 if not found."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == user.id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author profile not found")
    return author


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
        raise HTTPException(status_code=404, detail="Ebook not found")
    return ebook


# ============================================================================
# Ebook Management Endpoints
# ============================================================================

@router.post("/ebooks", response_model=IndieEbookResponse)
async def create_ebook(
    ebook_data: IndieEbookCreate,
    author: IndieAuthor = Depends(require_verified_author),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new ebook entry (metadata only).
    File is uploaded separately.
    """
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
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update ebook metadata. Only allowed for draft/revision_requested status."""
    author = await get_author_profile(current_user, db)
    ebook = await get_author_ebook(ebook_id, author, db)

    # Only allow edits in certain states
    if ebook.submission_status not in [
        EbookSubmissionStatus.DRAFT,
        EbookSubmissionStatus.REVISION_REQUESTED
    ]:
        raise HTTPException(
            status_code=400,
            detail="Cannot edit ebook in current status"
        )

    update_dict = update_data.model_dump(exclude_unset=True)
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
        raise HTTPException(status_code=400, detail=error_msg)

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
            status_code=400,
            detail="Ebook is not in a submittable state"
        )

    if not ebook.file_path:
        raise HTTPException(
            status_code=400,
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
        raise HTTPException(status_code=400, detail="Only published ebooks can be unpublished")

    ebook.submission_status = EbookSubmissionStatus.UNPUBLISHED
    ebook.lending_enabled = False

    author.approved_books = max(0, author.approved_books - 1)

    await db.commit()
    await db.refresh(ebook)

    return ebook
