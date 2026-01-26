"""
Indie Author Portal API Endpoints

Provides endpoints for:
- Author registration and profile management
- Ebook submission and management
- Staff review workflow
- Patron browsing and borrowing
"""
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status, Request, BackgroundTasks
from fastapi.responses import Response
from sqlalchemy import select, func, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.user import User, UserRole
from ...models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview, IndieEbookBorrow,
    IndieEbookWaitlist,
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, ReviewDecision, ReviewType, BorrowStatus
)
from ...schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse, IndieAuthorPublicResponse,
    IndieAuthorVerificationRequest,
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse, IndieEbookPublicResponse,
    IndieEbookListResponse, IndieEbookLendingConfig,
    StaffReviewRequest, EbookReviewResponse, StaffReviewQueueItem, StaffReviewQueueResponse,
    BorrowRequest, BorrowResponse, ActiveBorrowResponse, ReturnRequest, WaitlistResponse,
    FileUploadResponse, FileValidationError,
    AuthorDashboardStats, AuthorEbookSummary,
    MARCEnhancementRequest, MARCDataResponse, MARCExportRequest, MARCExportResponse
)
from ...services.indie_ebook_service import (
    get_file_service, get_ai_review_service, get_lending_service
)
from ...services.marc_service import marc_service
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-authors"])


# ============================================================================
# Helper Functions
# ============================================================================

async def get_author_profile(
    user: User,
    db: AsyncSession
) -> IndieAuthor:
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


async def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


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
    # Check if already registered
    existing = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already registered as an author")

    # Create author profile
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

    logger.info(f"New indie author registered: {author.pen_name} (user_id={current_user.id})")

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

    return author


@router.get("/authors/me/dashboard", response_model=AuthorDashboardStats)
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get dashboard statistics for the author."""
    author = await get_author_profile(current_user, db)

    # Get book stats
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


@router.get("/authors/{author_id}", response_model=IndieAuthorPublicResponse)
async def get_author_public_profile(
    author_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get public profile of an author."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    return author


# ============================================================================
# Ebook Management Endpoints (Author)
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


@router.patch("/ebooks/mine/{ebook_id}", response_model=IndieEbookResponse)
async def update_my_ebook(
    ebook_id: int,
    update_data: IndieEbookUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update ebook metadata. Only allowed for draft/revision_requested status."""
    author = await get_author_profile(current_user, db)

    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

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

    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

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
    author = await get_author_profile(current_user, db)

    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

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

    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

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

    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(status_code=400, detail="Only published ebooks can be unpublished")

    ebook.submission_status = EbookSubmissionStatus.UNPUBLISHED
    ebook.lending_enabled = False

    author.approved_books = max(0, author.approved_books - 1)

    await db.commit()
    await db.refresh(ebook)

    return ebook


# ============================================================================
# Staff Review Endpoints
# ============================================================================

