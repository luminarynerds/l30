"""
Makerspace resource management services.

Handles resources, reservations, job queue, certifications,
costs calculation, and reporting.
"""

import logging
import secrets
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.makerspace import (
    MakerspaceResource, MakerspaceReservation, MakerspaceJob,
    MakerspaceCertificationType, MakerspaceCertification,
    MakerspacePayment, ConsumableItem, ConsumableUsage,
    SafetyIncident, MakerspaceEquipmentMaintenance,
    ResourceType, ResourceStatus, ReservationStatus, JobStatus, JobPriority,
    CertificationStatus, IncidentSeverity, MaintenanceType, MaintenanceStatus,
    PaymentStatus
)

logger = logging.getLogger(__name__)


# =============================================================================
# Resource Service
# =============================================================================

class MakerspaceResourceService:
    """Service for managing makerspace resources/equipment."""

    @staticmethod
    async def get_all(
        db: AsyncSession,
        *,
        resource_type: ResourceType | None = None,
        status: ResourceStatus | None = None,
        is_active: bool = True,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[MakerspaceResource], int]:
        """Get all resources with optional filtering."""
        query = select(MakerspaceResource)
        count_query = select(func.count(MakerspaceResource.id))

        if is_active is not None:
            query = query.where(MakerspaceResource.is_active == is_active)
            count_query = count_query.where(MakerspaceResource.is_active == is_active)

        if resource_type:
            query = query.where(MakerspaceResource.resource_type == resource_type)
            count_query = count_query.where(MakerspaceResource.resource_type == resource_type)

        if status:
            query = query.where(MakerspaceResource.status == status)
            count_query = count_query.where(MakerspaceResource.status == status)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page).order_by(MakerspaceResource.name)

        result = await db.execute(query)
        resources = list(result.scalars().all())

        return resources, total

    @staticmethod
    async def get_by_id(db: AsyncSession, resource_id: int) -> MakerspaceResource | None:
        """Get a resource by ID."""
        result = await db.execute(
            select(MakerspaceResource)
            .options(selectinload(MakerspaceResource.certification_type))
            .where(MakerspaceResource.id == resource_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        data: dict,
        created_by_id: int | None = None
    ) -> MakerspaceResource:
        """Create a new resource."""
        resource = MakerspaceResource(**data, created_by_id=created_by_id)
        db.add(resource)
        await db.commit()
        await db.refresh(resource)
        return resource

    @staticmethod
    async def update(
        db: AsyncSession,
        resource: MakerspaceResource,
        data: dict
    ) -> MakerspaceResource:
        """Update a resource."""
        for key, value in data.items():
            if value is not None:
                setattr(resource, key, value)
        await db.commit()
        await db.refresh(resource)
        return resource

    @staticmethod
    async def get_availability(
        db: AsyncSession,
        resource_id: int,
        target_date: date,
        slot_duration_minutes: int = 60
    ) -> list[dict]:
        """Get available time slots for a resource on a given date."""
        resource = await MakerspaceResourceService.get_by_id(db, resource_id)
        if not resource:
            return []

        # Check if resource is available on this day
        weekday = target_date.weekday()
        if weekday not in (resource.available_days or []):
            return []

        # Get existing reservations for this day
        day_start = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        day_end = datetime.combine(target_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        result = await db.execute(
            select(MakerspaceReservation)
            .where(MakerspaceReservation.resource_id == resource_id)
            .where(MakerspaceReservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed,
                ReservationStatus.checked_in
            ]))
            .where(MakerspaceReservation.start_time < day_end)
            .where(MakerspaceReservation.end_time > day_start)
        )
        existing_reservations = result.scalars().all()

        # Parse available hours
        available_from = datetime.strptime(resource.available_from, "%H:%M").time()
        available_until = datetime.strptime(resource.available_until, "%H:%M").time()

        slots = []
        current_time = datetime.combine(target_date, available_from).replace(tzinfo=timezone.utc)
        end_time = datetime.combine(target_date, available_until).replace(tzinfo=timezone.utc)

        while current_time < end_time:
            slot_end = current_time + timedelta(minutes=slot_duration_minutes)
            if slot_end > end_time:
                break

            # Check if slot overlaps with any existing reservation
            is_available = True
            overlapping_reservation = None

            for reservation in existing_reservations:
                if (current_time < reservation.end_time and slot_end > reservation.start_time):
                    is_available = False
                    overlapping_reservation = reservation.id
                    break

            slots.append({
                "start_time": current_time,
                "end_time": slot_end,
                "is_available": is_available,
                "reservation_id": overlapping_reservation
            })

            current_time = slot_end + timedelta(minutes=resource.buffer_minutes)

        return slots

    @staticmethod
    async def update_status(
        db: AsyncSession,
        resource: MakerspaceResource,
        status: ResourceStatus,
        notes: str | None = None
    ) -> MakerspaceResource:
        """Update resource status."""
        resource.status = status
        if notes:
            resource.status_notes = notes
        await db.commit()
        await db.refresh(resource)
        return resource


# =============================================================================
# Certification Service
# =============================================================================

