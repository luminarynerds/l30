"""
Indie Admin Curation API

Staff endpoints for managing featured books and staff picks.
"""
import logging
from datetime import datetime, timezone
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, desc

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import IndieEbook, EbookSubmissionStatus, IndieAuthor
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/curation", tags=["indie-admin-curation"])


class CurationItem(BaseModel):
    id: int
    title: str
    author_pen_name: str
    cover_url: Optional[str] = None
    is_featured: bool
    is_staff_pick: bool
    featured_order: int
    staff_pick_order: int
    average_rating: Optional[float] = None
    total_borrows: int
    ai_quality_score: Optional[float] = None


class CurationUpdate(BaseModel):
    is_featured: Optional[bool] = None
    is_staff_pick: Optional[bool] = None
    featured_order: Optional[int] = None
    staff_pick_order: Optional[int] = None


class BulkCurationUpdate(BaseModel):
    ebook_ids: List[int]
    is_featured: Optional[bool] = None
    is_staff_pick: Optional[bool] = None


def _require_staff(user: User):
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Staff access required")


@router.get("", response_model=dict)
async def get_curation_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current curation state: featured books, staff picks, and all approved ebooks."""
    _require_staff(current_user)

    # Featured books
    featured_result = await db.execute(
        select(IndieEbook, IndieAuthor.pen_name)
        .outerjoin(IndieAuthor, IndieAuthor.id == IndieEbook.author_id)
        .where(IndieEbook.is_featured == True, IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
        .order_by(IndieEbook.featured_order)
    )
    featured = [
        CurationItem(
            id=e.id, title=e.title, author_pen_name=pen or "Unknown",
            cover_url=e.cover_url, is_featured=e.is_featured, is_staff_pick=e.is_staff_pick,
            featured_order=e.featured_order, staff_pick_order=e.staff_pick_order,
            average_rating=e.average_rating, total_borrows=e.total_borrows,
            ai_quality_score=e.ai_quality_score,
        )
        for e, pen in featured_result.all()
    ]

    # Staff picks
    picks_result = await db.execute(
        select(IndieEbook, IndieAuthor.pen_name)
        .outerjoin(IndieAuthor, IndieAuthor.id == IndieEbook.author_id)
        .where(IndieEbook.is_staff_pick == True, IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
        .order_by(IndieEbook.staff_pick_order)
    )
    picks = [
        CurationItem(
            id=e.id, title=e.title, author_pen_name=pen or "Unknown",
            cover_url=e.cover_url, is_featured=e.is_featured, is_staff_pick=e.is_staff_pick,
            featured_order=e.featured_order, staff_pick_order=e.staff_pick_order,
            average_rating=e.average_rating, total_borrows=e.total_borrows,
            ai_quality_score=e.ai_quality_score,
        )
        for e, pen in picks_result.all()
    ]

    # All approved (for the picker)
    all_result = await db.execute(
        select(IndieEbook, IndieAuthor.pen_name)
        .outerjoin(IndieAuthor, IndieAuthor.id == IndieEbook.author_id)
        .where(IndieEbook.submission_status == EbookSubmissionStatus.APPROVED, IndieEbook.lending_enabled == True)
        .order_by(desc(IndieEbook.average_rating))
    )
    all_ebooks = [
        CurationItem(
            id=e.id, title=e.title, author_pen_name=pen or "Unknown",
            cover_url=e.cover_url, is_featured=e.is_featured, is_staff_pick=e.is_staff_pick,
            featured_order=e.featured_order, staff_pick_order=e.staff_pick_order,
            average_rating=e.average_rating, total_borrows=e.total_borrows,
            ai_quality_score=e.ai_quality_score,
        )
        for e, pen in all_result.all()
    ]

    return {"featured": featured, "staff_picks": picks, "all_ebooks": all_ebooks}


@router.put("/{ebook_id}")
async def update_curation(
    ebook_id: int,
    body: CurationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Toggle featured/staff-pick status for an ebook."""
    _require_staff(current_user)

    result = await db.execute(select(IndieEbook).where(IndieEbook.id == ebook_id))
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    updates = body.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No updates provided")

    for key, value in updates.items():
        setattr(ebook, key, value)

    ebook.curated_by_id = current_user.id
    ebook.curated_at = datetime.now(timezone.utc)

    await db.commit()
    return {"status": "updated", "ebook_id": ebook_id, **updates}


@router.post("/bulk")
async def bulk_update_curation(
    body: BulkCurationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Bulk update curation flags for multiple ebooks."""
    _require_staff(current_user)

    updates = {}
    if body.is_featured is not None:
        updates["is_featured"] = body.is_featured
    if body.is_staff_pick is not None:
        updates["is_staff_pick"] = body.is_staff_pick

    if not updates:
        raise HTTPException(status_code=400, detail="No updates provided")

    updates["curated_by_id"] = current_user.id
    updates["curated_at"] = datetime.now(timezone.utc)

    await db.execute(
        update(IndieEbook)
        .where(IndieEbook.id.in_(body.ebook_ids))
        .values(**updates)
    )
    await db.commit()
    return {"status": "updated", "count": len(body.ebook_ids)}