@router.get("/staff/review-queue", response_model=StaffReviewQueueResponse)
async def get_staff_review_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get queue of ebooks awaiting staff review."""
    # Count total
    count_query = select(func.count(IndieEbook.id)).where(
        IndieEbook.submission_status == EbookSubmissionStatus.STAFF_REVIEW
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get items with author info
    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.submission_status == EbookSubmissionStatus.STAFF_REVIEW)
        .order_by(IndieEbook.submitted_at.asc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )

    result = await db.execute(query)
    ebooks = result.scalars().all()

    items = [
        StaffReviewQueueItem(
            ebook_id=e.id,
            title=e.title,
            author_pen_name=e.author.pen_name,
            author_trust_level=e.author.trust_level,
            submitted_at=e.submitted_at,
            ai_quality_score=e.ai_quality_score,
            ai_flagged_issues=e.ai_flagged_issues or [],
            content_rating=e.content_rating,
            file_format=e.file_format,
            word_count=e.word_count
        )
        for e in ebooks
    ]

    return StaffReviewQueueResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/staff/ebooks/{ebook_id}", response_model=IndieEbookResponse)
async def get_ebook_for_review(
    ebook_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get full ebook details for staff review."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    return ebook


@router.post("/staff/ebooks/{ebook_id}/review", response_model=IndieEbookResponse)
async def submit_staff_review(
    ebook_id: int,
    review: StaffReviewRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Submit staff review decision for an ebook."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Create review record
    review_record = EbookSubmissionReview(
        ebook_id=ebook.id,
        review_type=ReviewType.STAFF_MANUAL,
        reviewer_id=staff_user.id,
        decision=review.decision,
        notes=review.notes
    )
    db.add(review_record)

    # Update ebook based on decision
    ebook.staff_reviewer_id = staff_user.id
    ebook.staff_review_notes = review.notes
    ebook.staff_reviewed_at = datetime.now(timezone.utc)

    if review.decision == ReviewDecision.APPROVE:
        ebook.submission_status = EbookSubmissionStatus.APPROVED
        ebook.approved_at = datetime.now(timezone.utc)
        ebook.author.approved_books += 1

        # Increase trust level for consistent approvals
        if ebook.author.approved_books >= 10:
            ebook.author.trust_level = 2
        elif ebook.author.approved_books >= 3:
            ebook.author.trust_level = 1

    elif review.decision == ReviewDecision.REJECT:
        ebook.submission_status = EbookSubmissionStatus.REJECTED
        ebook.rejected_at = datetime.now(timezone.utc)
        ebook.rejection_reason = review.rejection_reason
        ebook.author.rejected_books += 1

    elif review.decision == ReviewDecision.NEEDS_REVISION:
        ebook.submission_status = EbookSubmissionStatus.REVISION_REQUESTED
        ebook.rejection_reason = review.rejection_reason

    await db.commit()
    await db.refresh(ebook)

    logger.info(
        f"Staff review: ebook={ebook_id}, decision={review.decision}, reviewer={staff_user.id}"
    )

    return ebook


@router.get("/staff/authors/pending", response_model=list[IndieAuthorResponse])
async def get_pending_author_verifications(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get list of authors pending verification."""
    result = await db.execute(
        select(IndieAuthor)
        .where(IndieAuthor.verification_status == AuthorVerificationStatus.PENDING)
        .order_by(IndieAuthor.created_at.asc())
    )
    authors = result.scalars().all()

    return [IndieAuthorResponse.model_validate(a) for a in authors]


