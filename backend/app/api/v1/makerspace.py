"""
Makerspace resource management API routes.

Public endpoints for patrons to:
- Browse available resources
- Make reservations
- Submit jobs to the queue
- View their certifications
"""

import logging
from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.makerspace import (
    ResourceType, ResourceStatus, ReservationStatus, JobStatus,
    CertificationStatus, PaymentStatus
)
from ...models.user import User, UserRole
from ...schemas.common import PaginationInfo
from ...schemas.makerspace import (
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
    QueueJobItem, QueueStatusResponse
)
from ...services.makerspace_service import (
    MakerspaceResourceService, CertificationService,
    ReservationService, JobQueueService, MakerspacePaymentService
)
from .auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/makerspace", tags=["makerspace"])


# =============================================================================
# Resource Endpoints
# =============================================================================

@router.get("/resources", response_model=PaginatedMakerspaceResourceSummaryResponse)
@limiter.limit("60/minute")
async def list_resources(
    request: Request,
    resource_type: ResourceType | None = Query(None),
    status: ResourceStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List all available makerspace resources."""
    resources, total = await MakerspaceResourceService.get_all(
        db,
        resource_type=resource_type,
        status=status,
        is_active=True,
        page=page,
        per_page=per_page
    )

    total_pages = (total + per_page - 1) // per_page if per_page > 0 else 0
    return PaginatedMakerspaceResourceSummaryResponse(
        data=[MakerspaceResourceSummary.model_validate(r) for r in resources],
        pagination=PaginationInfo(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_previous=page > 1
        )
    )


@router.get("/resources/{resource_id}", response_model=MakerspaceResourceResponse)
@limiter.limit("120/minute")
async def get_resource(
    request: Request,
    resource_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details of a specific resource."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    if not resource.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    return MakerspaceResourceResponse.model_validate(resource)


@router.get("/resources/{resource_id}/availability", response_model=AvailabilityResponse)
@limiter.limit("120/minute")
async def get_resource_availability(
    request: Request,
    resource_id: int,
    target_date: date = Query(..., description="Date to check availability"),
    slot_duration_minutes: int = Query(60, ge=15, le=480),
    db: AsyncSession = Depends(get_db),
):
    """Get available time slots for a resource on a given date."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource or not resource.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    slots = await MakerspaceResourceService.get_availability(
        db, resource_id, target_date, slot_duration_minutes
    )

    return AvailabilityResponse(
        resource_id=resource_id,
        date=target_date,
        slots=[TimeSlot(**s) for s in slots]
    )


@router.get("/resource-types", response_model=list[dict])
@limiter.limit("60/minute")
async def list_resource_types(request: Request):
    """Get all available resource types."""
    return [
        {"value": t.value, "label": t.name.replace("_", " ").title()}
        for t in ResourceType
    ]


# =============================================================================
# Certification Endpoints
# =============================================================================

