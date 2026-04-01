"""
Indie Author Application Gate

Endpoints for the author application workflow:
- Author submits application with manuscript
- Staff reviews queue, schedules calls, records notes
- Staff makes final decision (approve/defer/reject)
"""
import hashlib
import logging
import os
import secrets
from datetime import datetime, timedelta, timezone

import aiofiles
from fastapi import (
    APIRouter, BackgroundTasks, Depends, File, Form, HTTPException,
    Query, Request, UploadFile, status,
)
from fastapi.responses import FileResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.email import send_email
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor,
    AuthorApplicationStatus,
    AuthorVerificationStatus,
)
from ....schemas.indie_author import (
    AuthorApplicationResponse,
    StaffApplicationQueueItem,
    StaffApplicationQueueResponse,
    StaffScheduleCallRequest,
    StaffApplicationReviewRequest,
    StaffCallNotesRequest,
    CHECKLIST_LABELS,
)
from ....services.watermark_service import get_watermark_service
from ....services.indie_ebook_service import get_file_service
from ..auth import get_current_user
from .._core.indie_auth import require_indie_admin
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/application", tags=["indie-application"])

ALLOWED_MANUSCRIPT_EXTENSIONS = {".pdf", ".epub"}
MAX_MANUSCRIPT_SIZE = 100 * 1024 * 1024  # 100MB


# ============================================================================
# Helper Functions
# ============================================================================


def _get_applications_dir() -> str:
    """Return the applications upload directory path, creating it if needed."""
    file_service = get_file_service()
    applications_dir = os.path.join(str(file_service.upload_dir), "applications")
    os.makedirs(applications_dir, exist_ok=True)
    return applications_dir


def _build_application_response(author: IndieAuthor) -> AuthorApplicationResponse:
    """Build an AuthorApplicationResponse from an IndieAuthor model."""
    return AuthorApplicationResponse(
        id=author.id,
        pen_name=author.pen_name,
        application_status=author.application_status.value if author.application_status else None,
        author_statement=author.author_statement,
        manuscript_title=author.application_manuscript_title,
        manuscript_page_count=author.application_manuscript_page_count,
        manuscript_word_count=author.application_manuscript_word_count,
        review_call_status=author.review_call_status,
        review_call_scheduled_at=author.review_call_scheduled_at,
        review_call_meeting_url=author.review_call_meeting_url,
        readiness_checklist=author.readiness_checklist,
        deferral_notes=author.deferral_notes,
        created_at=getattr(author, "created_at", None),
        updated_at=getattr(author, "updated_at", None),
    )


async def _validate_manuscript(manuscript: UploadFile) -> tuple[bytes, str]:
    """
    Validate an uploaded manuscript file.
    Returns (file_bytes, extension) on success.
    Raises HTTPException on validation failure.
    """
    if not manuscript.filename:
        raise HTTPException(status_code=400, detail=error_detail("MANUSCRIPT_FILENAME_REQUIRED"))

    ext = os.path.splitext(manuscript.filename)[1].lower()
    if ext not in ALLOWED_MANUSCRIPT_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Manuscript must be PDF or EPUB. Got: {ext}",
        )

    file_bytes = await manuscript.read()

    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail=error_detail("MANUSCRIPT_EMPTY"))

    if len(file_bytes) > MAX_MANUSCRIPT_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Manuscript exceeds 100MB limit ({len(file_bytes) / 1024 / 1024:.1f}MB)",
        )

    return file_bytes, ext


async def _watermark_and_save(
    file_bytes: bytes,
    ext: str,
    user_id: int,
) -> tuple[str, str]:
    """
    Watermark a manuscript and save it to disk.
    Returns (saved_path, file_hash).
    """
    timestamp = int(datetime.now(timezone.utc).timestamp())
    watermark_id = f"APP-{user_id}-{timestamp}"
    watermark_service = get_watermark_service()

    fmt = ext.lstrip(".")
    if fmt == "epub":
        watermarked = await watermark_service.watermark_epub(file_bytes, watermark_id)
    else:
        watermarked = await watermark_service.watermark_pdf(file_bytes, watermark_id)

    file_hash = hashlib.sha256(file_bytes).hexdigest()
    random_hex = secrets.token_hex(8)
    filename = f"application_{user_id}_{random_hex}{ext}"
    applications_dir = _get_applications_dir()
    save_path = os.path.join(applications_dir, filename)

    async with aiofiles.open(save_path, "wb") as f:
        await f.write(watermarked)

    return save_path, file_hash


