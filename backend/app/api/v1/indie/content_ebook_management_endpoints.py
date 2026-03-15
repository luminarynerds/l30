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


@router.post("/ebooks", response_model=IndieEbookResponse)
async def create_ebook(
    ebook_data: IndieEbookCreate,
    author: IndieAuthor = Depends(require_verified_author),
    db: AsyncSession = Depends(get_db)
):
    """Create a new ebook entry (metadata only). File is uploaded separately."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(author.user_id)
        try:
            return await client._request(
                "POST", "/content/ebooks",
                json_body=ebook_data.model_dump(),
                patron_hash=patron_hash,
            )
        except MetisLibValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            file_content = await file.read()
            import base64
            return await client._request(
                "POST", f"/content/{ebook_id}/upload",
                json_body={
                    "filename": file.filename,
                    "content_type": file.content_type,
                    "file_data": base64.b64encode(file_content).decode("ascii"),
                },
                patron_hash=patron_hash,
                timeout=60.0,
            )
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Ebook not found")
        except MetisLibValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request(
                "POST", f"/content/{ebook_id}/submit",
                patron_hash=patron_hash,
            )
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Ebook not found")
        except MetisLibValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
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


