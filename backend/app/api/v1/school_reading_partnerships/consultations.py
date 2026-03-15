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


@router.get("/schools", response_model=List[dict])
@limiter.limit("120/minute")
async def list_active_schools(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """List all active school partners. Public endpoint."""
    query = (
        select(OutreachPartner)
        .where(
            and_(
                OutreachPartner.partner_type == "school",
                OutreachPartner.status == PartnerStatus.ACTIVE.value,
            )
        )
        .order_by(OutreachPartner.name)
    )

    result = await db.execute(query)
    schools = result.scalars().all()

    return [
        {
            "id": school.id,
            "name": school.name,
            "address": school.address_line1,
            "city": school.city,
            "state": school.state,
            "partnership_tier": school.partnership_tier,
        }
        for school in schools
    ]


@router.get("/consultation-slots/{school_id}/my-registrations")
@limiter.limit("120/minute")
async def get_user_consultation_registrations(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's consultation registrations for a specific school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Get all slots for this school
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

    # Find which slots current user is registered for
    slot_ids = [slot.id for slot in slots]
    if not slot_ids:
        return {"registrations": []}

    attendees_result = await db.execute(
        select(ConsultationAttendee, LibrarianConsultationSlot)
        .join(LibrarianConsultationSlot)
        .where(
            and_(
                ConsultationAttendee.user_id == current_user.id,
                ConsultationAttendee.slot_id.in_(slot_ids),
            )
        )
        .order_by(LibrarianConsultationSlot.scheduled_date)
    )
    attendee_records = attendees_result.all()

    registrations = []
    for attendee, slot in attendee_records:
        registrations.append(
            {
                "attendee_id": attendee.id,
                "slot_id": slot.id,
                "title": slot.title,
                "librarian_id": slot.librarian_id,
                "description": slot.description,
                "consultation_type": slot.consultation_type,
                "scheduled_date": slot.scheduled_date.isoformat() if slot.scheduled_date else None,
                "start_time": slot.start_time,
                "end_time": slot.end_time,
                "duration_minutes": slot.duration_minutes,
                "current_participants": slot.current_participants,
                "max_participants": slot.max_participants,
                "registered_at": attendee.registered_at.isoformat() if attendee.registered_at else None,
            }
        )

    return {"registrations": registrations}


@router.delete("/consultation-slots/{slot_id}/unregister", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("60/minute")
async def unregister_from_consultation(
    request: Request,
    slot_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unregister (cancel) a consultation registration. User must be the attendee."""
    # Verify slot exists
    slot = await get_or_404(db, LibrarianConsultationSlot, slot_id, "Slot not found")

    # Find attendee record for current user
    attendee_result = await db.execute(
        select(ConsultationAttendee).where(
            and_(
                ConsultationAttendee.slot_id == slot_id,
                ConsultationAttendee.user_id == current_user.id,
            )
        )
    )
    attendee = attendee_result.scalar_one_or_none()

    if not attendee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found for this user"
        )

    # Prevent cancellation if consultation already completed
    if slot.is_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot cancel a completed consultation"
        )

    # Delete attendee record and decrement participant count
    await db.delete(attendee)
    slot.current_participants = max(0, slot.current_participants - 1)

    # Reset is_booked if no more participants
    if slot.current_participants == 0:
        slot.is_booked = False

    await db.commit()

    # No response body for 204 NO_CONTENT
