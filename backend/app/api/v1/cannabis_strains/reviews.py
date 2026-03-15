"""Strain reviews, content reporting, and staff moderation endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.cannabis_strain import ReviewStatus
from ....models.user import User, UserRole
from ....schemas.cannabis_strain import (
    ContentReportCreate, ModerationQueueItem,
    ReviewDeleteRequest, ReviewModerationAction,
    StrainReviewCreate, StrainReviewResponse, StrainReviewUpdate,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import PaginatedReviewsResponse, require_seed_library_enabled, require_staff

router = APIRouter()

# ============================================================================


@router.post("/journal", response_model=JournalEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_journal_entry(
    entry_data: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Create a personal strain journal entry.

    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    

    entry = await CannabisStrainService.create_journal_entry(
        db=db,
        user_id=verified_user.id,
        data=entry_data.model_dump(),
    )
    return JournalEntryResponse.model_validate(entry)


@router.get("/journal", response_model=PaginatedJournalResponse)
async def get_journal_entries(
    strain_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your personal journal entries."""
    

    entries, total = await CannabisStrainService.get_user_journal_entries(
        db=db,
        user_id=verified_user.id,
        strain_id=strain_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page,
    )

    return PaginatedJournalResponse(
        items=[JournalEntryResponse.model_validate(e) for e in entries],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.put("/journal/{entry_id}", response_model=JournalEntryResponse)
async def update_journal_entry(
    entry_id: int,
    entry_data: JournalEntryUpdate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update a journal entry."""
    

    entry = await CannabisStrainService.update_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
        data=entry_data.model_dump(exclude_unset=True),
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found")

    return JournalEntryResponse.model_validate(entry)


@router.delete("/journal/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete a journal entry."""
    

    success = await CannabisStrainService.delete_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found")

    return None



@router.get("/report")
@router.post("/report")
async def report_content(
    report_data: ContentReportCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Report content for moderation."""
    

    await CannabisStrainService.report_content(
        db=db,
        reporter_id=verified_user.id,
        content_type=report_data.content_type,
        content_id=report_data.content_id,
        reason=report_data.reason,
        description=report_data.description,
    )
    return {"message": "Report submitted"}



@router.get("/moderation/queue", response_model=List[ModerationQueueItem])
async def get_moderation_queue(
    content_type: Optional[str] = Query(None, pattern="^(review|thread|reply)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get content moderation queue (staff only)."""
    require_staff(verified_user)

    items, _ = await CannabisStrainService.get_moderation_queue(
        db=db,
        content_type=content_type,
        page=page,
        per_page=per_page,
    )
    return [ModerationQueueItem.model_validate(item) for item in items]


@router.get("/moderation/reviews/{review_id}")
@router.post("/moderation/reviews/{review_id}")
async def moderate_review(
    review_id: int,
    action_data: ReviewModerationAction,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Moderate a review (staff only)."""
    require_staff(verified_user)

    review = await CannabisStrainService.moderate_review(
        db=db,
        review_id=review_id,
        moderator_id=verified_user.id,
        action=action_data.action,
        rejection_reason=action_data.rejection_reason,
        moderation_notes=action_data.moderation_notes,
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    return {"message": f"Review {action_data.action.value}"}


# ============================================================================
