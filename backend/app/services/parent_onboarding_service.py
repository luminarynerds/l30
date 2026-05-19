# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Parent Onboarding Service - Business Logic

Provides services for:
- Session scheduling and management
- Care coordinator assignment and check-in tracking
- Childcare capacity management
- Connection group membership
- Service enrollment facilitation
- Home visit scheduling
- Dashboard metrics
"""
import logging
from datetime import date, datetime, timezone
from typing import Optional

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.parent_onboarding import (
    CareAssignmentStatus, CareCoordinatorAssignment, CareCoordinatorCheckIn,
    ChildcareRegistration, ChildcareRegistrationStatus, ChildcareSession,
    ChildcareSessionStatus, EnrollmentFacilitationStatus, GroupMemberStatus,
    HomeVisitStatus, ParentConnectionGroup, ParentConnectionGroupMember,
    ParentHomeVisit, ParentOnboardingSession, ParentOnboardingStatus,
    ParentResourceGuideItem, ParentResourceGuideSection,
    ServiceEnrollmentFacilitation,
)

logger = logging.getLogger(__name__)


class ParentOnboardingSessionService:
    """Service for managing parent onboarding sessions."""

    @staticmethod
    async def create_session(
        db: AsyncSession, data: dict
    ) -> ParentOnboardingSession:
        """Create a new onboarding session."""
        session = ParentOnboardingSession(**data)
        db.add(session)
        await db.flush()
        await db.refresh(session)
        logger.info("Created parent onboarding session %s for patron %s", session.id, data.get("patron_id"))
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int) -> Optional[ParentOnboardingSession]:
        """Get a session by ID."""
        result = await db.execute(
            select(ParentOnboardingSession)
            .where(ParentOnboardingSession.id == session_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_sessions(
        db: AsyncSession,
        *,
        status: Optional[ParentOnboardingStatus] = None,
        branch_id: Optional[int] = None,
        staff_id: Optional[int] = None,
        patron_id: Optional[int] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ParentOnboardingSession], int]:
        """List sessions with filters."""
        query = select(ParentOnboardingSession)
        count_query = select(func.count(ParentOnboardingSession.id))

        if status:
            query = query.where(ParentOnboardingSession.status == status)
            count_query = count_query.where(ParentOnboardingSession.status == status)
        if branch_id:
            query = query.where(ParentOnboardingSession.branch_id == branch_id)
            count_query = count_query.where(ParentOnboardingSession.branch_id == branch_id)
        if staff_id:
            query = query.where(ParentOnboardingSession.staff_id == staff_id)
            count_query = count_query.where(ParentOnboardingSession.staff_id == staff_id)
        if patron_id:
            query = query.where(ParentOnboardingSession.patron_id == patron_id)
            count_query = count_query.where(ParentOnboardingSession.patron_id == patron_id)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ParentOnboardingSession.scheduled_at.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.scalars().all()), total

    @staticmethod
    async def complete_session(
        db: AsyncSession, session: ParentOnboardingSession, data: dict
    ) -> ParentOnboardingSession:
        """Mark a session as completed with outcomes."""
        session.status = ParentOnboardingStatus.completed
        session.completed_at = datetime.now(timezone.utc)
        for key, value in data.items():
            if hasattr(session, key):
                setattr(session, key, value)
        await db.flush()
        await db.refresh(session)
        logger.info("Completed parent onboarding session %s", session.id)
        return session


class CareCoordinatorService:
    """Service for care coordinator assignments and check-ins."""

    @staticmethod
    async def create_assignment(
        db: AsyncSession, data: dict
    ) -> CareCoordinatorAssignment:
        """Create a new care coordinator assignment."""
        assignment = CareCoordinatorAssignment(**data)
        db.add(assignment)
        await db.flush()
        await db.refresh(assignment)
        logger.info("Created care assignment %s for patron %s", assignment.id, data.get("patron_id"))
        return assignment

    @staticmethod
    async def get_assignment(db: AsyncSession, assignment_id: int) -> Optional[CareCoordinatorAssignment]:
        """Get an assignment by ID."""
        result = await db.execute(
            select(CareCoordinatorAssignment)
            .options(selectinload(CareCoordinatorAssignment.check_ins))
            .where(CareCoordinatorAssignment.id == assignment_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_assignments(
        db: AsyncSession,
        *,
        status: Optional[CareAssignmentStatus] = None,
        coordinator_id: Optional[int] = None,
        patron_id: Optional[int] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[CareCoordinatorAssignment], int]:
        """List assignments with filters."""
        query = select(CareCoordinatorAssignment)
        count_query = select(func.count(CareCoordinatorAssignment.id))

        if status:
            query = query.where(CareCoordinatorAssignment.status == status)
            count_query = count_query.where(CareCoordinatorAssignment.status == status)
        if coordinator_id:
            query = query.where(CareCoordinatorAssignment.coordinator_id == coordinator_id)
            count_query = count_query.where(CareCoordinatorAssignment.coordinator_id == coordinator_id)
        if patron_id:
            query = query.where(CareCoordinatorAssignment.patron_id == patron_id)
            count_query = count_query.where(CareCoordinatorAssignment.patron_id == patron_id)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(CareCoordinatorAssignment.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.scalars().all()), total

    @staticmethod
    async def create_check_in(
        db: AsyncSession, assignment_id: int, data: dict
    ) -> CareCoordinatorCheckIn:
        """Log a check-in for an assignment."""
        check_in = CareCoordinatorCheckIn(assignment_id=assignment_id, **data)
        db.add(check_in)
        await db.flush()
        await db.refresh(check_in)
        logger.info("Created check-in %s for assignment %s", check_in.id, assignment_id)
        return check_in

    @staticmethod
    async def get_overdue_check_ins(
        db: AsyncSession,
    ) -> list[CareCoordinatorAssignment]:
        """Get assignments with overdue check-ins."""
        today = date.today()
        result = await db.execute(
            select(CareCoordinatorAssignment)
            .where(
                CareCoordinatorAssignment.status == CareAssignmentStatus.active,
            )
            .options(selectinload(CareCoordinatorAssignment.check_ins))
        )
        assignments = result.scalars().all()

        overdue = []
        for assignment in assignments:
            if not assignment.check_ins:
                overdue.append(assignment)
                continue
            last_check_in = max(assignment.check_ins, key=lambda c: c.scheduled_date)
            if last_check_in.next_check_in_date and last_check_in.next_check_in_date < today:
                overdue.append(assignment)

        return overdue


class ChildcareService:
    """Service for emergency childcare management."""

    @staticmethod
    async def create_session(
        db: AsyncSession, data: dict
    ) -> ChildcareSession:
        """Create a new childcare session."""
        session = ChildcareSession(**data)
        db.add(session)
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int) -> Optional[ChildcareSession]:
        """Get a childcare session by ID."""
        result = await db.execute(
            select(ChildcareSession)
            .options(selectinload(ChildcareSession.registrations))
            .where(ChildcareSession.id == session_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_sessions(
        db: AsyncSession,
        *,
        branch_id: Optional[int] = None,
        from_date: Optional[date] = None,
        status: Optional[ChildcareSessionStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ChildcareSession], int]:
        """List childcare sessions."""
        query = select(ChildcareSession).options(selectinload(ChildcareSession.registrations))
        count_query = select(func.count(ChildcareSession.id))

        if branch_id:
            query = query.where(ChildcareSession.branch_id == branch_id)
            count_query = count_query.where(ChildcareSession.branch_id == branch_id)
        if from_date:
            query = query.where(ChildcareSession.date >= from_date)
            count_query = count_query.where(ChildcareSession.date >= from_date)
        if status:
            query = query.where(ChildcareSession.status == status)
            count_query = count_query.where(ChildcareSession.status == status)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ChildcareSession.date, ChildcareSession.start_time).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.unique().scalars().all()), total

    @staticmethod
    async def register_child(
        db: AsyncSession, session_id: int, patron_id: int, data: dict
    ) -> ChildcareRegistration:
        """Register a child for a childcare session."""
        # Check capacity
        session = await ChildcareService.get_session(db, session_id)
        if not session:
            raise ValueError("Childcare session not found")
        if session.status != ChildcareSessionStatus.available:
            raise ValueError("Childcare session is not available")

        active_count = sum(
            1 for r in session.registrations
            if r.status in (ChildcareRegistrationStatus.registered, ChildcareRegistrationStatus.checked_in)
        )
        if active_count >= session.max_children:
            raise ValueError("Childcare session is full")

        registration = ChildcareRegistration(
            session_id=session_id, patron_id=patron_id, **data
        )
        db.add(registration)
        await db.flush()
        await db.refresh(registration)
        logger.info("Registered child for childcare session %s", session_id)
        return registration


class ConnectionGroupService:
    """Service for parent connection groups."""

    @staticmethod
    async def create_group(
        db: AsyncSession, data: dict
    ) -> ParentConnectionGroup:
        """Create a new connection group."""
        group = ParentConnectionGroup(**data)
        db.add(group)
        await db.flush()
        await db.refresh(group)
        return group

    @staticmethod
    async def get_group(db: AsyncSession, group_id: int) -> Optional[ParentConnectionGroup]:
        """Get a connection group by ID."""
        result = await db.execute(
            select(ParentConnectionGroup)
            .options(selectinload(ParentConnectionGroup.members))
            .where(ParentConnectionGroup.id == group_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_groups(
        db: AsyncSession,
        *,
        branch_id: Optional[int] = None,
        group_type: Optional[str] = None,
        active_only: bool = True,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ParentConnectionGroup], int]:
        """List connection groups."""
        query = select(ParentConnectionGroup).options(selectinload(ParentConnectionGroup.members))
        count_query = select(func.count(ParentConnectionGroup.id))

        if branch_id:
            query = query.where(ParentConnectionGroup.branch_id == branch_id)
            count_query = count_query.where(ParentConnectionGroup.branch_id == branch_id)
        if group_type:
            query = query.where(ParentConnectionGroup.group_type == group_type)
            count_query = count_query.where(ParentConnectionGroup.group_type == group_type)
        if active_only:
            query = query.where(ParentConnectionGroup.is_active.is_(True))
            count_query = count_query.where(ParentConnectionGroup.is_active.is_(True))

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ParentConnectionGroup.name).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.unique().scalars().all()), total

    @staticmethod
    async def join_group(
        db: AsyncSession, group_id: int, patron_id: int
    ) -> ParentConnectionGroupMember:
        """Join a connection group."""
        group = await ConnectionGroupService.get_group(db, group_id)
        if not group:
            raise ValueError("Connection group not found")
        if not group.is_active:
            raise ValueError("Connection group is not active")

        active_count = sum(1 for m in group.members if m.status == GroupMemberStatus.active)
        if active_count >= group.max_members:
            # Add to waitlist
            member = ParentConnectionGroupMember(
                group_id=group_id, patron_id=patron_id,
                joined_date=date.today(), status=GroupMemberStatus.waitlisted,
            )
        else:
            member = ParentConnectionGroupMember(
                group_id=group_id, patron_id=patron_id,
                joined_date=date.today(), status=GroupMemberStatus.active,
            )

        db.add(member)
        await db.flush()
        await db.refresh(member)
        logger.info("Patron %s joined connection group %s (status: %s)", patron_id, group_id, member.status)
        return member

    @staticmethod
    async def staff_enroll(
        db: AsyncSession,
        *,
        group_id: int,
        patron_id: int,
        enrolled_by_id: int,
        consent_note: Optional[str] = None,
        capacity_override: bool = False,
        override_justification: Optional[str] = None,
    ) -> dict:
        """Staff-mediated enrollment of a patron into a connection group.

        Returns a plain dict shaped for EnrollMemberResponse (incl. computed
        patron_name + enrolled_by_name). Returning a dict keeps the async
        relationship loads inside this function so the caller (route handler)
        never touches a lazy attribute during Pydantic serialization.

        Caller is responsible for the admin role check when
        capacity_override=True; this method trusts the flag and writes the
        audit columns accordingly.
        """
        from ..models.user import User as _User  # local import; user model

        group = await ConnectionGroupService.get_group(db, group_id)
        if not group:
            raise ValueError("Connection group not found")
        if not group.is_active:
            raise ValueError("Connection group is not active")

        # Already-an-active-member check.
        existing_q = await db.execute(
            select(ParentConnectionGroupMember).where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.patron_id == patron_id,
                ParentConnectionGroupMember.status == GroupMemberStatus.active,
            )
        )
        if existing_q.scalar_one_or_none() is not None:
            raise ValueError("Patron is already an active member of this group")

        # Patron must exist + not be deactivated.
        patron_q = await db.execute(select(_User).where(_User.id == patron_id))
        patron = patron_q.scalar_one_or_none()
        if patron is None:
            raise ValueError("Patron not found")
        if getattr(patron, "is_active", True) is False:
            raise ValueError("Patron account is deactivated")

        # Capacity check. group.members was loaded by get_group via selectinload.
        active_count = sum(
            1 for m in (group.members or []) if m.status == GroupMemberStatus.active
        )
        is_full = active_count >= (group.max_members or 0)

        if is_full and not capacity_override:
            status_val = GroupMemberStatus.waitlisted
            capacity_override_eff = False
        elif is_full and capacity_override:
            status_val = GroupMemberStatus.active
            capacity_override_eff = True
        else:
            status_val = GroupMemberStatus.active
            capacity_override_eff = False

        member = ParentConnectionGroupMember(
            group_id=group_id,
            patron_id=patron_id,
            joined_date=date.today(),
            status=status_val,
            enrolled_by_id=enrolled_by_id,
            enrollment_consent_note=consent_note,
            capacity_override=capacity_override_eff,
            override_justification=override_justification if capacity_override_eff else None,
        )
        db.add(member)
        await db.flush()
        await db.refresh(member)

        # Enroller name lookup (we already know patron's name from above).
        enroller_q = await db.execute(
            select(_User).where(_User.id == enrolled_by_id)
        )
        enroller = enroller_q.scalar_one_or_none()

        def _name(u) -> Optional[str]:
            if u is None:
                return None
            first = getattr(u, "first_name", None) or ""
            last = getattr(u, "last_name", None) or ""
            full = (first + " " + last).strip()
            return full or getattr(u, "email", None)

        logger.info(
            "Staff %s enrolled patron %s in connection group %s (status=%s, override=%s)",
            enrolled_by_id, patron_id, group_id, status_val, capacity_override_eff,
        )
        return {
            "id": member.id,
            "group_id": member.group_id,
            "patron_id": member.patron_id,
            "patron_name": _name(patron),
            "status": member.status,
            "joined_date": member.joined_date,
            "enrolled_by_id": member.enrolled_by_id,
            "enrolled_by_name": _name(enroller),
            "consent_note_recorded": bool(consent_note),
            "capacity_overridden": capacity_override_eff,
        }

    @staticmethod
    async def staff_remove(
        db: AsyncSession,
        *,
        group_id: int,
        patron_id: int,
        removed_by_id: int,
        reason: str,
    ) -> ParentConnectionGroupMember:
        """Staff-mediated removal: marks inactive + writes audit columns."""
        result = await db.execute(
            select(ParentConnectionGroupMember).where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.patron_id == patron_id,
            )
        )
        member = result.scalar_one_or_none()
        if member is None:
            raise ValueError("Member not found")
        member.status = GroupMemberStatus.inactive
        member.left_date = date.today()
        member.removed_by_id = removed_by_id
        member.removal_reason = reason
        await db.flush()
        await db.refresh(member)
        logger.info(
            "Staff %s removed patron %s from connection group %s (reason=%s)",
            removed_by_id, patron_id, group_id, reason,
        )
        return member

    @staticmethod
    async def list_members(
        db: AsyncSession, group_id: int
    ) -> list[dict]:
        """List active + waitlisted members for the drawer.

        Returns plain dicts (with computed patron_name / enrolled_by_name)
        so Pydantic serialization never reaches a lazy relationship.
        """
        from ..models.user import User as _User
        q = (
            select(ParentConnectionGroupMember)
            .where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.status.in_([
                    GroupMemberStatus.active,
                    GroupMemberStatus.waitlisted,
                ]),
            )
            .options(
                selectinload(ParentConnectionGroupMember.patron),
                selectinload(ParentConnectionGroupMember.enrolled_by),
            )
        )
        result = await db.execute(q)
        rows = list(result.scalars().all())

        def _name(u) -> Optional[str]:
            if u is None:
                return None
            first = getattr(u, "first_name", None) or ""
            last = getattr(u, "last_name", None) or ""
            full = (first + " " + last).strip()
            return full or getattr(u, "email", None)

        return [
            {
                "id": m.id,
                "group_id": m.group_id,
                "patron_id": m.patron_id,
                "patron_name": _name(m.patron),
                "status": m.status,
                "joined_date": m.joined_date,
                "left_date": m.left_date,
                "attendance_count": m.attendance_count,
                "enrolled_by_id": m.enrolled_by_id,
                "enrolled_by_name": _name(m.enrolled_by),
                "capacity_override": bool(m.capacity_override),
            }
            for m in rows
        ]


class ServiceEnrollmentService:
    """Service for social service enrollment facilitation."""

    @staticmethod
    async def create_enrollment(
        db: AsyncSession, data: dict
    ) -> ServiceEnrollmentFacilitation:
        """Start a new service enrollment facilitation."""
        enrollment = ServiceEnrollmentFacilitation(**data)
        db.add(enrollment)
        await db.flush()
        await db.refresh(enrollment)
        logger.info("Created service enrollment %s for patron %s", enrollment.id, data.get("patron_id"))
        return enrollment

    @staticmethod
    async def list_enrollments(
        db: AsyncSession,
        *,
        patron_id: Optional[int] = None,
        status: Optional[EnrollmentFacilitationStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ServiceEnrollmentFacilitation], int]:
        """List enrollments."""
        query = select(ServiceEnrollmentFacilitation)
        count_query = select(func.count(ServiceEnrollmentFacilitation.id))

        if patron_id:
            query = query.where(ServiceEnrollmentFacilitation.patron_id == patron_id)
            count_query = count_query.where(ServiceEnrollmentFacilitation.patron_id == patron_id)
        if status:
            query = query.where(ServiceEnrollmentFacilitation.status == status)
            count_query = count_query.where(ServiceEnrollmentFacilitation.status == status)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ServiceEnrollmentFacilitation.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.scalars().all()), total


class HomeVisitService:
    """Service for parent home visits."""

    @staticmethod
    async def create_visit(
        db: AsyncSession, data: dict
    ) -> ParentHomeVisit:
        """Schedule a new home visit."""
        visit = ParentHomeVisit(**data)
        db.add(visit)
        await db.flush()
        await db.refresh(visit)
        logger.info("Created home visit %s for patron %s", visit.id, data.get("patron_id"))
        return visit

    @staticmethod
    async def get_visit(db: AsyncSession, visit_id: int) -> Optional[ParentHomeVisit]:
        """Get a home visit by ID."""
        result = await db.execute(
            select(ParentHomeVisit).where(ParentHomeVisit.id == visit_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_visits(
        db: AsyncSession,
        *,
        patron_id: Optional[int] = None,
        visitor_id: Optional[int] = None,
        status: Optional[HomeVisitStatus] = None,
        from_date: Optional[date] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ParentHomeVisit], int]:
        """List home visits."""
        query = select(ParentHomeVisit)
        count_query = select(func.count(ParentHomeVisit.id))

        if patron_id:
            query = query.where(ParentHomeVisit.patron_id == patron_id)
            count_query = count_query.where(ParentHomeVisit.patron_id == patron_id)
        if visitor_id:
            query = query.where(ParentHomeVisit.visitor_id == visitor_id)
            count_query = count_query.where(ParentHomeVisit.visitor_id == visitor_id)
        if status:
            query = query.where(ParentHomeVisit.status == status)
            count_query = count_query.where(ParentHomeVisit.status == status)
        if from_date:
            query = query.where(ParentHomeVisit.scheduled_date >= from_date)
            count_query = count_query.where(ParentHomeVisit.scheduled_date >= from_date)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ParentHomeVisit.scheduled_date.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.scalars().all()), total

    @staticmethod
    async def complete_visit(
        db: AsyncSession, visit: ParentHomeVisit, data: dict
    ) -> ParentHomeVisit:
        """Mark a home visit as completed."""
        visit.status = HomeVisitStatus.completed
        visit.actual_end = datetime.now(timezone.utc)
        for key, value in data.items():
            if hasattr(visit, key):
                setattr(visit, key, value)
        await db.flush()
        await db.refresh(visit)
        logger.info("Completed home visit %s", visit.id)
        return visit


class ResourceGuideService:
    """Service for parent resource guide content management."""

    @staticmethod
    async def list_sections(
        db: AsyncSession,
        *,
        branch_id: Optional[int] = None,
        active_only: bool = True,
    ) -> list[ParentResourceGuideSection]:
        """List resource guide sections with items."""
        query = select(ParentResourceGuideSection).options(
            selectinload(ParentResourceGuideSection.items)
        )

        if active_only:
            query = query.where(ParentResourceGuideSection.is_active.is_(True))

        # Include global sections (branch_id IS NULL) plus branch-specific ones
        if branch_id is not None:
            query = query.where(
                (ParentResourceGuideSection.branch_id.is_(None)) |
                (ParentResourceGuideSection.branch_id == branch_id)
            )

        query = query.order_by(ParentResourceGuideSection.display_order)
        result = await db.execute(query)
        return list(result.unique().scalars().all())

    @staticmethod
    async def create_section(
        db: AsyncSession, data: dict
    ) -> ParentResourceGuideSection:
        """Create a new guide section."""
        section = ParentResourceGuideSection(**data)
        db.add(section)
        await db.flush()
        await db.refresh(section)
        return section

    @staticmethod
    async def create_item(
        db: AsyncSession, section_id: int, data: dict
    ) -> ParentResourceGuideItem:
        """Add an item to a guide section."""
        item = ParentResourceGuideItem(section_id=section_id, **data)
        db.add(item)
        await db.flush()
        await db.refresh(item)
        return item


class ParentOnboardingDashboardService:
    """Service for dashboard metrics."""

    @staticmethod
    async def get_dashboard(db: AsyncSession) -> dict:
        """Get dashboard metrics."""
        today = date.today()

        active_families = (await db.execute(
            select(func.count(CareCoordinatorAssignment.id))
            .where(CareCoordinatorAssignment.status == CareAssignmentStatus.active)
        )).scalar() or 0

        upcoming_sessions = (await db.execute(
            select(func.count(ParentOnboardingSession.id))
            .where(
                ParentOnboardingSession.status == ParentOnboardingStatus.scheduled,
                ParentOnboardingSession.scheduled_at >= datetime.now(timezone.utc),
            )
        )).scalar() or 0

        overdue_check_ins = len(await CareCoordinatorService.get_overdue_check_ins(db))

        active_childcare = (await db.execute(
            select(func.count(ChildcareSession.id))
            .where(
                ChildcareSession.status.in_([
                    ChildcareSessionStatus.available,
                    ChildcareSessionStatus.in_progress,
                ]),
                ChildcareSession.date >= today,
            )
        )).scalar() or 0

        active_groups = (await db.execute(
            select(func.count(ParentConnectionGroup.id))
            .where(ParentConnectionGroup.is_active.is_(True))
        )).scalar() or 0

        pending_enrollments = (await db.execute(
            select(func.count(ServiceEnrollmentFacilitation.id))
            .where(ServiceEnrollmentFacilitation.status.in_([
                EnrollmentFacilitationStatus.identified,
                EnrollmentFacilitationStatus.contacted,
                EnrollmentFacilitationStatus.application_started,
                EnrollmentFacilitationStatus.application_submitted,
            ]))
        )).scalar() or 0

        upcoming_visits_count = (await db.execute(
            select(func.count(ParentHomeVisit.id))
            .where(
                ParentHomeVisit.status.in_([HomeVisitStatus.scheduled, HomeVisitStatus.confirmed]),
                ParentHomeVisit.scheduled_date >= today,
            )
        )).scalar() or 0

        recent_session_rows = (await db.execute(
            select(ParentOnboardingSession)
            .options(selectinload(ParentOnboardingSession.patron))
            .order_by(ParentOnboardingSession.scheduled_at.desc())
            .limit(5)
        )).scalars().all()

        recent_sessions = [
            {
                "id": s.id,
                "patron_id": s.patron_id,
                "patron_name": f"{s.patron.first_name} {s.patron.last_name}".strip() if s.patron else None,
                "scheduled_date": s.scheduled_at,
                "status": s.status,
            }
            for s in recent_session_rows
        ]

        overdue_assignment_rows = (await db.execute(
            select(CareCoordinatorAssignment)
            .options(
                selectinload(CareCoordinatorAssignment.patron),
                selectinload(CareCoordinatorAssignment.check_ins),
            )
            .where(CareCoordinatorAssignment.status == CareAssignmentStatus.active)
        )).scalars().all()

        overdue_assignments: list[dict] = []
        for a in overdue_assignment_rows:
            last_ci = max(a.check_ins, key=lambda c: c.scheduled_date) if a.check_ins else None
            is_overdue = (not a.check_ins) or (
                last_ci is not None
                and last_ci.next_check_in_date is not None
                and last_ci.next_check_in_date < today
            )
            if not is_overdue:
                continue
            overdue_assignments.append({
                "id": a.id,
                "patron_id": a.patron_id,
                "patron_name": f"{a.patron.first_name} {a.patron.last_name}".strip() if a.patron else None,
                "next_check_in_due": last_ci.next_check_in_date if last_ci else None,
                "risk_level": a.risk_level,
            })

        upcoming_visit_rows = (await db.execute(
            select(ParentHomeVisit)
            .options(
                selectinload(ParentHomeVisit.patron),
                selectinload(ParentHomeVisit.visitor),
            )
            .where(
                ParentHomeVisit.status.in_([HomeVisitStatus.scheduled, HomeVisitStatus.confirmed]),
                ParentHomeVisit.scheduled_date >= today,
            )
            .order_by(ParentHomeVisit.scheduled_date.asc())
            .limit(10)
        )).scalars().all()

        upcoming_visits = [
            {
                "id": v.id,
                "patron_id": v.patron_id,
                "patron_name": f"{v.patron.first_name} {v.patron.last_name}".strip() if v.patron else None,
                "visitor_name": f"{v.visitor.first_name} {v.visitor.last_name}".strip() if v.visitor else None,
                "scheduled_date": v.scheduled_date,
                "scheduled_time": v.scheduled_time,
                "purpose": v.purpose,
                "status": v.status,
            }
            for v in upcoming_visit_rows
        ]

        return {
            "active_families": active_families,
            "upcoming_sessions": upcoming_sessions,
            "overdue_check_ins": len(overdue_assignments),
            "active_childcare_sessions": active_childcare,
            "active_connection_groups": active_groups,
            "pending_enrollments": pending_enrollments,
            "upcoming_home_visits": upcoming_visits_count,
            "recent_sessions": recent_sessions,
            "overdue_assignments": overdue_assignments,
            "upcoming_visits": upcoming_visits,
        }
