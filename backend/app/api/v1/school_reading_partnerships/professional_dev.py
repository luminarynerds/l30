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
    "/training-modules", response_model=TeacherTrainingModuleResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_training_module(
    request: Request,
    module_data: TeacherTrainingModuleCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a professional development training module. Staff only."""
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == module_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    module = TeacherTrainingModule(
        partner_id=module_data.partner_id,
        title=module_data.title,
        description=module_data.description,
        content_url=module_data.content_url,
        duration_minutes=module_data.duration_minutes,
        category=module_data.category,
        level=module_data.level,
    )

    db.add(module)
    await db.commit()
    await db.refresh(module)

    return module


@router.get("/training-modules/{school_id}", response_model=List[TeacherTrainingModuleResponse])
@limiter.limit("120/minute")
async def list_training_modules(
    request: Request,
    school_id: int,
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List training modules for a school."""
    conditions = [TeacherTrainingModule.partner_id == school_id, TeacherTrainingModule.is_active == True]
    if category:
        conditions.append(TeacherTrainingModule.category == category)

    query = select(TeacherTrainingModule).where(*conditions)
    result = await db.execute(query)
    modules = result.scalars().all()

    return modules


@router.post("/training-modules/{module_id}/start", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def start_training_module(
    request: Request,
    module_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Start a training module. Teacher enrollment."""
    # Verify module exists
    module_result = await db.execute(select(TeacherTrainingModule).where(TeacherTrainingModule.id == module_id))
    if not module_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    # Create or update completion record
    completion_result = await db.execute(
        select(TrainingCompletion).where(
            and_(TrainingCompletion.module_id == module_id, TrainingCompletion.user_id == current_user.id)
        )
    )
    completion = completion_result.scalar_one_or_none()

    if not completion:
        completion = TrainingCompletion(
            module_id=module_id,
            user_id=current_user.id,
            status="in_progress",
            started_at=datetime.now(timezone.utc),
        )
        db.add(completion)
    else:
        completion.status = "in_progress"
        completion.started_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(completion)

    return completion


@router.post("/ambassador-certifications", response_model=ReadingAmbassadorCertificationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_ambassador_certification(
    request: Request,
    cert_data: ReadingAmbassadorCertificationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a reading ambassador certification. Staff only."""
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == cert_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    certification = ReadingAmbassadorCertification(
        user_id=cert_data.user_id,
        partner_id=cert_data.partner_id,
        certification_level=cert_data.certification_level,
        certification_name=cert_data.certification_name,
    )

    db.add(certification)
    await db.commit()
    await db.refresh(certification)

    return certification


@router.get("/consultation-slots/{school_id}", response_model=List[LibrarianConsultationSlotResponse])
@limiter.limit("120/minute")
async def list_consultation_slots(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List available librarian consultation slots for a school."""
    query = (
        select(LibrarianConsultationSlot)
        .where(
            and_(
                LibrarianConsultationSlot.partner_id == school_id,
                LibrarianConsultationSlot.is_completed == False,
            )
        )
        .order_by(LibrarianConsultationSlot.scheduled_date)
    )

    result = await db.execute(query)
    slots = result.scalars().all()

    return slots


@router.post("/consultation-slots", response_model=LibrarianConsultationSlotResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_consultation_slot(
    request: Request,
    slot_data: LibrarianConsultationSlotCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a librarian consultation slot. Staff only."""
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == slot_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    slot = LibrarianConsultationSlot(
        partner_id=slot_data.partner_id,
        librarian_id=slot_data.librarian_id,
        title=slot_data.title,
        description=slot_data.description,
        consultation_type=slot_data.consultation_type,
        scheduled_date=slot_data.scheduled_date,
        start_time=slot_data.start_time,
        end_time=slot_data.end_time,
        duration_minutes=slot_data.duration_minutes,
        max_participants=slot_data.max_participants,
    )

    db.add(slot)
    await db.commit()
    await db.refresh(slot)

    return slot


@router.post("/consultation-slots/{slot_id}/register", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def register_for_consultation(
    request: Request,
    slot_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register for a librarian consultation slot. Teacher enrollment."""
    # Verify slot exists
    slot = await get_or_404(db, LibrarianConsultationSlot, slot_id, "Slot not found")

    if slot.current_participants >= slot.max_participants:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Slot is full")

    # Check if already registered
    attendee_result = await db.execute(
        select(ConsultationAttendee).where(
            and_(ConsultationAttendee.slot_id == slot_id, ConsultationAttendee.user_id == current_user.id)
        )
    )
    if attendee_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already registered for this slot")

    # Create attendee record
    attendee = ConsultationAttendee(
        slot_id=slot_id,
        user_id=current_user.id,
    )

    slot.current_participants += 1
    slot.is_booked = True

    db.add(attendee)
    await db.commit()
    await db.refresh(attendee)

    return {"message": "Successfully registered for consultation", "attendee_id": attendee.id}


