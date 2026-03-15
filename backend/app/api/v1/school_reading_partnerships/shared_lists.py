"""School reading partnerships module."""
import json
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.outreach import OutreachPartner, BulkCheckout, PartnershipTier, PartnerStatus
from ....models.reading import (
    ReadingLogEntry, ReadingProgram, ReadingRegistration,
    SchoolBadge, SchoolBadgeEarned, SharedReadingList, SharedReadingListItem,
    FamilyReadingChallenge, FamilyChallenggeRegistration,
    TakeHomeReadingBundle, BundleDistribution,
    TeacherTrainingModule, TrainingCompletion,
    ReadingAmbassadorCertification,
    LibrarianConsultationSlot, ConsultationAttendee,
)
from ....models.user import User, UserRole
from ....schemas.reading import (
    SchoolBadgeCreate, SchoolBadgeResponse,
    SharedReadingListCreate, SharedReadingListItemCreate,
    SharedReadingListItemResponse, SharedReadingListResponse,
    FamilyReadingChallengeCreate, FamilyReadingChallengeResponse,
    FamilyChallengRegistrationCreate, FamilyChallengRegistrationResponse,
    TakeHomeReadingBundleCreate, TakeHomeReadingBundleResponse,
    TeacherTrainingModuleCreate, TeacherTrainingModuleResponse,
    TrainingCompletionResponse,
    ReadingAmbassadorCertificationCreate, ReadingAmbassadorCertificationResponse,
    LibrarianConsultationSlotCreate, LibrarianConsultationSlotResponse,
)
from ..auth import get_current_user

logger = logging.getLogger(__name__)

from .common import require_staff, require_teacher_or_staff

router = APIRouter()

# ============================================================================


@router.post(
    "/schools/{school_id}/reading-lists", response_model=SharedReadingListResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_shared_reading_list(
    request: Request,
    school_id: int,
    list_data: SharedReadingListCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a shared reading list for a school. Staff only."""
    require_staff(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create reading list
    reading_list = SharedReadingList(
        name=list_data.name,
        description=list_data.description,
        partner_id=school_id,
        program_id=list_data.program_id,
        curriculum_alignment=list_data.curriculum_alignment,
        grade_levels=list_data.grade_levels,
        reading_levels=list_data.reading_levels,
        topics=list_data.topics,
        is_active=list_data.is_active,
        created_by_id=current_user.id,
    )

    db.add(reading_list)
    await db.commit()
    await db.refresh(reading_list)

    return reading_list


@router.get("/schools/{school_id}/reading-lists", response_model=List[SharedReadingListResponse])
@limiter.limit("120/minute")
async def list_school_reading_lists(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading lists for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch reading lists
    conditions = [SharedReadingList.partner_id == school_id]
    if active_only:
        conditions.append(SharedReadingList.is_active == True)

    query = (
        select(SharedReadingList)
        .where(*conditions)
        .options(selectinload(SharedReadingList.items))
        .order_by(SharedReadingList.created_at.desc())
    )

    result = await db.execute(query)
    reading_lists = result.scalars().unique().all()

    return reading_lists


@router.get("/reading-lists/{list_id}", response_model=SharedReadingListResponse)
@limiter.limit("120/minute")
async def get_reading_list(
    request: Request,
    list_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific reading list with all items."""
    query = select(SharedReadingList).where(SharedReadingList.id == list_id).options(selectinload(SharedReadingList.items))

    result = await db.execute(query)
    reading_list = result.scalar_one_or_none()

    if not reading_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading list not found")

    return reading_list


@router.post("/reading-lists/{list_id}/items", response_model=SharedReadingListItemResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def add_item_to_reading_list(
    request: Request,
    list_id: int,
    item_data: SharedReadingListItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a book item to a reading list. Staff or teacher."""
    require_teacher_or_staff(current_user)

    # Verify reading list exists
    await get_or_404(db, SharedReadingList, list_id, "Reading list not found")

    # Create list item
    list_item = SharedReadingListItem(
        reading_list_id=list_id,
        isbn=item_data.isbn,
        title=item_data.title,
        author=item_data.author,
        reading_level=item_data.reading_level,
        description=item_data.description,
        book_cover_url=item_data.book_cover_url,
        tags=item_data.tags,
        librarian_notes=item_data.librarian_notes,
        teacher_notes=item_data.teacher_notes,
        suggested_by_id=current_user.id,
    )

    db.add(list_item)
    await db.commit()
    await db.refresh(list_item)

    return list_item


@router.delete("/reading-lists/{list_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("60/minute")
async def remove_item_from_reading_list(
    request: Request,
    list_id: int,
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove an item from a reading list. Staff only."""
    require_staff(current_user)

    # Verify list item exists
    item_result = await db.execute(
        select(SharedReadingListItem).where(
            and_(SharedReadingListItem.id == item_id, SharedReadingListItem.reading_list_id == list_id)
        )
    )
    list_item = item_result.scalar_one_or_none()
    if not list_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List item not found")

    await db.delete(list_item)
    await db.commit()


