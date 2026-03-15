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


@router.post("/family-challenges", response_model=FamilyReadingChallengeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_family_reading_challenge(
    request: Request,
    challenge_data: FamilyReadingChallengeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a family reading challenge. Staff only."""
    require_staff(current_user)

    # Verify program exists
    program_result = await db.execute(select(ReadingProgram).where(ReadingProgram.id == challenge_data.program_id))
    if not program_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading program not found")

    challenge = FamilyReadingChallenge(
        program_id=challenge_data.program_id,
        name=challenge_data.name,
        description=challenge_data.description,
        challenge_type=challenge_data.challenge_type,
        goal_type=challenge_data.goal_type,
        goal_value=challenge_data.goal_value,
        start_date=challenge_data.start_date,
        end_date=challenge_data.end_date,
        parent_reward_description=challenge_data.parent_reward_description,
        child_reward_description=challenge_data.child_reward_description,
    )

    db.add(challenge)
    await db.commit()
    await db.refresh(challenge)

    return challenge


@router.get("/family-challenges/{challenge_id}", response_model=FamilyReadingChallengeResponse)
@limiter.limit("120/minute")
async def get_family_challenge(
    request: Request,
    challenge_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get family reading challenge details."""
    challenge = await get_or_404(db, FamilyReadingChallenge, challenge_id, "Challenge not found")

    return challenge


@router.post(
    "/family-challenges/{challenge_id}/register",
    response_model=FamilyChallengRegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("60/minute")
async def register_family_in_challenge(
    request: Request,
    challenge_id: int,
    registration_data: FamilyChallengRegistrationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register a family (parent + child) in a reading challenge."""
    # Verify challenge exists
    challenge_result = await db.execute(select(FamilyReadingChallenge).where(FamilyReadingChallenge.id == challenge_id))
    if not challenge_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")

    # Create registration
    registration = FamilyChallenggeRegistration(
        challenge_id=challenge_id,
        parent_user_id=registration_data.parent_user_id,
        child_user_id=registration_data.child_user_id,
        parent_goal=registration_data.parent_goal,
        child_goal=registration_data.child_goal,
    )

    db.add(registration)
    await db.commit()
    await db.refresh(registration)

    return registration


@router.post(
    "/take-home-bundles", response_model=TakeHomeReadingBundleResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_take_home_bundle(
    request: Request,
    bundle_data: TakeHomeReadingBundleCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a take-home reading bundle for family engagement. Staff only."""
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == bundle_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    bundle = TakeHomeReadingBundle(
        partner_id=bundle_data.partner_id,
        name=bundle_data.name,
        description=bundle_data.description,
        bundle_theme=bundle_data.bundle_theme,
        book_count=bundle_data.book_count,
        grade_levels=bundle_data.grade_levels,
        reading_levels=bundle_data.reading_levels,
        copies_available=bundle_data.copies_available,
    )

    db.add(bundle)
    await db.commit()
    await db.refresh(bundle)

    return bundle


@router.post("/take-home-bundles/{bundle_id}/distribute", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def distribute_take_home_bundle(
    request: Request,
    bundle_id: int,
    user_id: int = Query(..., description="User ID to distribute bundle to"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Distribute a take-home bundle to a family. Staff only."""
    require_staff(current_user)

    # Verify bundle exists
    bundle = await get_or_404(db, TakeHomeReadingBundle, bundle_id, "Bundle not found")

    if bundle.copies_distributed >= bundle.copies_available:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No copies available for distribution")

    # Create distribution
    distribution = BundleDistribution(
        bundle_id=bundle_id,
        user_id=user_id,
    )

    bundle.copies_distributed += 1
    bundle.last_distributed_date = datetime.now(timezone.utc).date()

    db.add(distribution)
    await db.commit()
    await db.refresh(distribution)

    return {"message": "Bundle distributed successfully", "distribution_id": distribution.id}


