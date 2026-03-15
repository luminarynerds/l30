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


@router.post("/schools/{school_id}/programs", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_school_reading_program(
    request: Request,
    school_id: int,
    program_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a reading program for a school. Staff only."""
    require_staff(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create reading program tied to school
    program = ReadingProgram(
        name=program_data.get("name"),
        description=program_data.get("description"),
        program_type=program_data.get("program_type", "special"),
        start_date=program_data.get("start_date"),
        end_date=program_data.get("end_date"),
        reading_goal_type=program_data.get("reading_goal_type"),
        reading_goal_value=program_data.get("reading_goal_value"),
        is_active=program_data.get("is_active", True),
        is_school_program=True,
        partner_id=school_id,
        curriculum_alignment=program_data.get("curriculum_alignment"),
        grade_levels=program_data.get("grade_levels", []),
        reading_levels=program_data.get("reading_levels", []),
        created_by_id=current_user.id,
    )

    db.add(program)
    await db.commit()
    await db.refresh(program)

    return program


@router.get("/schools/{school_id}/programs", response_model=List[dict])
@limiter.limit("120/minute")
async def list_school_programs(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading programs for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch programs
    conditions = [ReadingProgram.partner_id == school_id]
    if active_only:
        conditions.append(ReadingProgram.is_active == True)

    query = select(ReadingProgram).where(*conditions).order_by(ReadingProgram.created_at.desc())

    result = await db.execute(query)
    programs = result.scalars().all()

    return [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "program_type": p.program_type,
            "curriculum_alignment": p.curriculum_alignment,
            "grade_levels": p.grade_levels,
            "reading_levels": p.reading_levels,
            "start_date": p.start_date,
            "end_date": p.end_date,
            "is_active": p.is_active,
        }
        for p in programs
    ]