@router.post("/staff/authors/{author_id}/verify", response_model=IndieAuthorResponse)
async def verify_author(
    author_id: int,
    verification: IndieAuthorVerificationRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Verify or reject an author application."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    author.verification_status = verification.decision
    author.verification_notes = verification.notes
    author.verified_by_id = staff_user.id
    author.verified_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(author)

    logger.info(
        f"Author verification: author={author_id}, decision={verification.decision}, "
        f"verifier={staff_user.id}"
    )

    return author


# ============================================================================
# Public Catalog Endpoints
# ============================================================================

@router.get("/catalog", response_model=IndieEbookListResponse)
async def browse_indie_catalog(
    q: Optional[str] = Query(None, max_length=200),
    genre: Optional[str] = Query(None, max_length=100),
    content_rating: Optional[ContentRating] = None,
    author_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Browse the indie ebook catalog."""
    # Base query - only approved, lending-enabled books
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter)
    )
    count_query = select(func.count(IndieEbook.id)).where(base_filter)

    # Apply filters
    if q:
        search_filter = or_(
            IndieEbook.title.ilike(f"%{q}%"),
            IndieEbook.description.ilike(f"%{q}%")
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if genre:
        query = query.where(IndieEbook.genre == genre)
        count_query = count_query.where(IndieEbook.genre == genre)

    if content_rating:
        query = query.where(IndieEbook.content_rating == content_rating)
        count_query = count_query.where(IndieEbook.content_rating == content_rating)

    if author_id:
        query = query.where(IndieEbook.author_id == author_id)
        count_query = count_query.where(IndieEbook.author_id == author_id)

    # Get total
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Pagination
    query = (
        query
        .order_by(IndieEbook.total_borrows.desc(), IndieEbook.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )

    result = await db.execute(query)
    ebooks = result.scalars().all()

    items = [
        IndieEbookPublicResponse(
            id=e.id,
            title=e.title,
            description=e.description,
            cover_url=e.cover_url,
            genre=e.genre,
            subjects=e.subjects or [],
            language=e.language,
            word_count=e.word_count,
            content_rating=e.content_rating,
            content_warnings=e.content_warnings or [],
            author_id=e.author_id,
            author_pen_name=e.author.pen_name,
            available_copies=e.available_copies,
            total_copies=e.total_copies,
            borrow_duration_days=e.borrow_duration_days,
            average_rating=e.average_rating,
            rating_count=e.rating_count,
            total_borrows=e.total_borrows
        )
        for e in ebooks
    ]

    return IndieEbookListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


@router.get("/catalog/{ebook_id}", response_model=IndieEbookPublicResponse)
async def get_catalog_ebook(
    ebook_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get details of a specific ebook in the catalog."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    return IndieEbookPublicResponse(
        id=ebook.id,
        title=ebook.title,
        description=ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        subjects=ebook.subjects or [],
        language=ebook.language,
        word_count=ebook.word_count,
        content_rating=ebook.content_rating,
        content_warnings=ebook.content_warnings or [],
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name,
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows
    )


# ============================================================================
# Lending Endpoints
# ============================================================================

@router.post("/borrow", response_model=BorrowResponse)
async def borrow_ebook(
    borrow_request: BorrowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Borrow an ebook from the indie catalog."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == borrow_request.ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    lending_service = get_lending_service()

    try:
        borrow = await lending_service.borrow_ebook(ebook, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return BorrowResponse(
        id=borrow.id,
        ebook_id=ebook.id,
        ebook_title=ebook.title,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        access_token=borrow.access_token,
        download_url=f"/api/v1/indie/download/{borrow.access_token}",
        status=borrow.status
    )


@router.get("/borrows/active", response_model=list[ActiveBorrowResponse])
async def get_active_borrows(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's active ebook borrows."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.user_id == current_user.id,
            IndieEbookBorrow.status == BorrowStatus.ACTIVE
        )
        .order_by(IndieEbookBorrow.due_at.asc())
    )
    borrows = result.scalars().all()

    return [
        ActiveBorrowResponse(
            id=b.id,
            ebook_id=b.ebook.id,
            ebook_title=b.ebook.title,
            ebook_cover_url=b.ebook.cover_url,
            author_pen_name=b.ebook.author.pen_name,
            borrowed_at=b.borrowed_at,
            due_at=b.due_at,
            status=b.status,
            download_count=b.download_count,
            max_downloads=b.max_downloads
        )
        for b in borrows
    ]


@router.post("/borrows/{borrow_id}/return", response_model=ActiveBorrowResponse)
async def return_ebook(
    borrow_id: int,
    return_data: ReturnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Return a borrowed ebook."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.id == borrow_id,
            IndieEbookBorrow.user_id == current_user.id
        )
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail="Borrow not found")

    lending_service = get_lending_service()

    try:
        borrow = await lending_service.return_ebook(borrow, return_data.rating, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return ActiveBorrowResponse(
        id=borrow.id,
        ebook_id=borrow.ebook.id,
        ebook_title=borrow.ebook.title,
        ebook_cover_url=borrow.ebook.cover_url,
        author_pen_name=borrow.ebook.author.pen_name,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        status=borrow.status,
        download_count=borrow.download_count,
        max_downloads=borrow.max_downloads
    )


@router.post("/waitlist/{ebook_id}", response_model=WaitlistResponse)
async def join_waitlist(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Join waitlist for an ebook that's fully borrowed."""
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Check if already on waitlist
    existing = await db.execute(
        select(IndieEbookWaitlist).where(
            IndieEbookWaitlist.ebook_id == ebook_id,
            IndieEbookWaitlist.user_id == current_user.id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already on waitlist")

    lending_service = get_lending_service()
    entry = await lending_service.join_waitlist(ebook_id, current_user.id, db)

    # Estimate wait time based on average borrow duration
    estimated_days = entry.position * ebook.borrow_duration_days // ebook.total_copies

    return WaitlistResponse(
        ebook_id=ebook_id,
        ebook_title=ebook.title,
        position=entry.position,
        estimated_wait_days=estimated_days,
        created_at=entry.created_at
    )


@router.get("/download/{access_token}")
async def download_ebook(
    access_token: str,
    db: AsyncSession = Depends(get_db)
):
    """Download borrowed ebook file."""
    from fastapi.responses import FileResponse

    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook))
        .where(IndieEbookBorrow.access_token == access_token)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail="Invalid access token")

    if not borrow.is_active():
        raise HTTPException(status_code=403, detail="Borrow has expired or been returned")

    if borrow.download_count >= borrow.max_downloads:
        raise HTTPException(status_code=403, detail="Download limit reached")

    ebook = borrow.ebook
    if not ebook.file_path:
        raise HTTPException(status_code=404, detail="File not found")

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)

    if not file_path:
        raise HTTPException(status_code=404, detail="File not found on server")

    # Increment download count
    borrow.download_count += 1
    await db.commit()

    # Determine content type
    content_types = {
        EbookFormat.PDF: "application/pdf",
        EbookFormat.EPUB: "application/epub+zip",
        EbookFormat.MOBI: "application/x-mobipocket-ebook",
        EbookFormat.AZW3: "application/vnd.amazon.ebook",
    }
    content_type = content_types.get(ebook.file_format, "application/octet-stream")

    # Safe filename
    safe_filename = f"{ebook.title.replace('/', '_')}.{ebook.file_format.value}"

    return FileResponse(
        path=str(file_path),
        filename=safe_filename,
        media_type=content_type
    )


