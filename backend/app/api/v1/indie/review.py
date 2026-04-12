"""
Indie Author Staff Review API Endpoints

Provides endpoints for:
- Staff review queue management
- Review decision submission
- Author verification workflow
- AI review background processing
"""
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview,
    AuthorVerificationStatus, EbookSubmissionStatus, ReviewDecision, ReviewType
)
from ....schemas.indie_author import (
    IndieAuthorResponse, IndieAuthorVerificationRequest, IndieEbookResponse,
    StaffReviewRequest, StaffReviewQueueItem, StaffReviewQueueResponse
)
from ....services.indie_ebook_service import get_file_service, get_ai_review_service
from ....services import operations_audit_service as ops_audit
from ....core.email import (
    send_indie_review_notification,
    send_indie_author_verification_notification,
)
from ..auth import get_current_user
from .._core.indie_auth import require_indie_admin
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-review"])



# ============================================================================
# Staff Review Queue Endpoints
# ============================================================================

@router.get("/staff/review-queue", response_model=StaffReviewQueueResponse)
async def get_staff_review_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_indie_admin),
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
        .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
        .where(IndieEbook.submission_status == EbookSubmissionStatus.STAFF_REVIEW)
        .order_by(
            IndieAuthor.trust_level.desc(),
            IndieEbook.submitted_at.asc(),
        )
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
            word_count=e.word_count,
            traffic_light=e.traffic_light,
        )
        for e in ebooks
    ]

    return StaffReviewQueueResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/staff/auto-returned", response_model=StaffReviewQueueResponse)
async def get_auto_returned_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Get ebooks that were auto-returned by the vetting pipeline (red traffic light).
    Spec Section 5.3: Staff can review, override, or confirm auto-returns.
    """
    count_query = select(func.count(IndieEbook.id)).where(
        IndieEbook.submission_status == EbookSubmissionStatus.RETURNED,
        IndieEbook.traffic_light == "red",
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.RETURNED,
            IndieEbook.traffic_light == "red",
        )
        .order_by(IndieEbook.ai_reviewed_at.desc())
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
            word_count=e.word_count,
            traffic_light=e.traffic_light,
        )
        for e in ebooks
    ]

    return StaffReviewQueueResponse(
        items=items, total=total, page=page, per_page=per_page
    )


@router.post("/staff/ebooks/{ebook_id}/override-return")
async def override_auto_return(
    ebook_id: int,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Override an auto-return decision, moving the ebook back to staff review.
    Spec Section 5.3: Staff can override false positives.
    """
    result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()

    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if ebook.submission_status != EbookSubmissionStatus.RETURNED:
        raise HTTPException(status_code=400, detail="Ebook is not in returned status")

    if ebook.traffic_light != "red":
        raise HTTPException(status_code=400, detail="Only auto-returned ebooks can be overridden")

    ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW
    ebook.rejection_reason = None

    review_record = EbookSubmissionReview(
        ebook_id=ebook.id,
        review_type=ReviewType.STAFF_MANUAL,
        reviewer_id=staff_user.id,
        decision=ReviewDecision.ESCALATE,
        notes="Auto-return overridden by staff (moved to manual review)",
    )
    db.add(review_record)
    await db.commit()

    logger.info(
        "Auto-return overridden: ebook=%s, staff=%s",
        ebook_id, staff_user.email,
    )

    return {"status": "ok", "ebook_id": ebook_id, "new_status": "staff_review"}


