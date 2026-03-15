import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.makerspace import (
    ResourceType, ResourceStatus, ReservationStatus, JobStatus,
    CertificationStatus, PaymentStatus, WaitlistStatus, WorkshopStatus,
    RegistrationStatus, MakerspaceWaitlist, MakerspaceWorkshop, WorkshopRegistration,
    MakerspaceResource, MakerspaceCertificationType, MakerspaceCertification, ConsumableItem,
    MakerspaceJob,
)
from ....models.user import User, UserRole
from ....schemas.common import PaginationInfo
from ....schemas.makerspace import (
    MakerspaceResourceResponse, MakerspaceResourceSummary,
    CertificationTypeResponse, CertificationResponse, CertificationWithDetails,
    QuizSubmission, QuizResult,
    ReservationCreate, ReservationResponse, ReservationWithDetails,
    AvailabilityResponse, TimeSlot,
    JobCreate, JobResponse, JobWithDetails,
    CostEstimate, CostCalculationRequest, ConsumableUsageCreate,
    PaginatedMakerspaceResourceSummaryResponse,
    PaginatedReservationWithDetailsResponse,
    PaginatedJobWithDetailsResponse,
    QueueJobItem, QueueStatusResponse,
    ResourceOperatingHours, DynamicAvailabilityResponse, DynamicTimeSlot,
    WaitlistCreate, WaitlistResponse, WaitlistWithDetails, WaitlistPositionResponse,
    WorkshopSummary, WorkshopResponse, WorkshopWithDetails,
    WorkshopRegistrationCreate, WorkshopRegistrationResponse, MyWorkshopRegistration,
    PaginatedWorkshopSummaryResponse,
    WorkshopStatus as WorkshopStatusSchema, WorkshopLevel,
)
from ....services.makerspace_service import (
    MakerspaceResourceService, CertificationService,
    ReservationService, JobQueueService, MakerspacePaymentService,
)
from ..auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/workshops", response_model=PaginatedWorkshopSummaryResponse)
@limiter.limit("60/minute")
async def list_workshops(
    request: Request,
    skill_level: WorkshopLevel | None = Query(None),
    is_certification_training: bool | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """List upcoming published workshops."""
    from sqlalchemy import select, func

    query = select(MakerspaceWorkshop).where(
        MakerspaceWorkshop.status == WorkshopStatus.published
    )

    if skill_level:
        query = query.where(MakerspaceWorkshop.skill_level == skill_level)

    if is_certification_training is not None:
        query = query.where(MakerspaceWorkshop.is_certification_training == is_certification_training)

    # Default to showing future workshops
    if start_date:
        query = query.where(MakerspaceWorkshop.start_time >= datetime.combine(
            start_date, datetime.min.time()
        ).replace(tzinfo=timezone.utc))
    else:
        query = query.where(MakerspaceWorkshop.start_time >= datetime.now(timezone.utc))

    if end_date:
        query = query.where(MakerspaceWorkshop.start_time <= datetime.combine(
            end_date, datetime.max.time()
        ).replace(tzinfo=timezone.utc))

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    # Add pagination and ordering
    query = query.order_by(MakerspaceWorkshop.start_time.asc())
    query = query.offset((page - 1) * per_page).limit(per_page)

    result = await db.execute(query)
    workshops = result.scalars().all()

    items = []
    for w in workshops:
        spots_remaining = max(0, w.max_participants - w.current_participants)
        items.append(WorkshopSummary(
            id=w.id,
            title=w.title,
            short_description=w.short_description,
            start_time=w.start_time,
            end_time=w.end_time,
            location=w.location,
            is_virtual=w.is_virtual,
            skill_level=w.skill_level,
            fee=w.fee,
            max_participants=w.max_participants,
            current_participants=w.current_participants,
            spots_remaining=spots_remaining,
            is_full=spots_remaining == 0,
            has_waitlist=w.allow_waitlist and w.waitlist_count > 0,
            waitlist_count=w.waitlist_count,
            is_certification_training=w.is_certification_training,
            certification_type_id=w.certification_type_id,
            instructor_name=w.instructor_name,
            image_url=w.image_url,
            tags=w.tags,
            status=w.status
        ))

    return PaginatedWorkshopSummaryResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/workshops/{workshop_id}", response_model=WorkshopWithDetails)
@limiter.limit("120/minute")
async def get_workshop(
    request: Request,
    workshop_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details of a specific workshop."""
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    result = await db.execute(
        select(MakerspaceWorkshop)
        .options(
            selectinload(MakerspaceWorkshop.certification_type),
            selectinload(MakerspaceWorkshop.instructor),
            selectinload(MakerspaceWorkshop.room)
        )
        .where(MakerspaceWorkshop.id == workshop_id)
    )
    workshop = result.scalar_one_or_none()

    if not workshop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workshop not found")

    if workshop.status == WorkshopStatus.draft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workshop not found")

    spots_remaining = max(0, workshop.max_participants - workshop.current_participants)
    is_full = spots_remaining == 0

    # Check if registration is open
    now = datetime.now(timezone.utc)
    is_registration_open = (
        (workshop.registration_opens_at is None or workshop.registration_opens_at <= now) and
        (workshop.registration_closes_at is None or workshop.registration_closes_at > now) and
        workshop.start_time > now
    )

    response = WorkshopWithDetails(
        **WorkshopResponse.model_validate(workshop).model_dump(),
        certification_type_name=workshop.certification_type.name if workshop.certification_type else None,
        instructor_user_name=workshop.instructor.full_name if workshop.instructor else None,
        room_name=workshop.room.name if workshop.room else None,
        spots_remaining=spots_remaining,
        is_full=is_full,
        is_registration_open=is_registration_open
    )

    return response


@router.get("/workshops/{workshop_id}/register", response_model=WorkshopRegistrationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
@router.post("/workshops/{workshop_id}/register", response_model=WorkshopRegistrationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def register_for_workshop(
    request: Request,
    workshop_id: int,
    registration_data: WorkshopRegistrationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Register for a workshop."""
    from sqlalchemy import select, func

    # Get workshop
    workshop = await get_or_404(db, MakerspaceWorkshop, workshop_id, "Workshop not found")

    if workshop.status != WorkshopStatus.published:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Workshop is not accepting registrations")

    # Check if registration is open
    now = datetime.now(timezone.utc)
    if workshop.registration_opens_at and workshop.registration_opens_at > now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Registration has not opened yet")

    if workshop.registration_closes_at and workshop.registration_closes_at < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Registration is closed")

    if workshop.start_time < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Workshop has already started")

    # Check if already registered
    existing = await db.execute(
        select(WorkshopRegistration)
        .where(WorkshopRegistration.workshop_id == workshop_id)
        .where(WorkshopRegistration.user_id == current_user.id)
        .where(WorkshopRegistration.status.notin_([RegistrationStatus.cancelled]))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already registered for this workshop")

    # Check capacity
    is_full = workshop.current_participants >= workshop.max_participants
    is_waitlisted = False
    waitlist_position = None

    if is_full:
        if not workshop.allow_waitlist:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Workshop is full")
        is_waitlisted = True

        # Get waitlist position
        waitlist_count_result = await db.execute(
            select(func.count(WorkshopRegistration.id))
            .where(WorkshopRegistration.workshop_id == workshop_id)
            .where(WorkshopRegistration.status == RegistrationStatus.waitlisted)
        )
        waitlist_position = waitlist_count_result.scalar() + 1

    # Create registration
    registration = WorkshopRegistration(
        workshop_id=workshop_id,
        user_id=current_user.id,
        status=RegistrationStatus.waitlisted if is_waitlisted else RegistrationStatus.registered,
        waitlist_position=waitlist_position,
        contact_email=registration_data.contact_email or current_user.email,
        contact_phone=registration_data.contact_phone,
        notes=registration_data.notes,
        payment_status=PaymentStatus.pending if workshop.fee > 0 else PaymentStatus.waived
    )
    db.add(registration)

    # Update workshop counts
    if is_waitlisted:
        workshop.waitlist_count += 1
    else:
        workshop.current_participants += 1

    await db.commit()
    await db.refresh(registration)

    # Send confirmation notification
    from ...services.makerspace_notification_service import MakerspaceNotificationService
    registration.user = current_user
    registration.workshop = workshop
    await MakerspaceNotificationService.notify_workshop_registration(db, registration, is_waitlisted)

    logger.info(f"User {current_user.id} registered for workshop {workshop_id} (waitlisted: {is_waitlisted})")
    return WorkshopRegistrationResponse.model_validate(registration)


@router.get("/my/workshops", response_model=list[MyWorkshopRegistration])
@limiter.limit("60/minute")
async def get_my_workshop_registrations(
    request: Request,
    include_past: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's workshop registrations."""
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    query = select(WorkshopRegistration).options(
        selectinload(WorkshopRegistration.workshop)
    ).where(WorkshopRegistration.user_id == current_user.id)

    if not include_past:
        query = query.join(MakerspaceWorkshop).where(
            MakerspaceWorkshop.start_time >= datetime.now(timezone.utc)
        )

    query = query.order_by(WorkshopRegistration.created_at.desc())

    result = await db.execute(query)
    registrations = result.scalars().all()

    return [
        MyWorkshopRegistration(
            registration_id=r.id,
            workshop_id=r.workshop_id,
            workshop_title=r.workshop.title if r.workshop else "Unknown",
            workshop_start_time=r.workshop.start_time if r.workshop else datetime.now(timezone.utc),
            workshop_end_time=r.workshop.end_time if r.workshop else datetime.now(timezone.utc),
            workshop_location=r.workshop.location if r.workshop else None,
            is_virtual=r.workshop.is_virtual if r.workshop else False,
            virtual_meeting_url=r.workshop.virtual_meeting_url if r.workshop else None,
            status=r.status,
            waitlist_position=r.waitlist_position,
            is_waitlisted=r.status == RegistrationStatus.waitlisted,
            confirmation_sent=r.confirmation_sent_at is not None,
            reminder_sent=r.reminder_sent_at is not None
        )
        for r in registrations
    ]


@router.get("/workshops/{workshop_id}/registration", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
@router.delete("/workshops/{workshop_id}/registration", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def cancel_workshop_registration(
    request: Request,
    workshop_id: int,
    reason: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a workshop registration."""
    from sqlalchemy import select

    result = await db.execute(
        select(WorkshopRegistration)
        .where(WorkshopRegistration.workshop_id == workshop_id)
        .where(WorkshopRegistration.user_id == current_user.id)
        .where(WorkshopRegistration.status.notin_([RegistrationStatus.cancelled]))
    )
    registration = result.scalar_one_or_none()

    if not registration:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")

    # Get workshop
    workshop_result = await db.execute(
        select(MakerspaceWorkshop).where(MakerspaceWorkshop.id == workshop_id)
    )
    workshop = workshop_result.scalar_one_or_none()

    was_waitlisted = registration.status == RegistrationStatus.waitlisted

    # Update registration
    registration.status = RegistrationStatus.cancelled
    registration.cancelled_at = datetime.now(timezone.utc)
    registration.cancellation_reason = reason

    # Update workshop counts
    if workshop:
        if was_waitlisted:
            workshop.waitlist_count = max(0, workshop.waitlist_count - 1)
        else:
            workshop.current_participants = max(0, workshop.current_participants - 1)

            # Promote from waitlist if someone is waiting
            if workshop.waitlist_count > 0:
                waitlist_result = await db.execute(
                    select(WorkshopRegistration)
                    .where(WorkshopRegistration.workshop_id == workshop_id)
                    .where(WorkshopRegistration.status == RegistrationStatus.waitlisted)
                    .order_by(WorkshopRegistration.waitlist_position)
                    .limit(1)
                )
                next_in_line = waitlist_result.scalar_one_or_none()

                if next_in_line:
                    next_in_line.status = RegistrationStatus.registered
                    next_in_line.waitlist_position = None
                    workshop.current_participants += 1
                    workshop.waitlist_count -= 1

                    # Notify the promoted user
                    from ...services.makerspace_notification_service import MakerspaceNotificationService
                    next_in_line.workshop = workshop
                    await MakerspaceNotificationService.notify_workshop_registration(db, next_in_line, False)

    await db.commit()

    logger.info(f"User {current_user.id} cancelled registration for workshop {workshop_id}")
    return None


@router.post("/calculate-cost", response_model=CostEstimate)
@limiter.limit("60/minute")
async def calculate_cost(
    request: Request,
    cost_request: CostCalculationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate estimated cost for a makerspace job.

    Includes machine time, consumables, and setup fees.
    """
    # Get the resource
    resource = await MakerspaceResourceService.get_by_id(db, cost_request.resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")

    # Calculate machine time cost
    machine_time_cost = resource.hourly_cost * cost_request.duration_hours

    # Calculate consumables cost
    consumables_cost = Decimal("0.00")
    consumable_details = []

    if cost_request.consumables:
        for consumable_use in cost_request.consumables:
            consumable = await db.execute(
                select(ConsumableItem).where(ConsumableItem.id == consumable_use.consumable_id)
            )
            consumable = consumable.scalar_one_or_none()

            if consumable:
                cost = consumable.price_per_unit * consumable_use.quantity_used
                consumables_cost += cost
                consumable_details.append({
                    "consumable_id": consumable.id,
                    "name": consumable.name,
                    "quantity": float(consumable_use.quantity_used),
                    "unit": consumable.unit,
                    "price_per_unit": float(consumable.price_per_unit),
                    "total": float(cost)
                })

    # Calculate total
    total_cost = machine_time_cost + consumables_cost + resource.setup_fee

    logger.info(f"Cost calculation for user {current_user.id}: ${total_cost:.2f}")

    return CostEstimate(
        machine_time_hours=cost_request.duration_hours,
        machine_time_cost=machine_time_cost,
        consumables_cost=consumables_cost,
        setup_fee=resource.setup_fee,
        total_cost=total_cost,
        breakdown=consumable_details
    )



@router.post("/certifications/enroll/{type_id}", response_model=CertificationResponse)
@limiter.limit("30/minute")
async def enroll_certification(
    request: Request,
    type_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Enroll in a certification training program.

    Creates a pending certification record for the patron.
    User will need to complete training and pass quiz to become certified.
    """
    # Check if certification type exists
    cert_type = await db.execute(
        select(MakerspaceCertificationType).where(
            MakerspaceCertificationType.id == type_id
        )
    )
    cert_type = cert_type.scalar_one_or_none()

    if not cert_type:
        raise HTTPException(status_code=404, detail="Certification type not found")

    # Check if user is already certified or enrolled
    existing_cert = await db.execute(
        select(MakerspaceCertification).where(
            MakerspaceCertification.user_id == current_user.id,
            MakerspaceCertification.certification_type_id == type_id,
            MakerspaceCertification.status.in_([
                CertificationStatus.pending,
                CertificationStatus.active
            ])
        )
    )
    if existing_cert.scalar_one_or_none():
        raise HTTPException(
            status_code=400,
            detail="User is already enrolled or certified"
        )

    # Check prerequisites if any
    if cert_type.prerequisites:
        import json
        try:
            prerequisites = json.loads(cert_type.prerequisites)
            for prereq_id in prerequisites:
                prereq = await db.execute(
                    select(MakerspaceCertification).where(
                        MakerspaceCertification.user_id == current_user.id,
                        MakerspaceCertification.certification_type_id == prereq_id,
                        MakerspaceCertification.status == CertificationStatus.active
                    )
                )
                if not prereq.scalar_one_or_none():
                    raise HTTPException(
                        status_code=400,
                        detail=f"User does not meet prerequisites for certification {type_id}"
                    )
        except (json.JSONDecodeError, ValueError) as e:
            logger.warning("Failed to parse certification prerequisites for type %s: %s", type_id, e)
            pass

    # Create certification record
    certification = MakerspaceCertification(
        user_id=current_user.id,
        certification_type_id=type_id,
        status=CertificationStatus.pending,
        quiz_attempts=0
    )
    db.add(certification)
    await db.commit()
    await db.refresh(certification)

    logger.info(f"User {current_user.id} enrolled in certification {type_id}")

    return CertificationResponse.model_validate(certification)



@router.post("/certifications/{certification_id}/complete-training", response_model=CertificationResponse)
@limiter.limit("30/minute")
async def complete_training(
    request: Request,
    certification_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark training as completed.

    User must complete training before attempting the certification quiz.
    """
    certification = await db.execute(
        select(MakerspaceCertification).where(
            MakerspaceCertification.id == certification_id,
            MakerspaceCertification.user_id == current_user.id
        )
    )
    certification = certification.scalar_one_or_none()

    if not certification:
        raise HTTPException(status_code=404, detail="Certification not found")

    if certification.status != CertificationStatus.pending:
        raise HTTPException(
            status_code=400,
            detail="Training can only be completed for pending certifications"
        )

    # Mark training as completed
    certification.training_completed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(certification)

    logger.info(f"User {current_user.id} completed training for certification {certification_id}")

    return CertificationResponse.model_validate(certification)



@router.post("/certifications/{certification_id}/submit-quiz", response_model=QuizResult)
@limiter.limit("30/minute")
async def submit_quiz(
    request: Request,
    certification_id: int,
    quiz_submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit certification quiz answers.

    Scores the quiz and awards certification if passing grade achieved.
    """
    certification = await db.execute(
        select(MakerspaceCertification).where(
            MakerspaceCertification.id == certification_id,
            MakerspaceCertification.user_id == current_user.id
        )
    )
    certification = certification.scalar_one_or_none()

    if not certification:
        raise HTTPException(status_code=404, detail="Certification not found")

    if not certification.training_completed_at:
        raise HTTPException(
            status_code=400,
            detail="Training must be completed before attempting the quiz"
        )

    cert_type = await db.execute(
        select(MakerspaceCertificationType).where(
            MakerspaceCertificationType.id == certification.certification_type_id
        )
    )
    cert_type = cert_type.scalar_one_or_none()

    # For now, do a simple scoring - assume answers are checked server-side
    # In production, this would integrate with actual quiz content in DB
    # Score is percentage: count correct / total * 100
    correct_answers = sum(1 for v in quiz_submission.answers.values() if v == 1)
    total_questions = len(quiz_submission.answers)
    score = int((correct_answers / total_questions * 100)) if total_questions > 0 else 0

    certification.quiz_attempts += 1
    certification.quiz_score = score

    # Check if passing
    passed = score >= cert_type.passing_score
    max_attempts = 3  # Configurable

    if passed:
        # Award certification
        now = datetime.now(timezone.utc)
        certification.certified_at = now
        certification.status = CertificationStatus.active

        # Set expiration if not unlimited
        if cert_type.validity_months > 0:
            expiration = now + timedelta(days=cert_type.validity_months * 30)
            certification.expires_at = expiration

        logger.info(f"User {current_user.id} passed certification quiz: {score}%")

    elif certification.quiz_attempts >= max_attempts:
        # Failed after max attempts
        certification.status = CertificationStatus.expired  # Or mark as failed
        logger.warning(f"User {current_user.id} failed certification quiz (attempt {certification.quiz_attempts}): {score}%")

    await db.commit()
    await db.refresh(certification)

    return QuizResult(
        score=score,
        passed=passed,
        passing_score=cert_type.passing_score,
        feedback={"status": "passed" if passed else "failed", "attempts_remaining": max(0, max_attempts - certification.quiz_attempts)}
    )