# ============================================================================
# Background Tasks
# ============================================================================

async def run_ai_review(ebook_id: int):
    """
    Background task to run AI review on submitted ebook.
    """
    from ...core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(IndieEbook.id == ebook_id)
            )
            ebook = result.scalar_one_or_none()

            if not ebook:
                logger.error(f"AI review: ebook {ebook_id} not found")
                return

            # Update status
            ebook.submission_status = EbookSubmissionStatus.AI_REVIEW
            await db.commit()

            # Extract text sample
            file_service = get_file_service()
            text_sample = await file_service.extract_text_sample(
                ebook.file_path,
                ebook.file_format
            )

            # Run AI review
            ai_service = get_ai_review_service()
            review_result = await ai_service.review_ebook(
                text_sample=text_sample,
                title=ebook.title,
                description=ebook.description,
                claimed_author=ebook.author.pen_name,
                db=db
            )

            # Store results
            ebook.ai_quality_score = review_result.quality_score
            ebook.ai_review_notes = review_result.detailed_analysis
            ebook.ai_reviewed_at = datetime.now(timezone.utc)
            ebook.ai_flagged_issues = review_result.content_issues

            # Create review record
            review_record = EbookSubmissionReview(
                ebook_id=ebook.id,
                review_type=ReviewType.AI_AUTO,
                decision=review_result.recommendation,
                notes=f"Quality: {review_result.quality_score}, "
                      f"AI-generated likelihood: {review_result.ai_generated_likelihood}%",
                ai_analysis=review_result.model_dump()
            )
            db.add(review_record)

            # Determine next step based on AI recommendation and author trust
            if review_result.recommendation == ReviewDecision.REJECT:
                # Auto-reject for clear violations (public domain, etc.)
                if review_result.public_domain_match or review_result.plagiarism_score > 80:
                    ebook.submission_status = EbookSubmissionStatus.REJECTED
                    ebook.rejected_at = datetime.now(timezone.utc)
                    ebook.rejection_reason = review_result.detailed_analysis.get(
                        "rejection_reason",
                        "Content did not pass automated review"
                    )
                else:
                    # Send to staff for manual review
                    ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW

            elif review_result.recommendation == ReviewDecision.APPROVE:
                # Auto-approve if high quality and trusted author
                if ebook.author.trust_level >= 2 and review_result.quality_score >= 80:
                    ebook.submission_status = EbookSubmissionStatus.APPROVED
                    ebook.approved_at = datetime.now(timezone.utc)
                    ebook.author.approved_books += 1
                else:
                    # Send to staff for final approval
                    ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW

            else:
                # Needs revision or escalate - send to staff
                ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW

            await db.commit()

            logger.info(
                f"AI review completed: ebook={ebook_id}, score={review_result.quality_score}, "
                f"recommendation={review_result.recommendation}, status={ebook.submission_status}"
            )

        except Exception as e:
            logger.error(f"AI review failed for ebook {ebook_id}: {e}")
            # Mark as needing staff review on error
            try:
                ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW
                ebook.ai_flagged_issues = [f"AI review error: {str(e)}"]
                await db.commit()
            except Exception:
                pass