@router.get("/staff/ebooks/{ebook_id}", response_model=IndieEbookResponse)
async def get_ebook_for_review(
    ebook_id: int,
    staff_user: User = Depends(require_indie_admin),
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
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    return ebook


@router.post("/staff/ebooks/{ebook_id}/review", response_model=IndieEbookResponse)
async def submit_staff_review(
    ebook_id: int,
    review: StaffReviewRequest,
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db)
):
    """Submit staff review decision for an ebook."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author).selectinload(IndieAuthor.user))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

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

        # Trust level increase — only if no declines in last 90 days
        ninety_days_ago = datetime.now(timezone.utc) - timedelta(days=90)
        recent_decline = (
            ebook.author.last_decline_at
            and ebook.author.last_decline_at > ninety_days_ago
        )
        if not recent_decline:
            if ebook.author.approved_books >= 10 and ebook.author.trust_level < 2:
                ebook.author.trust_level = 2
            elif ebook.author.approved_books >= 3 and ebook.author.trust_level < 1:
                ebook.author.trust_level = 1

        # Create catalog item for the approved ebook
        from ....services.indie_catalog_service import create_catalog_item_for_ebook
        try:
            await create_catalog_item_for_ebook(db, ebook, ebook.author)
        except Exception as e:
            logger.error("Failed to create catalog item for ebook %d: %s", ebook.id, e)

        # Update MARCA with new title — spec section 6.1 point 1
        if ebook.author.marca_data:
            marca = dict(ebook.author.marca_data)
            body_of_work = marca.get("titles", [])
            body_of_work.append({
                "title": ebook.title,
                "ebook_id": ebook.id,
                "approved_at": datetime.now(timezone.utc).isoformat(),
            })
            marca["titles"] = body_of_work
            ebook.author.marca_data = marca

        # Auto-generate MARC bib record — spec section 6.1
        try:
            from ....services.marc_service import MARCRecordService
            from ....services.oclc_queue_service import enqueue_for_oclc

            marc_svc = MARCRecordService()
            record = marc_svc.create_marc_record(ebook, ebook.author)
            is_valid, validation_errors = marc_svc.validate_record(record)

            if is_valid:
                ebook.marc_leader = record.leader
                fields_008 = record.get_fields("008")
                ebook.marc_008 = str(fields_008[0].data) if fields_008 else None

                marc_binary = marc_svc.export_marc21(record)
                await enqueue_for_oclc(db, ebook.id, marc_binary)

                logger.info("MARC bib generated and validated for ebook %d", ebook.id)
            else:
                logger.warning(
                    "MARC validation failed for ebook %d: %s",
                    ebook.id, "; ".join(validation_errors),
                )
        except Exception as e:
            logger.error("MARC auto-generation failed for ebook %d: %s", ebook.id, e)

    elif review.decision == ReviewDecision.DECLINE:
        ebook.submission_status = EbookSubmissionStatus.DECLINED
        ebook.rejected_at = datetime.now(timezone.utc)
        ebook.rejection_reason = review.rejection_reason
        ebook.author.rejected_books += 1
        ebook.author.last_decline_at = datetime.now(timezone.utc)
        # Trust level decay
        ebook.author.trust_level = max(0, ebook.author.trust_level - 1)

    elif review.decision == ReviewDecision.RETURN:
        ebook.submission_status = EbookSubmissionStatus.RETURNED
        ebook.rejection_reason = review.rejection_reason
        ebook.revision_count = (ebook.revision_count or 0) + 1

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

    # Audit: log moderation decision
    if review.decision in (ReviewDecision.APPROVE, ReviewDecision.DECLINE):
        await ops_audit.log_ebook_review_decision(
            db, ebook_id=ebook.id, ebook_title=ebook.title or "",
            author_id=ebook.author.id if ebook.author else 0,
            author_name=ebook.author.pen_name or "" if ebook.author else "",
            decision="approve" if review.decision == ReviewDecision.APPROVE else "decline",
            staff=staff_user, notes=review.notes,
        )

    author_user = ebook.author.user if ebook.author else None
    if author_user and author_user.email:
        background_tasks.add_task(
            send_indie_review_notification,
            to_email=author_user.email,
            first_name=author_user.first_name,
            book_title=ebook.title,
            decision=str(ebook.submission_status),
            notes=review.notes,
            rejection_reason=ebook.rejection_reason,
        )

    # Publish to MetisLib on approval (best-effort -- failure doesn't affect L30 approval)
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
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get list of authors pending verification."""
    result = await db.execute(
        select(IndieAuthor)
        .where(IndieAuthor.verification_status == AuthorVerificationStatus.PENDING)
        .order_by(IndieAuthor.agreement_accepted_at.asc())
    )
    authors = result.scalars().all()

    return [IndieAuthorResponse.model_validate(a) for a in authors]


@router.post("/staff/authors/{author_id}/verify", response_model=IndieAuthorResponse)
async def verify_author(
    author_id: int,
    verification: IndieAuthorVerificationRequest,
    background_tasks: BackgroundTasks,
    staff_user: User = Depends(require_indie_admin),
    db: AsyncSession = Depends(get_db)
):
    """Verify or reject an author application."""
    result = await db.execute(
        select(IndieAuthor).options(selectinload(IndieAuthor.user)).where(IndieAuthor.id == author_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))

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
            decision=str(author.verification_status),
            notes=author.verification_notes,
        )

    return author


# ============================================================================
# Background Tasks
# ============================================================================

