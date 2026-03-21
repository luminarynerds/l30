"""
Indie Admin Content Moderation API

Content moderation dashboard:
- List submissions by status (pending review, flagged, etc.)
- Approve/reject/request-revision on submissions
- View flagged content
"""

import logging
from ._core.indie_audit import log_indie_action
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from ...core.database import get_db
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionStatus, EbookSubmissionReview,
    ContentRating, ReviewDecision,
)
from .auth import get_current_user
from ._core.indie_auth import check_indie_admin
from .indie.error_codes import error_detail, PAGE_DEFAULT, PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/content", tags=["indie-admin-content"])


class ContentItem(BaseModel):
    id: int
    title: str
    author_pen_name: str
    author_id: int
    status: str
    content_rating: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ContentListResponse(BaseModel):
    items: List[ContentItem]
    total: int
    page: int
    page_size: int


class ContentStatsResponse(BaseModel):
    total_submissions: int
    pending_review: int
    approved: int
    rejected: int
    flagged: int


class ReviewAction(BaseModel):
    decision: str  # approve, reject, needs_revision
    notes: Optional[str] = None
    content_rating_override: Optional[str] = None  # Staff override for content rating



@router.get("/stats", response_model=ContentStatsResponse)
async def get_content_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    total = (await db.execute(select(func.count(IndieEbook.id)))).scalar() or 0
    pending = (await db.execute(
        select(func.count(IndieEbook.id)).where(IndieEbook.submission_status.in_([
            EbookSubmissionStatus.SUBMITTED, EbookSubmissionStatus.AI_REVIEW, EbookSubmissionStatus.STAFF_REVIEW
        ]))
    )).scalar() or 0
    approved = (await db.execute(
        select(func.count(IndieEbook.id)).where(IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
    )).scalar() or 0
    rejected = (await db.execute(
        select(func.count(IndieEbook.id)).where(IndieEbook.submission_status == EbookSubmissionStatus.REJECTED)
    )).scalar() or 0
    flagged = (await db.execute(
        select(func.count(IndieEbook.id)).where(IndieEbook.submission_status == EbookSubmissionStatus.REVISION_REQUESTED)
    )).scalar() or 0

    return ContentStatsResponse(
        total_submissions=total, pending_review=pending,
        approved=approved, rejected=rejected, flagged=flagged,
    )


@router.get("", response_model=ContentListResponse)
async def list_content(
    page: int = Query(PAGE_DEFAULT, ge=1),
    page_size: int = Query(PAGE_SIZE_DEFAULT, ge=1, le=PAGE_SIZE_MAX),
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    query = select(IndieEbook).join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
    count_query = select(func.count(IndieEbook.id))

    if status:
        query = query.where(IndieEbook.submission_status == status)
        count_query = count_query.where(IndieEbook.submission_status == status)
    if search:
        safe_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(IndieEbook.title.ilike(f"%{safe_search}%"))
        count_query = count_query.where(IndieEbook.title.ilike(f"%{safe_search}%"))

    total = (await db.execute(count_query)).scalar() or 0
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size).order_by(IndieEbook.created_at.desc()))
    ebooks = result.scalars().all()

    items = []
    for e in ebooks:
        author = await db.get(IndieAuthor, e.author_id)
        items.append(ContentItem(
            id=e.id, title=e.title,
            author_pen_name=author.pen_name if author else "Unknown",
            author_id=e.author_id,
            status=e.submission_status.value if hasattr(e.submission_status, 'value') else str(e.submission_status),
            content_rating=e.content_rating.value if e.content_rating and hasattr(e.content_rating, 'value') else None,
            submitted_at=getattr(e, 'submitted_at', None),
            created_at=e.created_at,
        ))

    return ContentListResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("/{ebook_id}/review", response_model=dict)
async def review_content(
    ebook_id: int,
    action: ReviewAction,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)
    ebook = await db.get(IndieEbook, ebook_id)
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    status_map = {
        "approve": EbookSubmissionStatus.APPROVED,
        "reject": EbookSubmissionStatus.REJECTED,
        "needs_revision": EbookSubmissionStatus.REVISION_REQUESTED,
    }
    new_status = status_map.get(action.decision)
    if not new_status:
        raise HTTPException(status_code=400, detail=error_detail("INVALID_DECISION"))

    # Apply content rating override if provided
    if action.content_rating_override:
        try:
            ebook.content_rating = ContentRating(action.content_rating_override)
            logger.info(
                "Admin content rating override: ebook=%s, new_rating=%s, reviewer=%s",
                ebook_id, action.content_rating_override, current_user.id,
            )
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid content rating: {action.content_rating_override}")

    ebook.submission_status = new_status
    await db.commit()
    action_map = {"approve": "INDIE_CONTENT_APPROVED", "reject": "INDIE_CONTENT_REJECTED", "needs_revision": "INDIE_CONTENT_REVISION_REQUESTED"}
    details = {"decision": action.decision, "title": ebook.title}
    if action.content_rating_override:
        details["content_rating_override"] = action.content_rating_override
    await log_indie_action(db, current_user.id, action_map.get(action.decision, "INDIE_CONTENT_APPROVED"), "indie_ebook", ebook_id, details)
    return {"status": action.decision, "ebook_id": ebook_id}


class UpdateEbookMetadata(BaseModel):
    genre: Optional[str] = None
    subjects: Optional[List[str]] = None


@router.patch("/{ebook_id}/metadata", response_model=dict)
async def update_ebook_metadata(
    ebook_id: int,
    update: UpdateEbookMetadata,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update genre and/or subject tags on an indie ebook."""
    check_indie_admin(current_user)
    ebook = await db.get(IndieEbook, ebook_id)
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    changes = {}
    if update.genre is not None:
        changes["genre"] = {"old": ebook.genre, "new": update.genre}
        ebook.genre = update.genre
    if update.subjects is not None:
        changes["subjects"] = {"old": ebook.subjects, "new": update.subjects}
        ebook.subjects = update.subjects

    if not changes:
        raise HTTPException(status_code=400, detail=error_detail("NO_FIELDS_TO_UPDATE"))

    await db.commit()
    await log_indie_action(
        db, current_user.id, "INDIE_METADATA_UPDATED",
        "indie_ebook", ebook_id, {"title": ebook.title, "changes": changes},
    )
    logger.info("Admin metadata update: ebook=%s, changes=%s, staff=%s", ebook_id, changes, current_user.id)
    return {"ebook_id": ebook_id, "genre": ebook.genre, "subjects": ebook.subjects}