class CertificationService:
    """Service for managing patron certifications."""

    @staticmethod
    async def get_certification_types(
        db: AsyncSession,
        is_active: bool = True
    ) -> list[MakerspaceCertificationType]:
        """Get all certification types."""
        result = await db.execute(
            select(MakerspaceCertificationType)
            .where(MakerspaceCertificationType.is_active == is_active)
            .order_by(MakerspaceCertificationType.name)
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_certification_type_by_id(
        db: AsyncSession,
        cert_type_id: int
    ) -> MakerspaceCertificationType | None:
        """Get a certification type by ID."""
        result = await db.execute(
            select(MakerspaceCertificationType)
            .where(MakerspaceCertificationType.id == cert_type_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create_certification_type(
        db: AsyncSession,
        data: dict
    ) -> MakerspaceCertificationType:
        """Create a new certification type."""
        cert_type = MakerspaceCertificationType(**data)
        db.add(cert_type)
        await db.commit()
        await db.refresh(cert_type)
        return cert_type

    @staticmethod
    async def get_user_certifications(
        db: AsyncSession,
        user_id: int,
        status: CertificationStatus | None = None
    ) -> list[MakerspaceCertification]:
        """Get all certifications for a user."""
        query = select(MakerspaceCertification).where(
            MakerspaceCertification.user_id == user_id
        )
        if status:
            query = query.where(MakerspaceCertification.status == status)

        result = await db.execute(
            query.options(selectinload(MakerspaceCertification.certification_type))
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_certification(
        db: AsyncSession,
        certification_id: int
    ) -> MakerspaceCertification | None:
        """Get a certification by ID."""
        result = await db.execute(
            select(MakerspaceCertification)
            .options(selectinload(MakerspaceCertification.certification_type))
            .where(MakerspaceCertification.id == certification_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def check_user_certified(
        db: AsyncSession,
        user_id: int,
        certification_type_id: int
    ) -> bool:
        """Check if a user is certified for a specific type."""
        now = datetime.now(timezone.utc)
        result = await db.execute(
            select(MakerspaceCertification)
            .where(MakerspaceCertification.user_id == user_id)
            .where(MakerspaceCertification.certification_type_id == certification_type_id)
            .where(MakerspaceCertification.status == CertificationStatus.active)
            .where(
                or_(
                    MakerspaceCertification.expires_at.is_(None),
                    MakerspaceCertification.expires_at > now
                )
            )
        )
        return result.scalar_one_or_none() is not None

    @staticmethod
    async def start_certification(
        db: AsyncSession,
        user_id: int,
        certification_type_id: int
    ) -> MakerspaceCertification:
        """Start a certification process for a user."""
        # Check for existing pending/active certification
        existing = await db.execute(
            select(MakerspaceCertification)
            .where(MakerspaceCertification.user_id == user_id)
            .where(MakerspaceCertification.certification_type_id == certification_type_id)
            .where(MakerspaceCertification.status.in_([
                CertificationStatus.pending,
                CertificationStatus.active
            ]))
        )
        if existing.scalar_one_or_none():
            raise ValueError("User already has a pending or active certification")

        certification = MakerspaceCertification(
            user_id=user_id,
            certification_type_id=certification_type_id,
            status=CertificationStatus.pending
        )
        db.add(certification)
        await db.commit()
        await db.refresh(certification)
        return certification

    @staticmethod
    async def complete_training(
        db: AsyncSession,
        certification: MakerspaceCertification
    ) -> MakerspaceCertification:
        """Mark training as completed."""
        certification.training_completed_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(certification)
        return certification

    @staticmethod
    async def submit_quiz(
        db: AsyncSession,
        certification: MakerspaceCertification,
        score: int
    ) -> tuple[MakerspaceCertification, bool]:
        """Submit quiz results and determine if passed."""
        cert_type = await CertificationService.get_certification_type_by_id(
            db, certification.certification_type_id
        )

        certification.quiz_score = score
        certification.quiz_attempts += 1

        passed = score >= (cert_type.passing_score if cert_type else 80)

        if passed:
            certification.status = CertificationStatus.active
            certification.certified_at = datetime.now(timezone.utc)

            # Set expiration if applicable
            if cert_type and cert_type.validity_months > 0:
                certification.expires_at = datetime.now(timezone.utc) + timedelta(
                    days=cert_type.validity_months * 30
                )

        await db.commit()
        await db.refresh(certification)
        return certification, passed

    @staticmethod
    async def certify_user(
        db: AsyncSession,
        certification: MakerspaceCertification,
        certified_by_id: int,
        notes: str | None = None
    ) -> MakerspaceCertification:
        """Manually certify a user (staff action)."""
        cert_type = await CertificationService.get_certification_type_by_id(
            db, certification.certification_type_id
        )

        certification.status = CertificationStatus.active
        certification.certified_at = datetime.now(timezone.utc)
        certification.certified_by_id = certified_by_id
        certification.training_completed_at = datetime.now(timezone.utc)

        if notes:
            certification.notes = notes

        if cert_type and cert_type.validity_months > 0:
            certification.expires_at = datetime.now(timezone.utc) + timedelta(
                days=cert_type.validity_months * 30
            )

        await db.commit()
        await db.refresh(certification)
        return certification

    @staticmethod
    async def suspend_certification(
        db: AsyncSession,
        certification: MakerspaceCertification,
        suspended_by_id: int,
        reason: str
    ) -> MakerspaceCertification:
        """Suspend a certification."""
        certification.status = CertificationStatus.suspended
        certification.suspended_at = datetime.now(timezone.utc)
        certification.suspended_by_id = suspended_by_id
        certification.suspended_reason = reason
        await db.commit()
        await db.refresh(certification)
        return certification

    @staticmethod
    async def reinstate_certification(
        db: AsyncSession,
        certification: MakerspaceCertification,
        notes: str | None = None
    ) -> MakerspaceCertification:
        """Reinstate a suspended certification."""
        certification.status = CertificationStatus.active
        certification.suspended_at = None
        certification.suspended_reason = None
        if notes:
            certification.notes = (certification.notes or "") + f"\nReinstated: {notes}"
        await db.commit()
        await db.refresh(certification)
        return certification

    @staticmethod
    async def check_expiring_certifications(
        db: AsyncSession,
        days_before: int = 30
    ) -> list[MakerspaceCertification]:
        """Get certifications expiring within the specified days."""
        deadline = datetime.now(timezone.utc) + timedelta(days=days_before)
        result = await db.execute(
            select(MakerspaceCertification)
            .options(
                selectinload(MakerspaceCertification.user),
                selectinload(MakerspaceCertification.certification_type)
            )
            .where(MakerspaceCertification.status == CertificationStatus.active)
            .where(MakerspaceCertification.expires_at.isnot(None))
            .where(MakerspaceCertification.expires_at <= deadline)
            .where(MakerspaceCertification.expires_at > datetime.now(timezone.utc))
        )
        return list(result.scalars().all())


# =============================================================================
# Reservation Service
# =============================================================================

class ReservationService:
    """Service for managing makerspace reservations."""

    @staticmethod
    async def get_reservations(
        db: AsyncSession,
        *,
        user_id: int | None = None,
        resource_id: int | None = None,
        status: ReservationStatus | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
        page: int = 1,
        per_page: int = 20
    ) -> tuple[list[MakerspaceReservation], int]:
        """Get reservations with filtering."""
        query = select(MakerspaceReservation)
        count_query = select(func.count(MakerspaceReservation.id))

        if user_id:
            query = query.where(MakerspaceReservation.user_id == user_id)
            count_query = count_query.where(MakerspaceReservation.user_id == user_id)

        if resource_id:
            query = query.where(MakerspaceReservation.resource_id == resource_id)
            count_query = count_query.where(MakerspaceReservation.resource_id == resource_id)

        if status:
            query = query.where(MakerspaceReservation.status == status)
            count_query = count_query.where(MakerspaceReservation.status == status)

        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
            query = query.where(MakerspaceReservation.start_time >= start_dt)
            count_query = count_query.where(MakerspaceReservation.start_time >= start_dt)

        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)
            query = query.where(MakerspaceReservation.end_time <= end_dt)
            count_query = count_query.where(MakerspaceReservation.end_time <= end_dt)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = (
            query
            .options(
                selectinload(MakerspaceReservation.resource),
                selectinload(MakerspaceReservation.user)
            )
            .offset(offset)
            .limit(per_page)
            .order_by(MakerspaceReservation.start_time)
        )

        result = await db.execute(query)
        reservations = list(result.scalars().all())

        return reservations, total

    @staticmethod
    async def get_by_id(
        db: AsyncSession,
        reservation_id: int
    ) -> MakerspaceReservation | None:
        """Get a reservation by ID."""
        result = await db.execute(
            select(MakerspaceReservation)
            .options(
                selectinload(MakerspaceReservation.resource),
                selectinload(MakerspaceReservation.user)
            )
            .where(MakerspaceReservation.id == reservation_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        user_id: int,
        resource_id: int,
        start_time: datetime,
        end_time: datetime,
        project_name: str | None = None,
        project_description: str | None = None,
        notes: str | None = None
    ) -> MakerspaceReservation:
        """Create a new reservation."""
        # Get the resource
        resource = await MakerspaceResourceService.get_by_id(db, resource_id)
        if not resource:
            raise ValueError("Resource not found")

        if resource.status != ResourceStatus.available:
            raise ValueError(f"Resource is not available (status: {resource.status})")

        # Check certification if required
        if resource.requires_certification and resource.certification_type_id:
            is_certified = await CertificationService.check_user_certified(
                db, user_id, resource.certification_type_id
            )
            if not is_certified:
                raise ValueError("User is not certified to use this equipment")

        # Check for overlapping reservations with row-level lock to prevent
        # double-booking race conditions between concurrent transactions
        existing = await db.execute(
            select(MakerspaceReservation)
            .where(MakerspaceReservation.resource_id == resource_id)
            .where(MakerspaceReservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed,
                ReservationStatus.checked_in
            ]))
            .where(MakerspaceReservation.start_time < end_time)
            .where(MakerspaceReservation.end_time > start_time)
            .with_for_update()
        )
        if existing.scalars().first():
            raise ValueError("Time slot conflict: resource already booked for this period")

        # Calculate estimated cost
        duration_hours = Decimal((end_time - start_time).total_seconds()) / Decimal(3600)
        estimated_cost = (resource.hourly_cost * duration_hours) + resource.setup_fee

        reservation = MakerspaceReservation(
            user_id=user_id,
            resource_id=resource_id,
            start_time=start_time,
            end_time=end_time,
            project_name=project_name,
            project_description=project_description,
            notes=notes,
            estimated_cost=estimated_cost,
            status=ReservationStatus.pending
        )

        db.add(reservation)
        await db.commit()
        await db.refresh(reservation)
        return reservation

    @staticmethod
    async def approve(
        db: AsyncSession,
        reservation: MakerspaceReservation,
        approved_by_id: int,
        notes: str | None = None
    ) -> MakerspaceReservation:
        """Approve a reservation."""
        if reservation.status != ReservationStatus.pending:
            raise ValueError(f"Cannot approve reservation in {reservation.status} status")

        reservation.status = ReservationStatus.confirmed
        reservation.approved_by_id = approved_by_id
        reservation.approved_at = datetime.now(timezone.utc)
        if notes:
            reservation.staff_notes = notes

        await db.commit()
        await db.refresh(reservation)
        return reservation

    @staticmethod
    async def check_in(
        db: AsyncSession,
        reservation: MakerspaceReservation,
        notes: str | None = None
    ) -> MakerspaceReservation:
        """Check in a patron for their reservation."""
        if reservation.status not in [ReservationStatus.pending, ReservationStatus.confirmed]:
            raise ValueError(f"Cannot check in reservation in {reservation.status} status")

        reservation.status = ReservationStatus.checked_in
        reservation.checked_in_at = datetime.now(timezone.utc)
        if notes:
            reservation.notes = (reservation.notes or "") + f"\nCheck-in: {notes}"

        # Update resource status
        if reservation.resource:
            reservation.resource.status = ResourceStatus.in_use

        await db.commit()
        await db.refresh(reservation)
        return reservation

    @staticmethod
    async def check_out(
        db: AsyncSession,
        reservation: MakerspaceReservation,
        notes: str | None = None,
        consumables_used: list[dict] | None = None
    ) -> MakerspaceReservation:
        """Check out a patron from their reservation."""
        if reservation.status != ReservationStatus.checked_in:
            raise ValueError(f"Cannot check out reservation in {reservation.status} status")

        reservation.status = ReservationStatus.completed
        reservation.checked_out_at = datetime.now(timezone.utc)
        if notes:
            reservation.notes = (reservation.notes or "") + f"\nCheck-out: {notes}"

        # Calculate actual cost based on actual time
        if reservation.checked_in_at:
            actual_duration = Decimal(
                (reservation.checked_out_at - reservation.checked_in_at).total_seconds()
            ) / Decimal(3600)

            resource = await MakerspaceResourceService.get_by_id(db, reservation.resource_id)
            if resource:
                reservation.actual_cost = (
                    resource.hourly_cost * actual_duration
                ) + resource.setup_fee

        # Record consumables used
        consumables_total = Decimal("0.00")
        if consumables_used:
            for item in consumables_used:
                usage = await ConsumableService.record_usage(
                    db,
                    consumable_id=item["consumable_id"],
                    quantity=item["quantity_used"],
                    reservation_id=reservation.id,
                    resource_id=reservation.resource_id
                )
                consumables_total += usage.cost

        reservation.consumables_cost = consumables_total
        reservation.actual_cost = (reservation.actual_cost or Decimal("0.00")) + consumables_total

        # Update resource status
        if reservation.resource:
            reservation.resource.status = ResourceStatus.available

        await db.commit()
        await db.refresh(reservation)
        return reservation

    @staticmethod
    async def cancel(
        db: AsyncSession,
        reservation: MakerspaceReservation,
        cancelled_by_id: int,
        reason: str | None = None
    ) -> MakerspaceReservation:
        """Cancel a reservation."""
        if reservation.status in [
            ReservationStatus.completed,
            ReservationStatus.cancelled,
            ReservationStatus.no_show
        ]:
            raise ValueError(f"Cannot cancel reservation in {reservation.status} status")

        reservation.status = ReservationStatus.cancelled
        reservation.cancelled_at = datetime.now(timezone.utc)
        reservation.cancelled_by_id = cancelled_by_id
        reservation.cancellation_reason = reason

        # Update resource status if was checked in
        if reservation.resource and reservation.resource.status == ResourceStatus.in_use:
            reservation.resource.status = ResourceStatus.available

        await db.commit()
        await db.refresh(reservation)
        return reservation

    @staticmethod
    async def mark_no_show(
        db: AsyncSession,
        reservation: MakerspaceReservation
    ) -> MakerspaceReservation:
        """Mark a reservation as no-show."""
        if reservation.status not in [ReservationStatus.pending, ReservationStatus.confirmed]:
            raise ValueError(f"Cannot mark as no-show: reservation is in {reservation.status} status")

        reservation.status = ReservationStatus.no_show
        await db.commit()
        await db.refresh(reservation)
        return reservation


# =============================================================================
# Job Queue Service
# =============================================================================

class JobQueueService:
    """Service for managing the makerspace job queue."""

    @staticmethod
    def _generate_job_number() -> str:
        """Generate a unique job number."""
        return f"JOB-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"

    @staticmethod
    async def get_jobs(
        db: AsyncSession,
        *,
        user_id: int | None = None,
        resource_id: int | None = None,
        status: JobStatus | None = None,
        priority: JobPriority | None = None,
        page: int = 1,
        per_page: int = 20
    ) -> tuple[list[MakerspaceJob], int]:
        """Get jobs with filtering."""
        query = select(MakerspaceJob)
        count_query = select(func.count(MakerspaceJob.id))

        if user_id:
            query = query.where(MakerspaceJob.user_id == user_id)
            count_query = count_query.where(MakerspaceJob.user_id == user_id)

        if resource_id:
            query = query.where(MakerspaceJob.resource_id == resource_id)
            count_query = count_query.where(MakerspaceJob.resource_id == resource_id)

        if status:
            query = query.where(MakerspaceJob.status == status)
            count_query = count_query.where(MakerspaceJob.status == status)

        if priority:
            query = query.where(MakerspaceJob.priority == priority)
            count_query = count_query.where(MakerspaceJob.priority == priority)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = (
            query
            .options(
                selectinload(MakerspaceJob.resource),
                selectinload(MakerspaceJob.user)
            )
            .offset(offset)
            .limit(per_page)
            .order_by(MakerspaceJob.created_at.desc())
        )

        result = await db.execute(query)
        jobs = list(result.scalars().all())

        return jobs, total

    @staticmethod
    async def get_queue(
        db: AsyncSession,
        resource_id: int | None = None
    ) -> list[MakerspaceJob]:
        """Get the current print queue (queued jobs in order)."""
        query = (
            select(MakerspaceJob)
            .where(MakerspaceJob.status.in_([
                JobStatus.approved,
                JobStatus.queued,
                JobStatus.in_progress
            ]))
        )

        if resource_id:
            query = query.where(MakerspaceJob.resource_id == resource_id)

        query = query.order_by(
            MakerspaceJob.priority.desc(),
            MakerspaceJob.queue_position.nullsfirst(),
            MakerspaceJob.created_at
        )

        result = await db.execute(
            query.options(
                selectinload(MakerspaceJob.user),
                selectinload(MakerspaceJob.resource)
            )
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_by_id(
        db: AsyncSession,
        job_id: int
    ) -> MakerspaceJob | None:
        """Get a job by ID."""
        result = await db.execute(
            select(MakerspaceJob)
            .options(
                selectinload(MakerspaceJob.resource),
                selectinload(MakerspaceJob.user)
            )
            .where(MakerspaceJob.id == job_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_by_job_number(
        db: AsyncSession,
        job_number: str
    ) -> MakerspaceJob | None:
        """Get a job by job number."""
        result = await db.execute(
            select(MakerspaceJob)
            .options(
                selectinload(MakerspaceJob.resource),
                selectinload(MakerspaceJob.user)
            )
            .where(MakerspaceJob.job_number == job_number)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def submit(
        db: AsyncSession,
        user_id: int,
        data: dict,
        file_info: dict | None = None
    ) -> MakerspaceJob:
        """Submit a new job to the queue."""
        job = MakerspaceJob(
            job_number=JobQueueService._generate_job_number(),
            user_id=user_id,
            status=JobStatus.submitted,
            **data
        )

        if file_info:
            job.file_name = file_info.get("file_name")
            job.file_path = file_info.get("file_path")
            job.file_size_bytes = file_info.get("file_size_bytes")
            job.file_format = file_info.get("file_format")

        db.add(job)
        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def review(
        db: AsyncSession,
        job: MakerspaceJob,
        reviewed_by_id: int,
        approved: bool,
        notes: str | None = None,
        rejection_reason: str | None = None,
        estimates: dict | None = None
    ) -> MakerspaceJob:
        """Review a submitted job."""
        if job.status not in [JobStatus.submitted, JobStatus.pending_review]:
            raise ValueError(f"Cannot review job in {job.status} status")

        job.reviewed_by_id = reviewed_by_id
        job.reviewed_at = datetime.now(timezone.utc)
        job.review_notes = notes

        if approved:
            job.status = JobStatus.approved

            if estimates:
                job.estimated_print_time_minutes = estimates.get("print_time_minutes")
                job.estimated_material_grams = estimates.get("material_grams")
                job.estimated_cost = estimates.get("cost", Decimal("0.00"))

            # Calculate queue position
            max_pos_result = await db.execute(
                select(func.max(MakerspaceJob.queue_position))
                .where(MakerspaceJob.resource_id == job.resource_id)
                .where(MakerspaceJob.status.in_([
                    JobStatus.approved,
                    JobStatus.queued
                ]))
            )
            max_pos = max_pos_result.scalar() or 0
            job.queue_position = max_pos + 1
        else:
            job.status = JobStatus.rejected
            job.rejection_reason = rejection_reason

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def start_job(
        db: AsyncSession,
        job: MakerspaceJob
    ) -> MakerspaceJob:
        """Start processing a job."""
        if job.status not in [JobStatus.approved, JobStatus.queued]:
            raise ValueError(f"Cannot start job in {job.status} status")

        job.status = JobStatus.in_progress
        job.started_at = datetime.now(timezone.utc)

        # Update resource status
        if job.resource:
            job.resource.status = ResourceStatus.in_use

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def complete_job(
        db: AsyncSession,
        job: MakerspaceJob,
        actual_time_minutes: int,
        actual_material_grams: Decimal,
        consumables_used: list[dict] | None = None,
        notes: str | None = None
    ) -> MakerspaceJob:
        """Mark a job as completed."""
        if job.status != JobStatus.in_progress:
            raise ValueError(f"Cannot complete job in {job.status} status")

        job.status = JobStatus.completed
        job.completed_at = datetime.now(timezone.utc)
        job.actual_print_time_minutes = actual_time_minutes
        job.actual_material_grams = actual_material_grams

        if notes:
            job.staff_notes = (job.staff_notes or "") + f"\nCompleted: {notes}"

        # Calculate actual cost
        material_cost = Decimal("0.00")
        if consumables_used:
            for item in consumables_used:
                usage = await ConsumableService.record_usage(
                    db,
                    consumable_id=item["consumable_id"],
                    quantity=item["quantity_used"],
                    job_id=job.id,
                    resource_id=job.resource_id
                )
                material_cost += usage.cost

        job.material_cost = material_cost

        # Calculate machine time cost
        if job.resource and job.actual_print_time_minutes:
            hours = Decimal(job.actual_print_time_minutes) / Decimal(60)
            job.machine_time_cost = job.resource.hourly_cost * hours

        job.actual_cost = job.material_cost + job.machine_time_cost

        # Update resource status
        if job.resource:
            job.resource.status = ResourceStatus.available

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def mark_ready_for_pickup(
        db: AsyncSession,
        job: MakerspaceJob
    ) -> MakerspaceJob:
        """Mark a job as ready for pickup."""
        if job.status != JobStatus.completed:
            raise ValueError(f"Cannot mark job as ready in {job.status} status")

        job.status = JobStatus.ready_pickup
        job.ready_for_pickup_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def mark_picked_up(
        db: AsyncSession,
        job: MakerspaceJob,
        picked_up_by_id: int | None = None
    ) -> MakerspaceJob:
        """Mark a job as picked up."""
        if job.status != JobStatus.ready_pickup:
            raise ValueError(f"Cannot mark as picked up: job is in {job.status} status")

        job.status = JobStatus.picked_up
        job.picked_up_at = datetime.now(timezone.utc)
        job.picked_up_by_id = picked_up_by_id

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def fail_job(
        db: AsyncSession,
        job: MakerspaceJob,
        failure_reason: str
    ) -> MakerspaceJob:
        """Mark a job as failed."""
        if job.status != JobStatus.in_progress:
            raise ValueError(f"Cannot fail job in {job.status} status")

        job.status = JobStatus.failed
        job.failed_at = datetime.now(timezone.utc)
        job.failure_reason = failure_reason

        # Update resource status
        if job.resource:
            job.resource.status = ResourceStatus.available

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def cancel_job(
        db: AsyncSession,
        job: MakerspaceJob,
        reason: str | None = None
    ) -> MakerspaceJob:
        """Cancel a job."""
        if job.status in [JobStatus.completed, JobStatus.picked_up, JobStatus.cancelled]:
            raise ValueError(f"Cannot cancel job in {job.status} status")

        job.status = JobStatus.cancelled
        if reason:
            job.staff_notes = (job.staff_notes or "") + f"\nCancelled: {reason}"

        # Update resource status if was in progress
        if job.resource and job.resource.status == ResourceStatus.in_use:
            job.resource.status = ResourceStatus.available

        await db.commit()
        await db.refresh(job)
        return job

    @staticmethod
    async def reorder_queue(
        db: AsyncSession,
        job_ids: list[int]
    ) -> list[MakerspaceJob]:
        """Reorder the job queue."""
        jobs = []
        for position, job_id in enumerate(job_ids, start=1):
            result = await db.execute(
                select(MakerspaceJob).where(MakerspaceJob.id == job_id)
            )
            job = result.scalar_one_or_none()
            if job and job.status in [JobStatus.approved, JobStatus.queued]:
                job.queue_position = position
                jobs.append(job)

        await db.commit()
        return jobs


# =============================================================================
# Consumable Service
# =============================================================================

class ConsumableService:
    """Service for managing consumable inventory."""

    @staticmethod
    async def get_all(
        db: AsyncSession,
        *,
        category: str | None = None,
        material_type: str | None = None,
        is_active: bool = True,
        low_stock_only: bool = False,
        page: int = 1,
        per_page: int = 20
    ) -> tuple[list[ConsumableItem], int]:
        """Get all consumables with filtering."""
        query = select(ConsumableItem)
        count_query = select(func.count(ConsumableItem.id))

        if is_active is not None:
            query = query.where(ConsumableItem.is_active == is_active)
            count_query = count_query.where(ConsumableItem.is_active == is_active)

        if category:
            query = query.where(ConsumableItem.category == category)
            count_query = count_query.where(ConsumableItem.category == category)

        if material_type:
            query = query.where(ConsumableItem.material_type == material_type)
            count_query = count_query.where(ConsumableItem.material_type == material_type)

        if low_stock_only:
            query = query.where(
                ConsumableItem.quantity_in_stock <= ConsumableItem.reorder_threshold
            )
            count_query = count_query.where(
                ConsumableItem.quantity_in_stock <= ConsumableItem.reorder_threshold
            )

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page).order_by(ConsumableItem.name)

        result = await db.execute(query)
        consumables = list(result.scalars().all())

        return consumables, total

    @staticmethod
    async def get_by_id(
        db: AsyncSession,
        consumable_id: int
    ) -> ConsumableItem | None:
        """Get a consumable by ID."""
        result = await db.execute(
            select(ConsumableItem).where(ConsumableItem.id == consumable_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        data: dict
    ) -> ConsumableItem:
        """Create a new consumable."""
        consumable = ConsumableItem(**data)
        db.add(consumable)
        await db.commit()
        await db.refresh(consumable)
        return consumable

    @staticmethod
    async def update(
        db: AsyncSession,
        consumable: ConsumableItem,
        data: dict
    ) -> ConsumableItem:
        """Update a consumable."""
        for key, value in data.items():
            if value is not None:
                setattr(consumable, key, value)
        await db.commit()
        await db.refresh(consumable)
        return consumable

    @staticmethod
    async def adjust_stock(
        db: AsyncSession,
        consumable: ConsumableItem,
        quantity: Decimal,
        reason: str
    ) -> ConsumableItem:
        """Adjust stock level (positive = add, negative = subtract)."""
        new_quantity = consumable.quantity_in_stock + quantity
        if new_quantity < 0:
            raise ValueError("Stock cannot be negative")

        consumable.quantity_in_stock = new_quantity
        await db.commit()
        await db.refresh(consumable)

        logger.info(
            f"Stock adjusted for {consumable.name}: {quantity} ({reason}). "
            f"New quantity: {new_quantity}"
        )
        return consumable

    @staticmethod
    async def record_usage(
        db: AsyncSession,
        consumable_id: int,
        quantity: Decimal,
        job_id: int | None = None,
        reservation_id: int | None = None,
        resource_id: int | None = None,
        recorded_by_id: int | None = None
    ) -> ConsumableUsage:
        """Record consumable usage and update inventory."""
        consumable = await ConsumableService.get_by_id(db, consumable_id)
        if not consumable:
            raise ValueError("Consumable not found")

        if quantity > consumable.quantity_in_stock:
            raise ValueError("Insufficient stock")

        # Calculate cost
        cost = quantity * consumable.price_per_unit

        # Create usage record
        usage = ConsumableUsage(
            consumable_id=consumable_id,
            job_id=job_id,
            reservation_id=reservation_id,
            resource_id=resource_id,
            quantity_used=quantity,
            cost=cost,
            recorded_by_id=recorded_by_id
        )
        db.add(usage)

        # Update stock
        consumable.quantity_in_stock -= quantity

        await db.commit()
        await db.refresh(usage)
        return usage

    @staticmethod
    async def get_low_stock_items(
        db: AsyncSession
    ) -> list[ConsumableItem]:
        """Get all items at or below reorder threshold."""
        result = await db.execute(
            select(ConsumableItem)
            .where(ConsumableItem.is_active == True)
            .where(ConsumableItem.quantity_in_stock <= ConsumableItem.reorder_threshold)
            .order_by(ConsumableItem.quantity_in_stock)
        )
        return list(result.scalars().all())


# =============================================================================
# Safety Incident Service
# =============================================================================

class SafetyIncidentService:
    """Service for managing safety incidents."""

    @staticmethod
    def _generate_incident_number() -> str:
        """Generate a unique incident number."""
        return f"INC-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"

    @staticmethod
    async def get_incidents(
        db: AsyncSession,
        *,
        resource_id: int | None = None,
        severity: IncidentSeverity | None = None,
        is_resolved: bool | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
        page: int = 1,
        per_page: int = 20
    ) -> tuple[list[SafetyIncident], int]:
        """Get incidents with filtering."""
        query = select(SafetyIncident)
        count_query = select(func.count(SafetyIncident.id))

        if resource_id:
            query = query.where(SafetyIncident.resource_id == resource_id)
            count_query = count_query.where(SafetyIncident.resource_id == resource_id)

        if severity:
            query = query.where(SafetyIncident.severity == severity)
            count_query = count_query.where(SafetyIncident.severity == severity)

        if is_resolved is not None:
            query = query.where(SafetyIncident.is_resolved == is_resolved)
            count_query = count_query.where(SafetyIncident.is_resolved == is_resolved)

        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
            query = query.where(SafetyIncident.incident_date >= start_dt)
            count_query = count_query.where(SafetyIncident.incident_date >= start_dt)

        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)
            query = query.where(SafetyIncident.incident_date <= end_dt)
            count_query = count_query.where(SafetyIncident.incident_date <= end_dt)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = (
            query
            .options(selectinload(SafetyIncident.resource))
            .offset(offset)
            .limit(per_page)
            .order_by(SafetyIncident.incident_date.desc())
        )

        result = await db.execute(query)
        incidents = list(result.scalars().all())

        return incidents, total

    @staticmethod
    async def get_by_id(
        db: AsyncSession,
        incident_id: int
    ) -> SafetyIncident | None:
        """Get an incident by ID."""
        result = await db.execute(
            select(SafetyIncident)
            .options(selectinload(SafetyIncident.resource))
            .where(SafetyIncident.id == incident_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        reported_by_id: int,
        data: dict
    ) -> SafetyIncident:
        """Create a new safety incident report."""
        incident = SafetyIncident(
            incident_number=SafetyIncidentService._generate_incident_number(),
            reported_by_id=reported_by_id,
            **data
        )
        db.add(incident)
        await db.commit()
        await db.refresh(incident)

        logger.warning(
            f"Safety incident reported: {incident.incident_number} - "
            f"Severity: {incident.severity}, Resource: {incident.resource_id}"
        )
        return incident

    @staticmethod
    async def update(
        db: AsyncSession,
        incident: SafetyIncident,
        data: dict
    ) -> SafetyIncident:
        """Update an incident."""
        for key, value in data.items():
            if value is not None:
                setattr(incident, key, value)
        await db.commit()
        await db.refresh(incident)
        return incident

    @staticmethod
    async def resolve(
        db: AsyncSession,
        incident: SafetyIncident,
        resolved_by_id: int,
        notes: str | None = None
    ) -> SafetyIncident:
        """Mark an incident as resolved."""
        incident.is_resolved = True
        incident.resolved_at = datetime.now(timezone.utc)
        incident.resolved_by_id = resolved_by_id
        if notes:
            incident.follow_up_notes = (incident.follow_up_notes or "") + f"\nResolution: {notes}"

        await db.commit()
        await db.refresh(incident)
        return incident


# =============================================================================
# Maintenance Service
# =============================================================================

class MaintenanceService:
    """Service for managing equipment maintenance."""

    @staticmethod
    async def get_maintenance_records(
        db: AsyncSession,
        *,
        resource_id: int | None = None,
        maintenance_type: MaintenanceType | None = None,
        status: MaintenanceStatus | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
        page: int = 1,
        per_page: int = 20
    ) -> tuple[list[MakerspaceEquipmentMaintenance], int]:
        """Get maintenance records with filtering."""
        query = select(MakerspaceEquipmentMaintenance)
        count_query = select(func.count(MakerspaceEquipmentMaintenance.id))

        if resource_id:
            query = query.where(MakerspaceEquipmentMaintenance.resource_id == resource_id)
            count_query = count_query.where(MakerspaceEquipmentMaintenance.resource_id == resource_id)

        if maintenance_type:
            query = query.where(MakerspaceEquipmentMaintenance.maintenance_type == maintenance_type)
            count_query = count_query.where(MakerspaceEquipmentMaintenance.maintenance_type == maintenance_type)

        if status:
            query = query.where(MakerspaceEquipmentMaintenance.status == status)
            count_query = count_query.where(MakerspaceEquipmentMaintenance.status == status)

        if start_date:
            query = query.where(MakerspaceEquipmentMaintenance.scheduled_date >= start_date)
            count_query = count_query.where(MakerspaceEquipmentMaintenance.scheduled_date >= start_date)

        if end_date:
            query = query.where(MakerspaceEquipmentMaintenance.scheduled_date <= end_date)
            count_query = count_query.where(MakerspaceEquipmentMaintenance.scheduled_date <= end_date)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = (
            query
            .options(selectinload(MakerspaceEquipmentMaintenance.resource))
            .offset(offset)
            .limit(per_page)
            .order_by(MakerspaceEquipmentMaintenance.scheduled_date)
        )

        result = await db.execute(query)
        records = list(result.scalars().all())

        return records, total

    @staticmethod
    async def get_by_id(
        db: AsyncSession,
        maintenance_id: int
    ) -> MakerspaceEquipmentMaintenance | None:
        """Get a maintenance record by ID."""
        result = await db.execute(
            select(MakerspaceEquipmentMaintenance)
            .options(selectinload(MakerspaceEquipmentMaintenance.resource))
            .where(MakerspaceEquipmentMaintenance.id == maintenance_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def schedule(
        db: AsyncSession,
        scheduled_by_id: int,
        data: dict
    ) -> MakerspaceEquipmentMaintenance:
        """Schedule a maintenance task."""
        maintenance = MakerspaceEquipmentMaintenance(
            scheduled_by_id=scheduled_by_id,
            status=MaintenanceStatus.scheduled,
            **data
        )
        db.add(maintenance)
        await db.commit()
        await db.refresh(maintenance)
        return maintenance

    @staticmethod
    async def start(
        db: AsyncSession,
        maintenance: MakerspaceEquipmentMaintenance,
        performed_by_id: int
    ) -> MakerspaceEquipmentMaintenance:
        """Start a maintenance task."""
        if maintenance.status not in [MaintenanceStatus.scheduled, MaintenanceStatus.overdue]:
            raise ValueError(f"Cannot start maintenance in {maintenance.status} status")

        maintenance.status = MaintenanceStatus.in_progress
        maintenance.started_at = datetime.now(timezone.utc)
        maintenance.performed_by_id = performed_by_id

        # Update resource status
        resource = await MakerspaceResourceService.get_by_id(db, maintenance.resource_id)
        if resource:
            resource.status = ResourceStatus.maintenance

        await db.commit()
        await db.refresh(maintenance)
        return maintenance

    @staticmethod
    async def complete(
        db: AsyncSession,
        maintenance: MakerspaceEquipmentMaintenance,
        findings: str | None = None,
        parts_replaced: str | None = None,
        parts_cost: Decimal = Decimal("0.00"),
        labor_hours: Decimal = Decimal("0.00"),
        next_maintenance_date: date | None = None,
        notes: str | None = None
    ) -> MakerspaceEquipmentMaintenance:
        """Complete a maintenance task."""
        if maintenance.status != MaintenanceStatus.in_progress:
            raise ValueError(f"Cannot complete maintenance in {maintenance.status} status")

        maintenance.status = MaintenanceStatus.completed
        maintenance.completed_at = datetime.now(timezone.utc)
        maintenance.findings = findings
        maintenance.parts_replaced = parts_replaced
        maintenance.parts_cost = parts_cost
        maintenance.labor_hours = labor_hours
        maintenance.notes = notes

        # Update resource
        resource = await MakerspaceResourceService.get_by_id(db, maintenance.resource_id)
        if resource:
            resource.status = ResourceStatus.available
            resource.last_maintenance_date = date.today()

            if next_maintenance_date:
                resource.next_maintenance_date = next_maintenance_date
                maintenance.next_maintenance_date = next_maintenance_date
            elif resource.maintenance_interval_days:
                resource.next_maintenance_date = date.today() + timedelta(
                    days=resource.maintenance_interval_days
                )

        await db.commit()
        await db.refresh(maintenance)
        return maintenance

    @staticmethod
    async def get_overdue(
        db: AsyncSession
    ) -> list[MakerspaceEquipmentMaintenance]:
        """Get all overdue maintenance tasks."""
        today = date.today()
        result = await db.execute(
            select(MakerspaceEquipmentMaintenance)
            .options(selectinload(MakerspaceEquipmentMaintenance.resource))
            .where(MakerspaceEquipmentMaintenance.status == MaintenanceStatus.scheduled)
            .where(MakerspaceEquipmentMaintenance.scheduled_date < today)
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_upcoming(
        db: AsyncSession,
        days: int = 7
    ) -> list[MakerspaceEquipmentMaintenance]:
        """Get maintenance tasks scheduled within the next N days."""
        today = date.today()
        deadline = today + timedelta(days=days)
        result = await db.execute(
            select(MakerspaceEquipmentMaintenance)
            .options(selectinload(MakerspaceEquipmentMaintenance.resource))
            .where(MakerspaceEquipmentMaintenance.status == MaintenanceStatus.scheduled)
            .where(MakerspaceEquipmentMaintenance.scheduled_date >= today)
            .where(MakerspaceEquipmentMaintenance.scheduled_date <= deadline)
            .order_by(MakerspaceEquipmentMaintenance.scheduled_date)
        )
        return list(result.scalars().all())


# =============================================================================
# Payment Service
# =============================================================================

class MakerspacePaymentService:
    """Service for managing makerspace payments."""

    @staticmethod
    def _generate_receipt_number() -> str:
        """Generate a unique receipt number."""
        return f"MS-{datetime.now().strftime('%Y%m%d%H%M%S')}-{secrets.token_hex(2).upper()}"

    @staticmethod
    async def create_payment(
        db: AsyncSession,
        user_id: int,
        amount: Decimal,
        payment_method: str,
        processed_by_id: int | None = None,
        reservation_id: int | None = None,
        job_id: int | None = None,
        machine_time_fee: Decimal = Decimal("0.00"),
        consumables_fee: Decimal = Decimal("0.00"),
        setup_fee: Decimal = Decimal("0.00"),
        payment_reference: str | None = None,
        notes: str | None = None
    ) -> MakerspacePayment:
        """Create a payment record."""
        payment = MakerspacePayment(
            user_id=user_id,
            amount=amount,
            payment_method=payment_method,
            status=PaymentStatus.paid,
            receipt_number=MakerspacePaymentService._generate_receipt_number(),
            machine_time_fee=machine_time_fee,
            consumables_fee=consumables_fee,
            setup_fee=setup_fee,
            payment_reference=payment_reference,
            processed_by_id=processed_by_id,
            notes=notes
        )
        db.add(payment)
        await db.flush()

        # Link to reservation or job
        if reservation_id:
            result = await db.execute(
                select(MakerspaceReservation)
                .where(MakerspaceReservation.id == reservation_id)
            )
            reservation = result.scalar_one_or_none()
            if reservation:
                reservation.payment_id = payment.id
                reservation.payment_status = PaymentStatus.paid

        if job_id:
            result = await db.execute(
                select(MakerspaceJob).where(MakerspaceJob.id == job_id)
            )
            job = result.scalar_one_or_none()
            if job:
                job.payment_id = payment.id
                job.payment_status = PaymentStatus.paid

        await db.commit()
        await db.refresh(payment)
        return payment

    @staticmethod
    async def refund(
        db: AsyncSession,
        payment: MakerspacePayment,
        amount: Decimal,
        reason: str,
        processed_by_id: int | None = None
    ) -> MakerspacePayment:
        """Process a refund."""
        if amount > payment.amount - payment.refund_amount:
            raise ValueError("Refund amount exceeds available balance")

        payment.refund_amount += amount
        payment.refunded_at = datetime.now(timezone.utc)
        payment.refund_reason = reason

        if payment.refund_amount >= payment.amount:
            payment.status = PaymentStatus.refunded

        await db.commit()
        await db.refresh(payment)
        return payment

    @staticmethod
    async def calculate_cost(
        db: AsyncSession,
        resource_id: int,
        duration_hours: Decimal,
        consumables: list[dict] | None = None
    ) -> dict:
        """Calculate the cost for using a resource."""
        resource = await MakerspaceResourceService.get_by_id(db, resource_id)
        if not resource:
            raise ValueError("Resource not found")

        machine_time_cost = resource.hourly_cost * duration_hours
        setup_fee = resource.setup_fee
        consumables_cost = Decimal("0.00")
        breakdown = []

        breakdown.append({
            "item": f"Machine time ({duration_hours}h @ ${resource.hourly_cost}/hr)",
            "cost": machine_time_cost
        })

        if setup_fee > 0:
            breakdown.append({
                "item": "Setup fee",
                "cost": setup_fee
            })

        if consumables:
            for item in consumables:
                consumable = await ConsumableService.get_by_id(db, item["consumable_id"])
                if consumable:
                    item_cost = consumable.price_per_unit * item["quantity_used"]
                    consumables_cost += item_cost
                    breakdown.append({
                        "item": f"{consumable.name} ({item['quantity_used']} {consumable.unit.value})",
                        "cost": item_cost
                    })

        total_cost = machine_time_cost + setup_fee + consumables_cost

        return {
            "machine_time_hours": duration_hours,
            "machine_time_cost": machine_time_cost,
            "consumables_cost": consumables_cost,
            "setup_fee": setup_fee,
            "total_cost": total_cost,
            "breakdown": breakdown
        }


# =============================================================================
# Reports Service
# =============================================================================

class MakerspaceReportsService:
    """Service for generating makerspace reports."""

    @staticmethod
    async def get_resource_utilization(
        db: AsyncSession,
        start_date: date,
        end_date: date,
        resource_id: int | None = None
    ) -> list[dict]:
        """Get resource utilization report."""
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        # Get all resources
        resource_query = select(MakerspaceResource).where(MakerspaceResource.is_active == True)
        if resource_id:
            resource_query = resource_query.where(MakerspaceResource.id == resource_id)

        resources_result = await db.execute(resource_query)
        resources = resources_result.scalars().all()

        reports = []
        for resource in resources:
            # Get completed reservations for this resource
            reservations_result = await db.execute(
                select(MakerspaceReservation)
                .where(MakerspaceReservation.resource_id == resource.id)
                .where(MakerspaceReservation.status == ReservationStatus.completed)
                .where(MakerspaceReservation.start_time >= start_dt)
                .where(MakerspaceReservation.end_time <= end_dt)
            )
            reservations = reservations_result.scalars().all()

            total_hours_reserved = sum(
                Decimal((r.end_time - r.start_time).total_seconds()) / Decimal(3600)
                for r in reservations
            )

            total_hours_used = sum(
                Decimal((r.checked_out_at - r.checked_in_at).total_seconds()) / Decimal(3600)
                for r in reservations
                if r.checked_in_at and r.checked_out_at
            )

            total_revenue = sum(
                r.actual_cost or r.estimated_cost
                for r in reservations
            )

            # Calculate available hours in period
            total_days = (end_date - start_date).days + 1
            available_days = sum(
                1 for i in range(total_days)
                if (start_date + timedelta(days=i)).weekday() in (resource.available_days or [])
            )

            available_from = datetime.strptime(resource.available_from, "%H:%M")
            available_until = datetime.strptime(resource.available_until, "%H:%M")
            daily_hours = (available_until - available_from).seconds / 3600
            total_available_hours = Decimal(available_days * daily_hours)

            utilization = (
                (total_hours_used / total_available_hours * 100)
                if total_available_hours > 0
                else Decimal("0.00")
            )

            reports.append({
                "resource_id": resource.id,
                "resource_name": resource.name,
                "resource_type": resource.resource_type.value,
                "total_reservations": len(reservations),
                "total_hours_reserved": round(total_hours_reserved, 2),
                "total_hours_used": round(total_hours_used, 2),
                "utilization_percentage": round(utilization, 2),
                "total_revenue": round(total_revenue, 2),
                "period_start": start_date.isoformat(),
                "period_end": end_date.isoformat()
            })

        return reports

    @staticmethod
    async def get_revenue_report(
        db: AsyncSession,
        start_date: date,
        end_date: date
    ) -> dict:
        """Get revenue report for the period."""
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        # Get all payments in period
        payments_result = await db.execute(
            select(MakerspacePayment)
            .where(MakerspacePayment.status == PaymentStatus.paid)
            .where(MakerspacePayment.created_at >= start_dt)
            .where(MakerspacePayment.created_at <= end_dt)
        )
        payments = payments_result.scalars().all()

        total_revenue = sum(p.amount - p.refund_amount for p in payments)
        machine_time_revenue = sum(p.machine_time_fee for p in payments)
        consumables_revenue = sum(p.consumables_fee for p in payments)
        setup_fees_revenue = sum(p.setup_fee for p in payments)

        # Get completed reservations grouped by resource type
        reservations_result = await db.execute(
            select(MakerspaceReservation)
            .options(selectinload(MakerspaceReservation.resource))
            .where(MakerspaceReservation.status == ReservationStatus.completed)
            .where(MakerspaceReservation.start_time >= start_dt)
            .where(MakerspaceReservation.end_time <= end_dt)
        )
        reservations = reservations_result.scalars().all()

        by_resource_type: dict[str, Decimal] = {}
        for r in reservations:
            if r.resource:
                rtype = r.resource.resource_type.value
                by_resource_type[rtype] = by_resource_type.get(rtype, Decimal("0.00")) + (
                    r.actual_cost or r.estimated_cost
                )

        # Get revenue by individual resource
        by_resource: list[dict] = []
        resource_revenues: dict[int, Decimal] = {}
        for r in reservations:
            if r.resource:
                resource_revenues[r.resource.id] = resource_revenues.get(
                    r.resource.id, Decimal("0.00")
                ) + (r.actual_cost or r.estimated_cost)

        for resource_id, revenue in resource_revenues.items():
            resource_result = await db.execute(
                select(MakerspaceResource).where(MakerspaceResource.id == resource_id)
            )
            resource = resource_result.scalar_one_or_none()
            if resource:
                by_resource.append({
                    "resource_id": resource.id,
                    "name": resource.name,
                    "type": resource.resource_type.value,
                    "revenue": round(revenue, 2)
                })

        return {
            "period_start": start_date.isoformat(),
            "period_end": end_date.isoformat(),
            "total_revenue": round(total_revenue, 2),
            "machine_time_revenue": round(machine_time_revenue, 2),
            "consumables_revenue": round(consumables_revenue, 2),
            "setup_fees_revenue": round(setup_fees_revenue, 2),
            "certification_fees_revenue": Decimal("0.00"),  # Could be added
            "by_resource_type": {k: round(v, 2) for k, v in by_resource_type.items()},
            "by_resource": sorted(by_resource, key=lambda x: x["revenue"], reverse=True)
        }

    @staticmethod
    async def get_popular_equipment(
        db: AsyncSession,
        start_date: date,
        end_date: date,
        limit: int = 10
    ) -> list[dict]:
        """Get most popular equipment by usage."""
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        # Aggregate reservations by resource
        result = await db.execute(
            select(
                MakerspaceReservation.resource_id,
                func.count(MakerspaceReservation.id).label("reservation_count"),
                func.sum(
                    func.extract(
                        "epoch",
                        MakerspaceReservation.end_time - MakerspaceReservation.start_time
                    ) / 3600
                ).label("total_hours"),
                func.sum(
                    func.coalesce(
                        MakerspaceReservation.actual_cost,
                        MakerspaceReservation.estimated_cost
                    )
                ).label("total_revenue")
            )
            .where(MakerspaceReservation.status == ReservationStatus.completed)
            .where(MakerspaceReservation.start_time >= start_dt)
            .where(MakerspaceReservation.end_time <= end_dt)
            .group_by(MakerspaceReservation.resource_id)
            .order_by(func.count(MakerspaceReservation.id).desc())
            .limit(limit)
        )

        rows = result.all()
        items = []

        for row in rows:
            resource = await MakerspaceResourceService.get_by_id(db, row.resource_id)
            if resource:
                items.append({
                    "resource_id": resource.id,
                    "name": resource.name,
                    "type": resource.resource_type.value,
                    "reservation_count": row.reservation_count,
                    "hours_used": round(float(row.total_hours or 0), 2),
                    "revenue": round(float(row.total_revenue or 0), 2)
                })

        return items

    @staticmethod
    async def get_incident_summary(
        db: AsyncSession,
        start_date: date,
        end_date: date
    ) -> dict:
        """Get safety incident summary."""
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        # Get all incidents in period
        incidents_result = await db.execute(
            select(SafetyIncident)
            .options(selectinload(SafetyIncident.resource))
            .where(SafetyIncident.incident_date >= start_dt)
            .where(SafetyIncident.incident_date <= end_dt)
        )
        incidents = incidents_result.scalars().all()

        by_severity = {s.value: 0 for s in IncidentSeverity}
        for incident in incidents:
            by_severity[incident.severity.value] += 1

        by_resource: dict[int, dict] = {}
        for incident in incidents:
            if incident.resource_id:
                if incident.resource_id not in by_resource:
                    by_resource[incident.resource_id] = {
                        "resource_id": incident.resource_id,
                        "name": incident.resource.name if incident.resource else "Unknown",
                        "count": 0
                    }
                by_resource[incident.resource_id]["count"] += 1

        unresolved_count = sum(1 for i in incidents if not i.is_resolved)

        return {
            "period_start": start_date.isoformat(),
            "period_end": end_date.isoformat(),
            "total_incidents": len(incidents),
            "by_severity": by_severity,
            "by_resource": list(by_resource.values()),
            "unresolved_count": unresolved_count
        }
