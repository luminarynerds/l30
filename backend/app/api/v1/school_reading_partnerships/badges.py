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
    "/schools/{school_id}/badges", response_model=SchoolBadgeResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_school_badge(
    request: Request,
    school_id: int,
    badge_data: SchoolBadgeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a school-specific badge. Staff only."""
    require_staff(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create badge
    badge = SchoolBadge(
        partner_id=school_id,
        badge_name=badge_data.badge_name,
        badge_description=badge_data.badge_description,
        badge_icon_url=badge_data.badge_icon_url,
        threshold_type=badge_data.threshold_type,
        threshold_value=badge_data.threshold_value,
        is_active=badge_data.is_active,
    )

    db.add(badge)
    await db.commit()
    await db.refresh(badge)

    return badge


@router.get("/schools/{school_id}/badges", response_model=List[SchoolBadgeResponse])
@limiter.limit("120/minute")
async def list_school_badges(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all badges for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch badges
    conditions = [SchoolBadge.partner_id == school_id]
    if active_only:
        conditions.append(SchoolBadge.is_active == True)

    query = select(SchoolBadge).where(*conditions).order_by(SchoolBadge.created_at.desc())

    result = await db.execute(query)
    badges = result.scalars().all()

    return badges


