"""
Indie Author Staff Review API Endpoints

Provides endpoints for:
- Staff review queue management
- Review decision submission
- Author verification workflow
- AI review background processing
"""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....models.user import User, UserRole
from ....models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview,
    AuthorVerificationStatus, EbookSubmissionStatus, ReviewDecision, ReviewType
)
from ....schemas.indie_author import (
    IndieAuthorResponse, IndieAuthorVerificationRequest, IndieEbookResponse,
    StaffReviewRequest, StaffReviewQueueItem, StaffReviewQueueResponse
)
from ....services.indie_ebook_service import get_file_service, get_ai_review_service
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....core.email import (
    send_indie_review_notification,
    send_indie_author_verification_notification,
)
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-review"])


# ============================================================================
# Helper Functions
# ============================================================================

async def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


# ============================================================================
# Staff Review Queue Endpoints
# ============================================================================

@router.get("/staff/review-queue", response_model=StaffReviewQueueResponse)
async def get_staff_review_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get queue of ebooks awaiting staff review."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_pending_reviews(page=page, per_page=per_page)
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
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
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Submit staff review decision for an ebook."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.review_submission(
                ebook_id,
                decision=review.decision.value if hasattr(review.decision, 'value') else str(review.decision),
                notes=review.notes or "",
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
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author).selectinload(IndieAuthor.user))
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

        try:
            await db.commit()
            await db.refresh(ebook)
        except Exception:
            await db.rollback()
            logger.exception("Failed to save staff review for ebook %s", ebook_id)
            raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

        logger.info(
            "Staff review: ebook=%s, decision=%s, reviewer=%s", ebook_id, review.decision, staff_user.id
        )

        author_user = ebook.author.user if ebook.author else None
        if author_user and author_user.email:
            background_tasks.add_task(
                send_indie_review_notification,
                to_email=author_user.email,
                first_name=author_user.first_name,
                book_title=ebook.title,
                decision=ebook.submission_status.value,
                notes=review.notes,
                rejection_reason=ebook.rejection_reason,
            )

        # Publish to MetisLib on approval (best-effort — failure doesn't affect L30 approval)
        if review.decision == ReviewDecision.APPROVE:
            try:
                from ....services.metislib_publish_service import publish_to_metislib
                await publish_to_metislib(ebook_id, db)
            except Exception:
                logger.exception("MetisLib publish failed for ebook %d (approval still valid)", ebook_id)

        return ebook


# ============================================================================
# Author Verification Endpoints
# ============================================================================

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
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Verify or reject an author application."""
    result = await db.execute(
        select(IndieAuthor).options(selectinload(IndieAuthor.user)).where(IndieAuthor.id == author_id)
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
        "Author verification: author=%s, decision=%s, verifier=%s",
        author_id, verification.decision, staff_user.id
    )

    author_user = author.user if author else None
    if author_user and author_user.email:
        background_tasks.add_task(
            send_indie_author_verification_notification,
            to_email=author_user.email,
            first_name=author_user.first_name,
            decision=author.verification_status.value,
            notes=author.verification_notes,
        )

    return author


# ============================================================================
# Background Tasks
# ============================================================================

async def run_ai_review(ebook_id: int):
    """
    Background task to run AI review on submitted ebook.
    """
    from ....core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author).selectinload(IndieAuthor.user))
                .where(IndieEbook.id == ebook_id)
            )
            ebook = result.scalar_one_or_none()

            if not ebook:
                logger.error("AI review: ebook %s not found", ebook_id)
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

            if ebook.submission_status in [
                EbookSubmissionStatus.APPROVED,
                EbookSubmissionStatus.REJECTED,
            ]:
                author_user = ebook.author.user if ebook.author else None
                if author_user and author_user.email:
                    try:
                        await send_indie_review_notification(
                            to_email=author_user.email,
                            first_name=author_user.first_name,
                            book_title=ebook.title,
                            decision=ebook.submission_status.value,
                            notes=None,
                            rejection_reason=ebook.rejection_reason,
                        )
                    except Exception as e:
                        logger.warning(
                            "Failed to send indie review notification",
                            extra={"ebook_id": ebook_id, "error": str(e)},
                        )

            logger.info(
                "AI review completed: ebook=%s, score=%s, recommendation=%s, status=%s",
                ebook_id, review_result.quality_score, review_result.recommendation, ebook.submission_status
            )

        except Exception as e:
            logger.error("AI review failed for ebook %s: %s", ebook_id, e)
            # Mark as needing staff review on error
            try:
                ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW
                ebook.ai_flagged_issues = [f"AI review error: {str(e)}"]
                await db.commit()
            except Exception as fallback_err:
                logger.warning("Failed to mark ebook %s for staff review after AI error: %s", ebook_id, fallback_err)