async def run_ai_review(ebook_id: int):
    """
    Background task to run the vetting pipeline on a submitted ebook.
    Replaces the old single-pass AI review with a multi-track pipeline.
    """
    from ....core.database import AsyncSessionLocal
    from ....services.vetting import VettingPipeline
    from ....core.cache import get_redis

    redis = await get_redis()
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author).selectinload(IndieAuthor.user))
                .where(IndieEbook.id == ebook_id)
            )
            ebook = result.scalar_one_or_none()

            if not ebook:
                logger.error("Vetting pipeline: ebook %s not found", ebook_id)
                return

            # Update status to AUTOMATED_REVIEW
            ebook.submission_status = EbookSubmissionStatus.AUTOMATED_REVIEW
            await db.commit()

            # Run the vetting pipeline
            pipeline = VettingPipeline()
            pipeline_result = await pipeline.run(
                ebook_id=ebook.id,
                file_path=ebook.file_path,
                file_format=str(ebook.file_format) if ebook.file_format else "",
                cover_path=ebook.cover_url,
                cover_art_origin=str(ebook.cover_art_origin) if ebook.cover_art_origin else None,
                cover_proof_path=ebook.cover_proof_path,
                title=ebook.title,
                description=ebook.description or "",
                author_name=ebook.author.pen_name if ebook.author else "",
                db=db,
                redis=redis,
            )

            # Store pipeline results
            storage = pipeline_result.to_storage_dict()
            ebook.automated_review_results = storage
            ebook.traffic_light = pipeline_result.traffic_light
            ebook.ai_reviewed_at = datetime.now(timezone.utc)

            # Store SimHash computed during pipeline run (no re-extraction)
            if pipeline_result.content_text_hash:
                ebook.content_text_hash = pipeline_result.content_text_hash

            # Extract content track results for backward compat with existing fields
            content_data = storage.get("content", {})
            ebook.ai_quality_score = content_data.get("score")
            ebook.ai_review_notes = content_data.get("details", {})
            ebook.ai_flagged_issues = content_data.get("details", {}).get("content_issues", [])

            # Create review record
            content_score = content_data.get("score", 0) or 0
            ai_gen = content_data.get("details", {}).get("ai_generated_likelihood", 0)
            review_record = EbookSubmissionReview(
                ebook_id=ebook.id,
                review_type=ReviewType.AI_AUTO,
                decision=ReviewDecision.ESCALATE,  # Pipeline always routes to staff
                notes=f"Traffic light: {pipeline_result.traffic_light}. "
                      f"Quality: {content_score}, "
                      f"AI-generated: {ai_gen}%",
                ai_analysis=storage,
            )
            db.add(review_record)

            # Route based on traffic light (spec 4.6)
            if pipeline_result.traffic_light == "red":
                # Auto-return with specific feedback per failed track
                from ....services.vetting.models import TrackStatus as _TS
                failed_tracks = [
                    t for t in pipeline_result.tracks if t.status == _TS.FAIL
                ]
                feedback = "; ".join(
                    f"{t.track}: {t.details.get('summary', t.error or 'failed')}"
                    for t in failed_tracks
                )
                ebook.submission_status = EbookSubmissionStatus.RETURNED
                ebook.rejection_reason = f"Automated review: {feedback}"
            else:
                # Green or yellow → staff review
                ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW

            await db.commit()

            # Send notification for auto-returned submissions
            if ebook.submission_status == EbookSubmissionStatus.RETURNED:
                author_user = ebook.author.user if ebook.author else None
                if author_user and author_user.email:
                    try:
                        await send_indie_review_notification(
                            to_email=author_user.email,
                            first_name=author_user.first_name,
                            book_title=ebook.title,
                            decision=str(ebook.submission_status),
                            notes=None,
                            rejection_reason=ebook.rejection_reason,
                        )
                    except Exception as e:
                        logger.warning(
                            "Failed to send review notification",
                            extra={"ebook_id": ebook_id, "error": str(e)},
                        )

            logger.info(
                "Vetting pipeline completed: ebook=%s, traffic_light=%s, status=%s",
                ebook_id, pipeline_result.traffic_light, ebook.submission_status,
            )

        except Exception as e:
            logger.error("Vetting pipeline failed for ebook %s: %s", ebook_id, e)
            try:
                ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW
                ebook.ai_flagged_issues = [f"Vetting pipeline error: {str(e)}"]
                ebook.traffic_light = "yellow"
                await db.commit()
            except Exception as fallback_err:
                logger.warning(
                    "Failed to mark ebook %s for staff review after pipeline error: %s",
                    ebook_id, fallback_err,
                )