@router.get("/certifications/types", response_model=list[CertificationTypeResponse])
@limiter.limit("60/minute")
async def list_certification_types(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """List all available certification types."""
    cert_types = await CertificationService.get_certification_types(db)
    return [CertificationTypeResponse.model_validate(ct) for ct in cert_types]


@router.get("/certifications/types/{type_id}", response_model=CertificationTypeResponse)
@limiter.limit("120/minute")
async def get_certification_type(
    request: Request,
    type_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details of a certification type."""
    cert_type = await CertificationService.get_certification_type_by_id(db, type_id)
    if not cert_type or not cert_type.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification type not found")

    return CertificationTypeResponse.model_validate(cert_type)


@router.get("/my/certifications", response_model=list[CertificationWithDetails])
@limiter.limit("60/minute")
async def get_my_certifications(
    request: Request,
    status: CertificationStatus | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's certifications."""
    certifications = await CertificationService.get_user_certifications(
        db, current_user.id, status
    )

    results = []
    for cert in certifications:
        cert_dict = CertificationResponse.model_validate(cert).model_dump()
        cert_dict["certification_type_name"] = (
            cert.certification_type.name if cert.certification_type else None
        )
        cert_dict["user_name"] = current_user.full_name
        results.append(CertificationWithDetails(**cert_dict))

    return results


@router.post("/certifications/enroll/{type_id}", response_model=CertificationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def enroll_in_certification(
    request: Request,
    type_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Enroll in a certification program."""
    cert_type = await CertificationService.get_certification_type_by_id(db, type_id)
    if not cert_type or not cert_type.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification type not found")

    try:
        certification = await CertificationService.start_certification(
            db, current_user.id, type_id
        )
        return CertificationResponse.model_validate(certification)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/certifications/{certification_id}/complete-training", response_model=CertificationResponse)
@limiter.limit("10/minute")
async def complete_training(
    request: Request,
    certification_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark training as completed (self-paced)."""
    certification = await CertificationService.get_certification(db, certification_id)
    if not certification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")

    if certification.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if certification.status != CertificationStatus.pending:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Certification is not pending")

    certification = await CertificationService.complete_training(db, certification)
    return CertificationResponse.model_validate(certification)


@router.post("/certifications/{certification_id}/submit-quiz", response_model=QuizResult)
@limiter.limit("10/minute")
async def submit_quiz(
    request: Request,
    certification_id: int,
    submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit quiz answers for certification."""
    certification = await CertificationService.get_certification(db, certification_id)
    if not certification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")

    if certification.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if certification.status != CertificationStatus.pending:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Certification is not pending")

    if not certification.training_completed_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Training must be completed first")

    # For demo purposes, calculate a score based on answers
    # In production, this would verify against actual quiz questions
    score = min(100, len(submission.answers) * 10)  # Placeholder

    certification, passed = await CertificationService.submit_quiz(db, certification, score)

    cert_type = await CertificationService.get_certification_type_by_id(
        db, certification.certification_type_id
    )
    passing_score = cert_type.passing_score if cert_type else 80

    return QuizResult(
        score=score,
        passed=passed,
        passing_score=passing_score,
        feedback={"message": "Congratulations!" if passed else "Please review and try again."}
    )


# =============================================================================
# Reservation Endpoints
# =============================================================================

@router.get("/my/reservations", response_model=PaginatedReservationWithDetailsResponse)
@limiter.limit("60/minute")
async def get_my_reservations(
    request: Request,
    status: ReservationStatus | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's reservations."""
    reservations, total = await ReservationService.get_reservations(
        db,
        user_id=current_user.id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page
    )

    items = []
    for r in reservations:
        r_dict = ReservationResponse.model_validate(r).model_dump()
        r_dict["user_name"] = current_user.full_name
        r_dict["user_email"] = current_user.email
        r_dict["resource_name"] = r.resource.name if r.resource else None
        r_dict["resource_type"] = r.resource.resource_type if r.resource else None
        items.append(ReservationWithDetails(**r_dict))

    total_pages = (total + per_page - 1) // per_page if per_page > 0 else 0
    return PaginatedReservationWithDetailsResponse(
        data=items,
        pagination=PaginationInfo(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_previous=page > 1
        )
    )


@router.post("/reservations", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_reservation(
    request: Request,
    reservation_data: ReservationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new reservation."""
    try:
        reservation = await ReservationService.create(
            db,
            user_id=current_user.id,
            resource_id=reservation_data.resource_id,
            start_time=reservation_data.start_time,
            end_time=reservation_data.end_time,
            project_name=reservation_data.project_name,
            project_description=reservation_data.project_description,
            notes=reservation_data.notes
        )

        logger.info(f"Reservation created: {reservation.id} by user {current_user.id}")
        return ReservationResponse.model_validate(reservation)

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/reservations/{reservation_id}", response_model=ReservationWithDetails)
@limiter.limit("120/minute")
async def get_reservation(
    request: Request,
    reservation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific reservation."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    # Only allow user to see their own reservations (or staff)
    if reservation.user_id != current_user.id and current_user.role not in [
        UserRole.STAFF, UserRole.ADMIN
    ]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    r_dict = ReservationResponse.model_validate(reservation).model_dump()
    r_dict["user_name"] = reservation.user.full_name if reservation.user else None
    r_dict["user_email"] = reservation.user.email if reservation.user else None
    r_dict["resource_name"] = reservation.resource.name if reservation.resource else None
    r_dict["resource_type"] = (
        reservation.resource.resource_type if reservation.resource else None
    )

    return ReservationWithDetails(**r_dict)


@router.delete("/reservations/{reservation_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def cancel_reservation(
    request: Request,
    reservation_id: int,
    reason: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a reservation."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    if reservation.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    try:
        await ReservationService.cancel(db, reservation, current_user.id, reason)
        logger.info(f"Reservation {reservation_id} cancelled by user {current_user.id}")
        return None
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# Job Queue Endpoints
# =============================================================================

@router.get("/my/jobs", response_model=PaginatedJobWithDetailsResponse)
@limiter.limit("60/minute")
async def get_my_jobs(
    request: Request,
    status: JobStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's jobs."""
    jobs, total = await JobQueueService.get_jobs(
        db,
        user_id=current_user.id,
        status=status,
        page=page,
        per_page=per_page
    )

    items = []
    for job in jobs:
        j_dict = JobResponse.model_validate(job).model_dump()
        j_dict["user_name"] = current_user.full_name
        j_dict["user_email"] = current_user.email
        j_dict["resource_name"] = job.resource.name if job.resource else None
        items.append(JobWithDetails(**j_dict))

    total_pages = (total + per_page - 1) // per_page if per_page > 0 else 0
    return PaginatedJobWithDetailsResponse(
        data=items,
        pagination=PaginationInfo(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_previous=page > 1
        )
    )


@router.post("/jobs", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def submit_job(
    request: Request,
    job_data: JobCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a new job to the queue."""
    # Check certification if resource requires it
    if job_data.resource_id:
        resource = await MakerspaceResourceService.get_by_id(db, job_data.resource_id)
        if resource and resource.requires_certification and resource.certification_type_id:
            is_certified = await CertificationService.check_user_certified(
                db, current_user.id, resource.certification_type_id
            )
            if not is_certified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Certification required to use this equipment"
                )

    job = await JobQueueService.submit(
        db,
        user_id=current_user.id,
        data=job_data.model_dump(exclude_unset=True)
    )

    logger.info(f"Job {job.job_number} submitted by user {current_user.id}")
    return JobResponse.model_validate(job)


@router.post("/jobs/upload")
@limiter.limit("5/minute")
async def upload_job_file(
    request: Request,
    job_id: int = Query(...),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a file for a job."""
    job = await JobQueueService.get_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    if job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if job.status != JobStatus.submitted:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot upload file for this job")

    # Validate file type
    allowed_extensions = [".stl", ".obj", ".gcode", ".3mf", ".svg", ".dxf"]
    file_ext = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""

    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Allowed types: {', '.join(allowed_extensions)}"
        )

    # Save file (in production, use proper file storage)
    import os
    upload_dir = f"/tmp/makerspace_uploads/{job.job_number}"
    os.makedirs(upload_dir, exist_ok=True)
    file_path = f"{upload_dir}/{file.filename}"

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    # Update job with file info
    job.file_name = file.filename
    job.file_path = file_path
    job.file_size_bytes = len(content)
    job.file_format = file_ext
    job.status = JobStatus.pending_review

    await db.commit()

    logger.info(f"File uploaded for job {job.job_number}: {file.filename}")
    return {
        "message": "File uploaded successfully",
        "file_name": file.filename,
        "file_size": len(content)
    }


@router.get("/jobs/{job_id}", response_model=JobWithDetails)
@limiter.limit("120/minute")
async def get_job(
    request: Request,
    job_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific job."""
    job = await JobQueueService.get_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    if job.user_id != current_user.id and current_user.role not in [
        UserRole.STAFF, UserRole.ADMIN
    ]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    j_dict = JobResponse.model_validate(job).model_dump()
    j_dict["user_name"] = job.user.full_name if job.user else None
    j_dict["user_email"] = job.user.email if job.user else None
    j_dict["resource_name"] = job.resource.name if job.resource else None

    return JobWithDetails(**j_dict)


@router.get("/jobs/number/{job_number}", response_model=JobWithDetails)
@limiter.limit("120/minute")
async def get_job_by_number(
    request: Request,
    job_number: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a job by job number."""
    job = await JobQueueService.get_by_job_number(db, job_number)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    if job.user_id != current_user.id and current_user.role not in [
        UserRole.STAFF, UserRole.ADMIN
    ]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    j_dict = JobResponse.model_validate(job).model_dump()
    j_dict["user_name"] = job.user.full_name if job.user else None
    j_dict["user_email"] = job.user.email if job.user else None
    j_dict["resource_name"] = job.resource.name if job.resource else None

    return JobWithDetails(**j_dict)


@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def cancel_job(
    request: Request,
    job_id: int,
    reason: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a job."""
    job = await JobQueueService.get_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    if job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    try:
        await JobQueueService.cancel_job(db, job, reason)
        logger.info(f"Job {job.job_number} cancelled by user {current_user.id}")
        return None
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# Cost Calculation Endpoints
# =============================================================================

@router.post("/calculate-cost", response_model=CostEstimate)
@limiter.limit("60/minute")
async def calculate_cost(
    request: Request,
    cost_request: CostCalculationRequest,
    db: AsyncSession = Depends(get_db),
):
    """Calculate the cost for using a resource."""
    try:
        consumables = None
        if cost_request.consumables:
            consumables = [c.model_dump() for c in cost_request.consumables]

        result = await MakerspacePaymentService.calculate_cost(
            db,
            resource_id=cost_request.resource_id,
            duration_hours=cost_request.duration_hours,
            consumables=consumables
        )
        return CostEstimate(**result)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# Queue Status (Public)
# =============================================================================

@router.get("/queue", response_model=QueueStatusResponse)
@limiter.limit("60/minute")
async def get_queue_status(
    request: Request,
    resource_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """Get the current job queue status (public view)."""
    jobs = await JobQueueService.get_queue(db, resource_id)

    # Return limited info for public view
    queue = []
    for i, job in enumerate(jobs):
        queue.append(QueueJobItem(
            position=i + 1,
            job_number=job.job_number,
            status=job.status.value,
            estimated_time_minutes=job.estimated_print_time_minutes,
            resource_name=job.resource.name if job.resource else None,
            submitted_at=job.created_at.isoformat() if job.created_at else None
        ))

    return QueueStatusResponse(
        queue=queue,
        total_jobs=len(queue)
    )
