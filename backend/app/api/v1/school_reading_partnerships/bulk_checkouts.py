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


@router.post("/schools/{school_id}/bulk-checkout-request", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_bulk_checkout_request_for_reading_program(
    request: Request,
    school_id: int,
    checkout_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a bulk checkout request tied to a reading program.
    Teachers can request collections of books for their class aligned with a reading program.
    """
    require_teacher_or_staff(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # If reading program specified, verify it exists
    program_id = checkout_data.get("program_id")
    if program_id:
        program_result = await db.execute(
            select(ReadingProgram).where(ReadingProgram.id == program_id)
        )
        if not program_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading program not found")

    # Create bulk checkout request
    bulk_checkout = BulkCheckout(
        partner_id=school_id,
        checkout_name=checkout_data.get("checkout_name", "Reading Program Collection"),
        requestor_name=current_user.full_name or current_user.email,
        requestor_email=current_user.email,
        classroom_name=checkout_data.get("classroom_name"),
        grade_level=checkout_data.get("grade_level"),
        checkout_date=checkout_data.get("checkout_date"),
        due_date=checkout_data.get("due_date"),
        topic_requests=checkout_data.get("topic_requests", []),
        reading_level_min=checkout_data.get("reading_level_min"),
        reading_level_max=checkout_data.get("reading_level_max"),
        format_preferences=checkout_data.get("format_preferences", []),
        delivery_method=checkout_data.get("delivery_method", "pickup"),
        notes=f"Reading Program ID: {program_id}. {checkout_data.get('notes', '')}",
    )

    db.add(bulk_checkout)
    await db.commit()
    await db.refresh(bulk_checkout)

    return {
        "id": bulk_checkout.id,
        "checkout_name": bulk_checkout.checkout_name,
        "classroom_name": bulk_checkout.classroom_name,
        "checkout_date": bulk_checkout.checkout_date,
        "due_date": bulk_checkout.due_date,
        "status": bulk_checkout.status,
        "program_reference": program_id,
    }


@router.get("/schools/{school_id}/bulk-checkouts", response_model=List[dict])
@limiter.limit("120/minute")
async def list_school_bulk_checkouts(
    request: Request,
    school_id: int,
    status_filter: str = Query("all", description="Filter by status: all, active, returned"),
    db: AsyncSession = Depends(get_db),
):
    """List all bulk checkout requests for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch bulk checkouts
    conditions = [BulkCheckout.partner_id == school_id]
    if status_filter != "all":
        conditions.append(BulkCheckout.status == status_filter)

    query = select(BulkCheckout).where(*conditions).order_by(BulkCheckout.checkout_date.desc())

    result = await db.execute(query)
    checkouts = result.scalars().all()

    return [
        {
            "id": c.id,
            "checkout_name": c.checkout_name,
            "classroom_name": c.classroom_name,
            "checkout_date": c.checkout_date,
            "due_date": c.due_date,
            "returned_date": c.returned_date,
            "status": c.status,
            "total_items": c.total_items,
            "items_returned": c.items_returned,
            "requestor_name": c.requestor_name,
        }
        for c in checkouts
    ]


@router.get("/bulk-checkout/{checkout_id}/program-recommendations", response_model=dict)
@limiter.limit("120/minute")
async def get_program_book_recommendations(
    request: Request,
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Get recommended books for a bulk checkout based on the linked reading program.
    Integrates reading program info with shared reading lists.
    """
    # Get the bulk checkout
    checkout = await get_or_404(db, BulkCheckout, checkout_id, "Bulk checkout not found")

    # Extract program ID from notes (if present)
    # In real implementation, you might want a foreign key relationship
    program_id = None
    if checkout.notes and "Reading Program ID:" in checkout.notes:
        try:
            program_id = int(checkout.notes.split("Reading Program ID: ")[1].split(".")[0])
        except (IndexError, ValueError) as e:
            logger.warning("Failed to extract program ID from checkout notes: %s", e)
            pass

    # Get shared reading lists that might be relevant
    conditions = [SharedReadingList.partner_id == checkout.partner_id]
    if program_id:
        conditions.append(SharedReadingList.program_id == program_id)

    lists_result = await db.execute(
        select(SharedReadingList)
        .where(*conditions)
        .options(selectinload(SharedReadingList.items))
        .limit(5)
    )
    lists = lists_result.scalars().unique().all()

    # Aggregate book recommendations
    all_books = []
    for reading_list in lists:
        for item in reading_list.items:
            all_books.append(
                {
                    "title": item.title,
                    "author": item.author,
                    "reading_level": item.reading_level,
                    "description": item.description,
                    "book_cover_url": item.book_cover_url,
                    "source_list": reading_list.name,
                }
            )

    return {
        "checkout_id": checkout_id,
        "classroom_name": checkout.classroom_name,
        "grade_level": checkout.grade_level,
        "reading_lists_found": len(lists),
        "recommended_books": all_books[:25],  # Limit to 25 recommendations
        "total_recommendations": len(all_books),
    }