# ============================================================================
# MARC Cataloging Endpoints
# ============================================================================

@router.get("/staff/ebooks/{ebook_id}/marc", response_model=MARCDataResponse)
async def get_ebook_marc_data(
    ebook_id: int,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get MARC cataloging data for an ebook.
    Staff can view and prepare MARC data for export.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author), selectinload(IndieEbook.cataloged_by))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    return MARCDataResponse(
        ebook_id=ebook.id,
        title=ebook.title,
        author_pen_name=ebook.author.pen_name,
        control_number=f"LSC-INDIE-{ebook.id:08d}",
        leader=marc_service.generate_leader(ebook),
        field_008=marc_service.generate_008(ebook),
        lcsh_subjects=ebook.lcsh_subjects or [],
        lc_call_number=ebook.lc_call_number,
        dewey_number=ebook.dewey_number,
        marc_notes=ebook.marc_notes or [],
        cataloged_by=ebook.cataloged_by.name if ebook.cataloged_by else None,
        cataloged_at=ebook.cataloged_at,
        marc_exported=ebook.marc_exported,
        marc_exported_at=ebook.marc_exported_at,
    )


@router.patch("/staff/ebooks/{ebook_id}/marc", response_model=MARCDataResponse)
async def update_ebook_marc_data(
    ebook_id: int,
    marc_data: MARCEnhancementRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Update MARC cataloging data for an ebook.
    Staff can add LCSH subjects, call numbers, and notes before export.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Only allow cataloging of approved ebooks
    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(
            status_code=400,
            detail="Only approved ebooks can be cataloged"
        )

    # Update fields
    if marc_data.lcsh_subjects is not None:
        ebook.lcsh_subjects = marc_data.lcsh_subjects
    if marc_data.lc_call_number is not None:
        ebook.lc_call_number = marc_data.lc_call_number
    if marc_data.dewey_number is not None:
        ebook.dewey_number = marc_data.dewey_number
    if marc_data.marc_notes is not None:
        ebook.marc_notes = [n.model_dump() for n in marc_data.marc_notes]

    ebook.cataloged_by_id = staff.id
    ebook.cataloged_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(ebook)

    logger.info(f"MARC data updated for ebook {ebook_id} by staff {staff.id}")

    return MARCDataResponse(
        ebook_id=ebook.id,
        title=ebook.title,
        author_pen_name=ebook.author.pen_name,
        control_number=f"LSC-INDIE-{ebook.id:08d}",
        leader=marc_service.generate_leader(ebook),
        field_008=marc_service.generate_008(ebook),
        lcsh_subjects=ebook.lcsh_subjects or [],
        lc_call_number=ebook.lc_call_number,
        dewey_number=ebook.dewey_number,
        marc_notes=ebook.marc_notes or [],
        cataloged_by=staff.name,
        cataloged_at=ebook.cataloged_at,
        marc_exported=ebook.marc_exported,
        marc_exported_at=ebook.marc_exported_at,
    )


@router.get("/staff/ebooks/{ebook_id}/marc/export")
async def export_single_marc_record(
    ebook_id: int,
    format: str = Query("marc21", pattern=r"^(marc21|marcxml|dublin_core)$"),
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Export a single ebook's MARC record.

    Formats:
    - marc21: Binary MARC21 format (.mrc)
    - marcxml: MARC XML format (.xml)
    - dublin_core: Dublin Core XML format (.xml)
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(
            status_code=400,
            detail="Only approved ebooks can be exported"
        )

    if format == "dublin_core":
        content = marc_service.export_dublin_core(ebook, ebook.author)
        content_type = "application/xml"
        filename = f"lsc-indie-{ebook.id}-dc.xml"
    else:
        record = marc_service.create_marc_record(ebook, ebook.author)
        if format == "marcxml":
            content = marc_service.export_marcxml(record)
            content_type = "application/xml"
            filename = f"lsc-indie-{ebook.id}.xml"
        else:  # marc21
            content = marc_service.export_marc21(record)
            content_type = "application/marc"
            filename = f"lsc-indie-{ebook.id}.mrc"

    # Mark as exported
    ebook.marc_exported = True
    ebook.marc_exported_at = datetime.now(timezone.utc)
    await db.commit()

    logger.info(f"MARC export: ebook={ebook_id}, format={format}, by staff={staff.id}")

    if isinstance(content, str):
        content = content.encode("utf-8")

    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.post("/staff/marc/export-batch")
async def export_batch_marc_records(
    export_request: MARCExportRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Export multiple ebook MARC records in a single file.

    Useful for bulk import into ILS systems.
    """
    # Fetch all requested ebooks
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id.in_(export_request.ebook_ids),
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebooks = result.scalars().all()

    if not ebooks:
        raise HTTPException(
            status_code=404,
            detail="No approved ebooks found for the given IDs"
        )

    format = export_request.format
    now = datetime.now(timezone.utc)

    if format == "dublin_core":
        # Dublin Core doesn't really support batch in a single file
        # Return as a collection
        contents = []
        for ebook in ebooks:
            contents.append(marc_service.export_dublin_core(ebook, ebook.author))
        content = "\n\n".join(contents)
        content_type = "application/xml"
        filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}-dc.xml"
    else:
        records = [marc_service.create_marc_record(ebook, ebook.author) for ebook in ebooks]
        if format == "marcxml":
            content = marc_service.export_marcxml_batch(records)
            content_type = "application/xml"
            filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}.xml"
        else:  # marc21
            content = marc_service.export_marc21_batch(records)
            content_type = "application/marc"
            filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}.mrc"

    # Mark all as exported
    for ebook in ebooks:
        ebook.marc_exported = True
        ebook.marc_exported_at = now
    await db.commit()

    logger.info(f"Batch MARC export: count={len(ebooks)}, format={format}, by staff={staff.id}")

    if isinstance(content, str):
        content = content.encode("utf-8")

    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/staff/marc/pending-cataloging")
async def get_pending_cataloging(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get approved ebooks that haven't been cataloged or exported yet.

    Helps staff find ebooks that need MARC enhancement before ILS import.
    """
    # Base query for approved ebooks not yet exported
    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.marc_exported == False
        )
        .order_by(IndieEbook.approved_at.desc())
    )

    # Count total
    count_query = select(func.count()).select_from(
        query.subquery()
    )
    total = (await db.execute(count_query)).scalar() or 0

    # Get page
    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    ebooks = result.scalars().all()

    items = []
    for ebook in ebooks:
        items.append({
            "ebook_id": ebook.id,
            "title": ebook.title,
            "author_pen_name": ebook.author.pen_name,
            "genre": ebook.genre,
            "approved_at": ebook.approved_at.isoformat() if ebook.approved_at else None,
            "has_lcsh": bool(ebook.lcsh_subjects),
            "has_call_number": bool(ebook.lc_call_number or ebook.dewey_number),
            "cataloged_at": ebook.cataloged_at.isoformat() if ebook.cataloged_at else None,
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page
    }