def _safe_delete(path: str) -> None:
    """Delete a file if it exists, logging any errors."""
    try:
        if path and os.path.exists(path):
            os.remove(path)
    except OSError as e:
        logger.warning("Failed to delete file %s: %s", path, e)


# ============================================================================
# Author Endpoints
# ============================================================================

@router.post("/submit", response_model=AuthorApplicationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("3/hour")
async def submit_application(
    request: Request,
    pen_name: str = Form(..., min_length=2, max_length=255),
    author_statement: str = Form(..., min_length=300, max_length=5000),
    manuscript_title: str = Form(..., min_length=1, max_length=500),
    agreement_accepted: bool = Form(...),
    manuscript: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Submit a new indie author application with a manuscript.

    The manuscript is watermarked for forensic traceability and stored
    for staff review. Authors can only submit one application.
    """
    if not agreement_accepted:
        raise HTTPException(status_code=400, detail=error_detail("AGREEMENT_REQUIRED"))

    # Check if already registered
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=error_detail("APPLICATION_EXISTS"))

    # Validate manuscript
    file_bytes, ext = await _validate_manuscript(manuscript)

    # Watermark and save
    save_path, file_hash = await _watermark_and_save(file_bytes, ext, current_user.id)

    # Create author record
    now = datetime.now(timezone.utc)
    author = IndieAuthor(
        user_id=current_user.id,
        pen_name=pen_name,
        author_statement=author_statement,
        application_manuscript_title=manuscript_title,
        application_manuscript_path=save_path,
        application_manuscript_hash=file_hash,
        application_manuscript_format=ext.lstrip("."),
        agreement_accepted=True,
        agreement_accepted_at=now,
        agreement_version="1.0",
        application_status=AuthorApplicationStatus.SUBMITTED,
        verification_status=AuthorVerificationStatus.PENDING,
        review_call_status="not_scheduled",
    )

    db.add(author)
    await db.commit()
    await db.refresh(author)

    logger.info(
        "New application submitted: pen_name=%s user_id=%d author_id=%d",
        pen_name, current_user.id, author.id,
    )

    return _build_application_response(author)


@router.get("/my-status", response_model=AuthorApplicationResponse)
async def get_my_application_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return the current user's application status."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("NO_APPLICATION"))

    return _build_application_response(author)


@router.post("/resubmit", response_model=AuthorApplicationResponse)
@limiter.limit("3/hour")
async def resubmit_application(
    request: Request,
    manuscript_title: str | None = Form(None, min_length=1, max_length=500),
    author_statement: str | None = Form(None, min_length=300, max_length=5000),
    manuscript: UploadFile | None = File(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Resubmit an application after deferral.

    Only allowed when the application status is DEFERRED. The author
    can optionally update their statement, manuscript title, and/or
    upload a new manuscript.
    """
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("NO_APPLICATION"))

    if author.application_status != AuthorApplicationStatus.DEFERRED:
        raise HTTPException(
            status_code=400,
            detail=error_detail("RESUBMIT_NOT_ALLOWED"),
        )

    # Constraint: max 3 resubmissions
    if (author.resubmission_count or 0) >= 3:
        raise HTTPException(
            status_code=400,
            detail="Maximum resubmission attempts reached."
        )

    # Constraint: 7-day cooldown
    if author.resubmission_cooldown_until and datetime.now(timezone.utc) < author.resubmission_cooldown_until:
        remaining = (author.resubmission_cooldown_until - datetime.now(timezone.utc)).days
        raise HTTPException(
            status_code=400,
            detail=f"Please wait {remaining + 1} more days before resubmitting."
        )

    # Require at least one field to change
    has_new_manuscript = manuscript is not None and manuscript.filename
    if manuscript_title is None and author_statement is None and not has_new_manuscript:
        raise HTTPException(
            status_code=400,
            detail=error_detail("RESUBMIT_NO_CHANGES"),
        )

    # Update optional fields
    if manuscript_title is not None:
        author.application_manuscript_title = manuscript_title
    if author_statement is not None:
        author.author_statement = author_statement

    # Handle new manuscript upload
    if manuscript is not None and manuscript.filename:
        file_bytes, ext = await _validate_manuscript(manuscript)

        # Delete old manuscript
        _safe_delete(author.application_manuscript_path)

        # Watermark and save new one
        save_path, file_hash = await _watermark_and_save(file_bytes, ext, current_user.id)
        author.application_manuscript_path = save_path
        author.application_manuscript_hash = file_hash
        author.application_manuscript_format = ext.lstrip(".")

    # Reset review state
    author.application_status = AuthorApplicationStatus.RESUBMITTED
    author.readiness_checklist = None
    author.deferral_notes = None
    author.review_call_status = "not_scheduled"
    author.review_call_notes = None

    # Track resubmission count and cooldown
    author.resubmission_count = (author.resubmission_count or 0) + 1
    author.resubmission_cooldown_until = datetime.now(timezone.utc) + timedelta(days=7)

    await db.commit()
    await db.refresh(author)

    logger.info("Application resubmitted: author_id=%d user_id=%d", author.id, current_user.id)

    return _build_application_response(author)


# ============================================================================
# Staff Endpoints
# ============================================================================

@router.get("/queue", response_model=StaffApplicationQueueResponse)
async def get_application_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status_filter: str | None = Query(None),
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the staff application review queue.

    Returns paginated applications in reviewable states, optionally
    filtered by status. Includes patron real name and days waiting.
    """
    reviewable_statuses = [
        AuthorApplicationStatus.SUBMITTED,
        AuthorApplicationStatus.RESUBMITTED,
        AuthorApplicationStatus.CALL_SCHEDULED,
        AuthorApplicationStatus.CALL_COMPLETED,
    ]

    base_query = (
        select(IndieAuthor)
        .options(selectinload(IndieAuthor.user))
        .where(IndieAuthor.application_status.in_(reviewable_statuses))
    )

    if status_filter:
        try:
            filter_status = AuthorApplicationStatus(status_filter)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status filter: {status_filter}")
        base_query = base_query.where(IndieAuthor.application_status == filter_status)

    # Count total
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = base_query.order_by(IndieAuthor.agreement_accepted_at.asc()).offset(offset).limit(per_page)
    result = await db.execute(query)
    authors = result.scalars().all()

    now = datetime.now(timezone.utc)
    items = []
    for author in authors:
        user = author.user
        patron_name = f"{user.first_name} {user.last_name}" if user else "Unknown"
        days_waiting = 0
        if author.agreement_accepted_at:
            delta = now - author.agreement_accepted_at
            days_waiting = delta.days

        items.append(StaffApplicationQueueItem(
            author_id=author.id,
            pen_name=author.pen_name,
            patron_name=patron_name,
            author_statement=author.author_statement or "",
            manuscript_title=author.application_manuscript_title,
            manuscript_page_count=author.application_manuscript_page_count,
            manuscript_word_count=author.application_manuscript_word_count,
            manuscript_format=author.application_manuscript_format,
            application_status=author.application_status.value if author.application_status else "submitted",
            review_call_status=author.review_call_status,
            review_call_scheduled_at=author.review_call_scheduled_at,
            review_call_notes=author.review_call_notes,
            readiness_checklist=author.readiness_checklist,
            submitted_at=author.agreement_accepted_at,
            days_waiting=days_waiting,
        ))

    return StaffApplicationQueueResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/{author_id}/manuscript")
async def download_manuscript(
    author_id: int,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """Download the watermarked manuscript for staff review."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("APPLICATION_NOT_FOUND"))

    if not author.application_manuscript_path:
        raise HTTPException(status_code=404, detail=error_detail("NO_MANUSCRIPT"))

    if not os.path.exists(author.application_manuscript_path):
        raise HTTPException(status_code=404, detail=error_detail("MANUSCRIPT_FILE_MISSING"))

    fmt = (author.application_manuscript_format or "").lower()
    if fmt == "epub":
        media_type = "application/epub+zip"
    else:
        media_type = "application/pdf"

    filename = f"{author.pen_name} - {author.application_manuscript_title or 'manuscript'}.{fmt}"

    return FileResponse(
        path=author.application_manuscript_path,
        media_type=media_type,
        filename=filename,
    )


@router.post("/{author_id}/schedule-call", response_model=AuthorApplicationResponse)
async def schedule_call(
    author_id: int,
    body: StaffScheduleCallRequest,
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Schedule a review call with an applicant.

    Only allowed for SUBMITTED or RESUBMITTED applications.
    Sends an email notification to the author with call details.
    """
    result = await db.execute(
        select(IndieAuthor)
        .options(selectinload(IndieAuthor.user))
        .where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("APPLICATION_NOT_FOUND"))

    if author.application_status not in [
        AuthorApplicationStatus.SUBMITTED,
        AuthorApplicationStatus.RESUBMITTED,
    ]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot schedule call for application in '{author.application_status.value}' status. "
                   "Must be submitted or resubmitted.",
        )

    author.application_status = AuthorApplicationStatus.CALL_SCHEDULED
    author.review_call_status = "scheduled"
    author.review_call_scheduled_at = body.scheduled_at
    author.review_call_meeting_url = body.meeting_url

    await db.commit()
    await db.refresh(author)

    # Email author about scheduled call
    if author.user and author.user.email:
        scheduled_str = body.scheduled_at.strftime("%B %d, %Y at %I:%M %p %Z")
        background_tasks.add_task(
            send_email,
            author.user.email,
            "Your Indie Author Review Call Has Been Scheduled",
            f"""
            <h2>Review Call Scheduled</h2>
            <p>Hi {author.pen_name},</p>
            <p>Your indie author application review call has been scheduled.</p>
            <p><strong>When:</strong> {scheduled_str}</p>
            <p><strong>Meeting Link:</strong> <a href="{body.meeting_url}">{body.meeting_url}</a></p>
            <p>During this call, a librarian will discuss your manuscript and writing goals.
            Please be prepared to talk about your work and your plans for library lending.</p>
            <p>If you need to reschedule, please contact us as soon as possible.</p>
            """,
        )

    logger.info(
        "Call scheduled for author_id=%d by staff_id=%d at %s",
        author_id, staff_user.id, body.scheduled_at,
    )

    return _build_application_response(author)


@router.post("/{author_id}/call-notes", response_model=AuthorApplicationResponse)
async def record_call_notes(
    author_id: int,
    body: StaffCallNotesRequest,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """Record notes after a review call and mark it completed."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("APPLICATION_NOT_FOUND"))

    if author.application_status != AuthorApplicationStatus.CALL_SCHEDULED:
        raise HTTPException(
            status_code=400,
            detail=error_detail("CALL_NOTES_NOT_ALLOWED"),
        )

    author.review_call_status = "completed"
    author.review_call_notes = body.notes
    author.review_call_completed_at = datetime.now(timezone.utc)
    author.application_status = AuthorApplicationStatus.CALL_COMPLETED

    await db.commit()
    await db.refresh(author)

    logger.info("Call notes recorded for author_id=%d by staff_id=%d", author_id, staff_user.id)

    return _build_application_response(author)


@router.post("/{author_id}/no-show", response_model=AuthorApplicationResponse)
async def mark_no_show(
    author_id: int,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Mark the applicant as a no-show for their review call.

    Resets the application to SUBMITTED so they can be rescheduled.
    """
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("APPLICATION_NOT_FOUND"))

    if author.application_status != AuthorApplicationStatus.CALL_SCHEDULED:
        raise HTTPException(
            status_code=400,
            detail=error_detail("NO_SHOW_NOT_ALLOWED"),
        )

    author.review_call_status = "no_show"
    author.application_status = AuthorApplicationStatus.SUBMITTED
    author.review_call_scheduled_at = None
    author.review_call_meeting_url = None

    await db.commit()
    await db.refresh(author)

    logger.info("No-show marked for author_id=%d by staff_id=%d", author_id, staff_user.id)

    return _build_application_response(author)


@router.post("/{author_id}/decide", response_model=AuthorApplicationResponse)
async def decide_application(
    author_id: int,
    body: StaffApplicationReviewRequest,
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Submit a final decision on an author application.

    Three possible outcomes:
    - **approved**: Author is verified, watermarked manuscript deleted, welcome email sent.
    - **deferred**: Author notified of checklist failures with suggestions, can resubmit.
    - **rejected**: Manuscript deleted, generic rejection email sent. Hard rejections only.
    """
    result = await db.execute(
        select(IndieAuthor)
        .options(selectinload(IndieAuthor.user))
        .where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("APPLICATION_NOT_FOUND"))

    if author.application_status not in [
        AuthorApplicationStatus.CALL_COMPLETED,
        AuthorApplicationStatus.SUBMITTED,
        AuthorApplicationStatus.RESUBMITTED,
    ]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot decide application in '{author.application_status.value}' status",
        )

    # Enforce checklist rules server-side
    if body.decision == "approved" and not all(body.checklist.values()):
        raise HTTPException(status_code=400, detail=error_detail("CHECKLIST_APPROVE_FAIL"))
    if body.decision == "deferred" and all(body.checklist.values()):
        raise HTTPException(status_code=400, detail=error_detail("CHECKLIST_DEFER_FAIL"))

    now = datetime.now(timezone.utc)
    author.readiness_checklist = body.checklist
    author.application_decided_at = now
    author.application_decided_by_id = staff_user.id

    author_email = author.user.email if author.user else None
    pen_name = author.pen_name

    if body.decision == "approved":
        author.application_status = AuthorApplicationStatus.APPROVED
        author.verification_status = AuthorVerificationStatus.VERIFIED
        author.verified_at = now
        author.verified_by_id = staff_user.id

        # Generate MARCA (MARC Author Record) — spec section 2.2
        from ....services.marca_service import generate_marca
        try:
            # Collect author's genres from their existing books (if any)
            from sqlalchemy import select as sa_select
            from ....models.indie_author import IndieEbook
            genre_result = await db.execute(
                sa_select(IndieEbook.genre)
                .where(
                    IndieEbook.author_id == author.id,
                    IndieEbook.genre.isnot(None),
                )
                .distinct()
            )
            genres = [r[0] for r in genre_result.all() if r[0]]

            oaid = f"oaid:ll-{author.id:06d}"

            author.marca_data = generate_marca(
                pen_name=author.pen_name,
                oaid=oaid,
                genres=genres,
                website_url=author.website_url,
                goodreads_url=author.goodreads_url,
                amazon_author_url=author.amazon_author_url,
            )
            author.marca_generated_at = now
            logger.info("MARCA generated for author %d", author.id)
        except Exception as e:
            logger.error("Failed to generate MARCA for author %d: %s", author.id, e)

        # Delete the watermarked review manuscript (no longer needed)
        _safe_delete(author.application_manuscript_path)
        author.application_manuscript_path = None

        if author_email:
            background_tasks.add_task(
                send_email,
                author_email,
                "Welcome to the Indie Author Program!",
                f"""
                <h2>Congratulations, {pen_name}!</h2>
                <p>Your application to the Indie Author Program has been approved.</p>
                <p>You can now submit your ebooks for library lending through your author dashboard.</p>
                <p>Here's what to do next:</p>
                <ul>
                    <li>Log in and visit your Author Dashboard</li>
                    <li>Upload your ebook (EPUB or PDF format)</li>
                    <li>Set your lending preferences</li>
                </ul>
                <p>Welcome aboard! We're excited to have your work in our collection.</p>
                """,
            )

        logger.info(
            "Application APPROVED: author_id=%d by staff_id=%d", author_id, staff_user.id,
        )

    elif body.decision == "deferred":
        author.application_status = AuthorApplicationStatus.DEFERRED
        author.deferral_notes = body.notes

        # Build checklist failure message
        failed_items = [
            CHECKLIST_LABELS.get(key, key)
            for key, passed in body.checklist.items()
            if not passed and key in CHECKLIST_LABELS
        ]

        if author_email:
            failed_html = "".join(f"<li>{item}</li>" for item in failed_items)
            background_tasks.add_task(
                send_email,
                author_email,
                "Your Indie Author Application Needs Some Work",
                f"""
                <h2>Application Update</h2>
                <p>Hi {pen_name},</p>
                <p>Thank you for your application. After reviewing your manuscript,
                we'd like to suggest some improvements before we can approve it:</p>
                <ul>{failed_html}</ul>
                {f'<p><strong>Notes from the reviewer:</strong> {body.notes}</p>' if body.notes else ''}
                <p>You're welcome to resubmit your application once you've addressed these items.</p>
                <p>Our library also offers <strong>writing workshops and author programs</strong>
                that may help. Check our events calendar for upcoming sessions!</p>
                """,
            )

        logger.info(
            "Application DEFERRED: author_id=%d by staff_id=%d, failed=%s",
            author_id, staff_user.id, failed_items,
        )

    elif body.decision == "rejected":
        author.application_status = AuthorApplicationStatus.REJECTED
        author.rejection_type = body.rejection_type

        # Delete manuscript
        _safe_delete(author.application_manuscript_path)
        author.application_manuscript_path = None

        if author_email:
            background_tasks.add_task(
                send_email,
                author_email,
                "Indie Author Application Update",
                f"""
                <h2>Application Update</h2>
                <p>Hi {pen_name},</p>
                <p>Thank you for your interest in our Indie Author Program.</p>
                <p>After careful review, we are unable to approve your application at this time.</p>
                <p>If you have questions, please contact the library for more information.</p>
                """,
            )

        logger.info(
            "Application REJECTED: author_id=%d by staff_id=%d type=%s",
            author_id, staff_user.id, body.rejection_type,
        )

    await db.commit()
    await db.refresh(author)

    return _build_application_response(author)
