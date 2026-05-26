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

from ..core.pii_audit import log_pii_access
from ..models.parent_onboarding import (
    CareAssignmentStatus, CareCoordinatorAssignment, CareCoordinatorCheckIn,
    ChildcareRegistration, ChildcareRegistrationStatus, ChildcareSession,
    ChildcareSessionStatus, EnrollmentFacilitationStatus, GroupMemberStatus,
    HomeVisitStatus, HomeVisitStatusHistory, MeetingFrequency,
    ParentConnectionGroup, ParentConnectionGroupMeeting,
    ParentConnectionGroupMember, ParentHomeVisit, ParentOnboardingSession,
    ParentOnboardingStatus, ParentResourceGuideFlag, ParentResourceGuideItem,
    ParentResourceGuideSection, ResourceGuideFlagReason, ResourceGuideFlagResolution,
    ResourceGuideFlagStatus, ServiceEnrollmentFacilitation,
)
from ..models.user import User

logger = logging.getLogger(__name__)


# Valid status transitions; anything not in this map raises HTTP 409.
# Keep terminal states (completed/cancelled/rescheduled) as no-out edges so
# accidental re-mutation fails loudly rather than silently rewriting history.
_HOME_VISIT_TRANSITIONS: dict[HomeVisitStatus, set[HomeVisitStatus]] = {
    HomeVisitStatus.scheduled: {
        HomeVisitStatus.confirmed,
        HomeVisitStatus.completed,
        HomeVisitStatus.cancelled,
        HomeVisitStatus.rescheduled,
    },
    HomeVisitStatus.confirmed: {
        HomeVisitStatus.completed,
        HomeVisitStatus.cancelled,
        HomeVisitStatus.rescheduled,
    },
    HomeVisitStatus.completed: set(),
    HomeVisitStatus.cancelled: set(),
    HomeVisitStatus.rescheduled: set(),
}


class InvalidHomeVisitTransitionError(Exception):
    """Raised when a caller attempts an unsupported status transition.

    The router maps this to HTTP 409; callers should not catch it directly.
    """

    def __init__(self, from_status: HomeVisitStatus, to_status: HomeVisitStatus) -> None:
        self.from_status = from_status
        self.to_status = to_status
        super().__init__(
            f"Invalid home visit transition: {from_status} -> {to_status}"
        )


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
        to_date: Optional[date] = None,
        status: Optional[ChildcareSessionStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[ChildcareSession], int]:
        """List childcare sessions.

        Date filters are inclusive on both ends: ``from_date <= session.date
        <= to_date``. Pass either, both, or neither.
        """
        query = select(ChildcareSession).options(selectinload(ChildcareSession.registrations))
        count_query = select(func.count(ChildcareSession.id))

        if branch_id:
            query = query.where(ChildcareSession.branch_id == branch_id)
            count_query = count_query.where(ChildcareSession.branch_id == branch_id)
        if from_date:
            query = query.where(ChildcareSession.date >= from_date)
            count_query = count_query.where(ChildcareSession.date >= from_date)
        if to_date:
            query = query.where(ChildcareSession.date <= to_date)
            count_query = count_query.where(ChildcareSession.date <= to_date)
        if status:
            query = query.where(ChildcareSession.status == status)
            count_query = count_query.where(ChildcareSession.status == status)

        total = (await db.execute(count_query)).scalar() or 0
        query = query.order_by(ChildcareSession.date, ChildcareSession.start_time).limit(limit).offset(offset)
        result = await db.execute(query)
        return list(result.unique().scalars().all()), total

    @staticmethod
    async def update_session(
        db: AsyncSession, session_id: int, updates: dict
    ) -> ChildcareSession:
        """Update an existing childcare session.

        Reads the session with its ``registrations`` collection eagerly
        loaded (needed both for the ``max_children`` validation below and so
        the caller can compute ``registered_count`` without a second
        round-trip / a ``MissingGreenlet`` (memory:
        ``feedback_l30_async_property_landmine``)).

        Raises ``ValueError`` for:
          * missing session ("not found" -> 404 at router layer)
          * ``max_children`` set below current active registration count
            ("max_children below active count" -> 422)
        """
        session = await ChildcareService.get_session(db, session_id)
        if not session:
            raise ValueError("Childcare session not found")

        # Capacity floor: an admin cannot under-cut their already-registered
        # families. Status transitions to ``cancelled`` are allowed even
        # with active registrations -- that's the librarian's call to make.
        if "max_children" in updates and updates["max_children"] is not None:
            active_count = sum(
                1 for r in (session.registrations or [])
                if r.status in (
                    ChildcareRegistrationStatus.registered,
                    ChildcareRegistrationStatus.checked_in,
                )
            )
            if updates["max_children"] < active_count:
                raise ValueError(
                    f"max_children below active count "
                    f"({updates['max_children']} < {active_count})"
                )

        for key, value in updates.items():
            setattr(session, key, value)

        await db.flush()
        await db.refresh(session)
        return session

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

    @staticmethod
    def validate_pickup_authorization(
        registration: ChildcareRegistration,
        *,
        picked_up_by_name: str,
        picked_up_by_phone: str,
        staff_override_reason: Optional[str],
    ) -> Optional[dict]:
        """Decide whether this checkout is allowed.

        Returns:
          * matched entry dict -- pickup name+phone matched an authorized
            entry; router should populate audit columns from this entry.
          * ``None`` -- a staff override is being used (either legacy
            registration with no list, or matched-nothing-but-reason-given);
            router should populate audit columns from request body and
            persist ``pickup_override_reason``.

        Raises ``PickupNotAuthorized`` (translated to 422 by the router)
        when no match exists and no override reason was provided.
        """
        authorized = list(registration.authorized_pickup or [])
        has_list = len(authorized) > 0

        # Try to match an entry: case-insensitive name + exact digits-only
        # phone so "(555) 222-3333" matches "5552223333".
        def _digits(s: str) -> str:
            return "".join(ch for ch in (s or "") if ch.isdigit())

        target_name = (picked_up_by_name or "").strip().lower()
        target_phone = _digits(picked_up_by_phone)

        for entry in authorized:
            if not isinstance(entry, dict):
                continue
            entry_name = str(entry.get("name", "")).strip().lower()
            entry_phone = _digits(str(entry.get("phone", "")))
            if entry_name == target_name and entry_phone == target_phone:
                return entry

        # No match. Staff override path?
        if staff_override_reason and staff_override_reason.strip():
            return None

        # Reject. Surface who IS authorized so staff sees the allowlist.
        if has_list:
            names = ", ".join(
                str(e.get("name", "?")) for e in authorized if isinstance(e, dict)
            )
            detail = (
                f"'{picked_up_by_name}' is not on the authorized pickup list. "
                f"Authorized adults: {names}. Provide staff_override_reason "
                f"to override."
            )
        else:
            detail = (
                "This registration has no authorized pickup list on file. "
                "Provide staff_override_reason to check the child out."
            )
        raise PickupNotAuthorized(detail=detail, has_authorized_list=has_list)


class PickupNotAuthorized(Exception):
    """Raised by ChildcareService.validate_pickup_authorization on rejection.

    Carries a human-readable ``detail`` (for the 422 body) and a
    ``has_authorized_list`` flag so the frontend can distinguish "no list
    on file, ask for override" from "list exists, this name isn't on it".
    """

    def __init__(self, detail: str, *, has_authorized_list: bool) -> None:
        super().__init__(detail)
        self.detail = detail
        self.has_authorized_list = has_authorized_list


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
    async def staff_enroll(
        db: AsyncSession,
        *,
        group_id: int,
        patron_id: int,
        enrolled_by_id: int,
        consent_note: Optional[str] = None,
        capacity_override: bool = False,
        override_justification: Optional[str] = None,
        caller_is_facilitator_or_admin: bool = False,
    ) -> dict:
        """Staff-mediated enrollment of a patron into a connection group.

        For confidential groups: if the caller is facilitator-of-this-group OR
        an admin/director/super_admin, the request is auto-decided (status=
        active, decided_by_id=caller, decided_at=now). Otherwise the row is
        created with status=pending_approval and returned to the caller, which
        surfaces the 202 contract to the route. The route inspects the returned
        `status` to decide the HTTP status code.

        Capacity overrides are not allowed on confidential groups (privacy +
        consent are independent of capacity). Caller is responsible for the
        admin role check when capacity_override=True on non-confidential
        groups; this method trusts the flag and writes the audit columns
        accordingly.
        """
        from ..models.user import User as _User  # local import; user model

        group = await ConnectionGroupService.get_group(db, group_id)
        if not group:
            raise ValueError("Connection group not found")
        if not group.is_active:
            raise ValueError("Connection group is not active")

        # Spec interaction rule: capacity override is disabled for confidential
        # groups. Override exists for capacity, not for skipping consent.
        if getattr(group, "confidential", False) and capacity_override:
            raise ValueError(
                "Capacity override is not allowed for confidential groups"
            )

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
        is_confidential = bool(getattr(group, "confidential", False))

        decided_at_val = None
        decided_by_id_val = None

        if is_confidential and not caller_is_facilitator_or_admin:
            # General staff acting on a confidential group: pending approval.
            status_val = GroupMemberStatus.pending_approval
            capacity_override_eff = False
        elif is_full and not capacity_override:
            status_val = GroupMemberStatus.waitlisted
            capacity_override_eff = False
        elif is_full and capacity_override:
            status_val = GroupMemberStatus.active
            capacity_override_eff = True
        else:
            status_val = GroupMemberStatus.active
            capacity_override_eff = False

        # Confidential + caller-can-approve → auto-decide.
        if is_confidential and caller_is_facilitator_or_admin and status_val == GroupMemberStatus.active:
            decided_at_val = datetime.now(timezone.utc)
            decided_by_id_val = enrolled_by_id

        member = ParentConnectionGroupMember(
            group_id=group_id,
            patron_id=patron_id,
            joined_date=date.today(),
            status=status_val,
            enrolled_by_id=enrolled_by_id,
            enrollment_consent_note=consent_note,
            capacity_override=capacity_override_eff,
            override_justification=override_justification if capacity_override_eff else None,
            decided_by_id=decided_by_id_val,
            decided_at=decided_at_val,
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

    # ------------------------------------------------------------------
    # Confidentiality + approval-gated waitlist (cg_confidential_001)
    # ------------------------------------------------------------------

    @staticmethod
    async def request_join(
        db: AsyncSession,
        *,
        group_id: int,
        patron_id: int,
        requested_by_id: int,
        request_message: Optional[str] = None,
        consent_to_share_contact: bool = False,
    ) -> dict:
        """Create a pending_approval row on a confidential group.

        Idempotency: if a pending_approval row already exists for this
        (group, patron), return it. Re-requesting after a denial creates a
        new pending row (denials are not permanent bans).
        """
        from ..models.user import User as _User

        group = await ConnectionGroupService.get_group(db, group_id)
        if not group:
            raise ValueError("Connection group not found")
        if not group.is_active:
            raise ValueError("Connection group is not active")
        if not getattr(group, "confidential", False):
            raise ValueError(
                "This group does not require approval; use the enroll endpoint."
            )

        patron_q = await db.execute(select(_User).where(_User.id == patron_id))
        patron = patron_q.scalar_one_or_none()
        if patron is None:
            raise ValueError("Patron not found")
        if getattr(patron, "is_active", True) is False:
            raise ValueError("Patron account is deactivated")

        # Already active? Don't create a duplicate request.
        for m in group.members or []:
            if m.patron_id == patron_id and m.status == GroupMemberStatus.active:
                raise ValueError("Patron is already an active member of this group")

        existing_q = await db.execute(
            select(ParentConnectionGroupMember).where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.patron_id == patron_id,
                ParentConnectionGroupMember.status == GroupMemberStatus.pending_approval,
            )
        )
        existing = existing_q.scalar_one_or_none()
        if existing is not None:
            return {
                "id": existing.id,
                "group_id": existing.group_id,
                "patron_id": existing.patron_id,
                "status": existing.status,
                "requested_at": existing.created_at,
                "requested_by_id": existing.enrolled_by_id or requested_by_id,
                "estimated_response_window_hours": group.estimated_response_window_hours,
            }

        member = ParentConnectionGroupMember(
            group_id=group_id,
            patron_id=patron_id,
            joined_date=date.today(),
            status=GroupMemberStatus.pending_approval,
            enrolled_by_id=requested_by_id,
            request_message=request_message,
            consent_to_share_contact=consent_to_share_contact,
        )
        db.add(member)
        await db.flush()
        await db.refresh(member)
        logger.info(
            "Patron %s requested approval to join confidential group %s (req_by=%s)",
            patron_id, group_id, requested_by_id,
        )
        return {
            "id": member.id,
            "group_id": member.group_id,
            "patron_id": member.patron_id,
            "status": member.status,
            "requested_at": member.created_at,
            "requested_by_id": requested_by_id,
            "estimated_response_window_hours": group.estimated_response_window_hours,
        }

    @staticmethod
    async def list_approval_queue(
        db: AsyncSession, group_id: int
    ) -> dict:
        """Return pending + decision-log entries for the approval queue.

        Contact fields are gated by consent_to_share_contact; if False, both
        patron_email and patron_phone are None and patron_contact_visible
        is False.
        """
        from ..models.user import User as _User
        from datetime import datetime as _dt, timezone as _tz

        group = await ConnectionGroupService.get_group(db, group_id)
        if group is None:
            raise ValueError("Connection group not found")
        if not getattr(group, "confidential", False):
            # Spec: approval queue only exists for confidential groups.
            raise ValueError("Approval queue not applicable for this group")

        pending_q = (
            select(ParentConnectionGroupMember)
            .where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.status == GroupMemberStatus.pending_approval,
            )
            .options(selectinload(ParentConnectionGroupMember.patron))
            .order_by(ParentConnectionGroupMember.created_at.asc())
        )
        pending_rows = list((await db.execute(pending_q)).scalars().all())

        decided_q = (
            select(ParentConnectionGroupMember)
            .where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.decided_at.is_not(None),
            )
            .options(
                selectinload(ParentConnectionGroupMember.patron),
                selectinload(ParentConnectionGroupMember.decided_by),
            )
            .order_by(ParentConnectionGroupMember.decided_at.desc())
            .limit(20)
        )
        decided_rows = list((await db.execute(decided_q)).scalars().all())

        def _name(u) -> Optional[str]:
            if u is None:
                return None
            first = getattr(u, "first_name", None) or ""
            last = getattr(u, "last_name", None) or ""
            full = (first + " " + last).strip()
            return full or getattr(u, "email", None)

        now = _dt.now(_tz.utc)

        def _days_pending(created_at) -> int:
            if created_at is None:
                return 0
            ca = created_at
            if ca.tzinfo is None:
                ca = ca.replace(tzinfo=_tz.utc)
            return max(0, (now - ca).days)

        pending = []
        for m in pending_rows:
            visible = bool(m.consent_to_share_contact)
            pending.append({
                "id": m.id,
                "group_id": m.group_id,
                "group_name": group.name,
                "patron_id": m.patron_id,
                "patron_name": _name(m.patron),
                "patron_contact_visible": visible,
                "patron_email": getattr(m.patron, "email", None) if visible else None,
                "patron_phone": getattr(m.patron, "phone", None) if visible else None,
                "request_message": m.request_message,
                "requested_at": m.created_at,
                "days_pending": _days_pending(m.created_at),
            })

        decision_log = [
            {
                "id": m.id,
                "patron_name": _name(m.patron),
                "decision": m.status,
                "decided_at": m.decided_at,
                "decided_by_id": m.decided_by_id,
                "decided_by_name": _name(m.decided_by),
            }
            for m in decided_rows
        ]
        return {"pending": pending, "approval_decision_log": decision_log}

    @staticmethod
    async def decide_request(
        db: AsyncSession,
        *,
        group_id: int,
        member_id: int,
        decision: str,
        decided_by_id: int,
        decision_note: Optional[str] = None,
        patron_message: Optional[str] = None,
    ) -> dict:
        """Approve or deny a pending request.

        Approve: promotes to active if under capacity, else waitlisted.
        Deny: status=denied. Both stamp decision audit columns.
        Already-decided rows return their existing state with HTTP 409 (the
        route detects this via the ``already_decided`` flag in the return).
        """
        group = await ConnectionGroupService.get_group(db, group_id)
        if group is None:
            raise ValueError("Connection group not found")
        if not getattr(group, "confidential", False):
            raise ValueError("Approval queue not applicable for this group")

        member_q = await db.execute(
            select(ParentConnectionGroupMember).where(
                ParentConnectionGroupMember.id == member_id,
                ParentConnectionGroupMember.group_id == group_id,
            )
        )
        member = member_q.scalar_one_or_none()
        if member is None:
            raise ValueError("Request not found")

        if member.status != GroupMemberStatus.pending_approval:
            # Idempotency: re-decide is a 409 at the route layer.
            return {
                "id": member.id,
                "group_id": member.group_id,
                "patron_id": member.patron_id,
                "status": member.status,
                "decided_at": member.decided_at,
                "decided_by_id": member.decided_by_id or decided_by_id,
                "already_decided": True,
            }

        if decision == "approve":
            # Capacity check at approval time, not request time.
            active_count = sum(
                1 for m in (group.members or [])
                if m.status == GroupMemberStatus.active and m.id != member.id
            )
            if active_count >= (group.max_members or 0):
                member.status = GroupMemberStatus.waitlisted
            else:
                member.status = GroupMemberStatus.active
        elif decision == "deny":
            member.status = GroupMemberStatus.denied
            member.left_date = date.today()
        else:
            raise ValueError("decision must be 'approve' or 'deny'")

        member.decided_by_id = decided_by_id
        member.decided_at = datetime.now(timezone.utc)
        member.decision_note = decision_note
        member.decision_patron_message = patron_message
        await db.flush()
        await db.refresh(member)
        logger.info(
            "Staff %s %s request %s on confidential group %s (final status=%s)",
            decided_by_id, decision, member_id, group_id, member.status,
        )
        return {
            "id": member.id,
            "group_id": member.group_id,
            "patron_id": member.patron_id,
            "status": member.status,
            "decided_at": member.decided_at,
            "decided_by_id": member.decided_by_id,
            "already_decided": False,
        }

    # ------------------------------------------------------------------
    # Lifecycle: archive / unarchive / meeting instances (cg_lifecycle_001).
    # ------------------------------------------------------------------
    #
    # Why these live on the same service: the methods below all reach
    # through the same group_id and share the same admin-role contract.
    # Splitting them into a separate "ConnectionGroupLifecycleService"
    # would duplicate the get_group + active-membership lookups.

    @staticmethod
    async def count_active_members(db: AsyncSession, group_id: int) -> int:
        """Count of members in the active state. Used by the PATCH guard."""
        q = select(func.count(ParentConnectionGroupMember.id)).where(
            ParentConnectionGroupMember.group_id == group_id,
            ParentConnectionGroupMember.status == GroupMemberStatus.active,
        )
        return int((await db.execute(q)).scalar() or 0)

    @staticmethod
    async def active_member_ids(db: AsyncSession, group_id: int) -> list[int]:
        """Active member ids — surfaced in the 422 body when capacity shrinks
        below the current active count so the admin knows whom to remove."""
        q = select(ParentConnectionGroupMember.id).where(
            ParentConnectionGroupMember.group_id == group_id,
            ParentConnectionGroupMember.status == GroupMemberStatus.active,
        )
        result = await db.execute(q)
        return [int(r) for r in result.scalars().all()]

    @staticmethod
    async def archive_group(
        db: AsyncSession,
        *,
        group: ParentConnectionGroup,
        archived_by_id: int,
        archive_reason: str,
        archive_notes: Optional[str] = None,
    ) -> ParentConnectionGroup:
        """Archive a group: flip is_active=False, write audit columns.

        Idempotent at the data layer — calling on an already-archived group
        overwrites archived_at to "now" and updates reason/notes. Routes
        SHOULD 404 to avoid the surprise, but the service stays harmless.
        Members are intentionally NOT removed; historical attendance counts
        and roster need to stay readable.
        """
        group.is_active = False
        group.archived_at = datetime.now(timezone.utc)
        group.archived_by_id = archived_by_id
        group.archive_reason = archive_reason
        group.archive_notes = archive_notes
        await db.flush()
        await db.refresh(group)
        logger.info(
            "Admin %s archived connection group %s (reason=%s)",
            archived_by_id, group.id, archive_reason,
        )
        return group

    @staticmethod
    async def unarchive_group(
        db: AsyncSession,
        *,
        group: ParentConnectionGroup,
    ) -> ParentConnectionGroup:
        """Reverse an archive. Clears archived_at/by/reason/notes."""
        group.is_active = True
        group.archived_at = None
        group.archived_by_id = None
        group.archive_reason = None
        group.archive_notes = None
        await db.flush()
        await db.refresh(group)
        logger.info("Connection group %s unarchived", group.id)
        return group

    # ------- Meeting instances -------

    # Day-of-week → Python weekday() index. Matches the lowercase strings the
    # group model uses. ISO weekday would 1-index Monday; Python's
    # datetime.date.weekday() 0-indexes Monday, which matches our usage below.
    _DAY_OF_WEEK_MAP = {
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
        "friday": 4, "saturday": 5, "sunday": 6,
    }

    @classmethod
    def _frequency_step_days(cls, frequency: Optional[str]) -> int:
        """Days between meetings. Monthly is approximated as 28 days for
        instance generation — admins reschedule individual months as needed
        per spec Open Q3."""
        if frequency == MeetingFrequency.biweekly:
            return 14
        if frequency == MeetingFrequency.monthly:
            return 28
        return 7  # weekly default

    @classmethod
    def _next_meeting_dates(
        cls,
        *,
        from_date: date,
        day_of_week: Optional[str],
        frequency: Optional[str],
        count: int,
    ) -> list[date]:
        """Generate the next ``count`` meeting dates starting on/after
        ``from_date``. Anchors on the requested day_of_week (or from_date
        itself if day_of_week is missing / unrecognized) and steps by
        frequency.

        Defensive defaults: if day_of_week is unrecognized we anchor on
        from_date.weekday() so the lazy materialization never raises and
        admins can correct the schedule via PATCH afterwards.
        """
        anchor_day = cls._DAY_OF_WEEK_MAP.get(
            (day_of_week or "").strip().lower(),
            from_date.weekday(),
        )
        # Walk forward to the first qualifying weekday.
        offset = (anchor_day - from_date.weekday()) % 7
        first = from_date.fromordinal(from_date.toordinal() + offset)

        step = cls._frequency_step_days(frequency)
        return [
            first.fromordinal(first.toordinal() + step * i)
            for i in range(count)
        ]

    @staticmethod
    async def list_meetings(
        db: AsyncSession,
        *,
        group: ParentConnectionGroup,
        materialize_count: int = 8,
        from_date: Optional[date] = None,
    ) -> list[ParentConnectionGroupMeeting]:
        """List meeting instances for a group, lazily generating up to
        ``materialize_count`` upcoming dates if missing.

        Already-materialized rows are NEVER regenerated — if an admin
        rescheduled or cancelled one, the next read must surface the
        edited row, not overwrite it. New dates are only added when the
        group's projected upcoming dates exceed what's persisted.
        """
        from_date = from_date or date.today()

        # Read existing.
        q = (
            select(ParentConnectionGroupMeeting)
            .where(ParentConnectionGroupMeeting.group_id == group.id)
            .order_by(ParentConnectionGroupMeeting.meeting_date)
        )
        existing = list((await db.execute(q)).scalars().all())
        existing_dates = {m.meeting_date for m in existing}

        # How many UPCOMING scheduled rows exist?
        upcoming_scheduled = [
            m for m in existing
            if m.meeting_date >= from_date and m.status == "scheduled"
        ]
        needed = max(0, materialize_count - len(upcoming_scheduled))
        if needed > 0:
            # Anchor generation on whichever is later: today or the last
            # persisted upcoming meeting. Avoids materializing dates that
            # are already in the past or that conflict with persisted rows.
            anchor = from_date
            if upcoming_scheduled:
                last_date = max(m.meeting_date for m in upcoming_scheduled)
                # Step ONE frequency past the last persisted upcoming.
                step = ConnectionGroupService._frequency_step_days(group.meeting_frequency)
                anchor = last_date.fromordinal(last_date.toordinal() + step)

            candidates = ConnectionGroupService._next_meeting_dates(
                from_date=anchor,
                day_of_week=group.meeting_day_of_week,
                frequency=group.meeting_frequency,
                # Generate a few extras in case some collide with already-
                # materialized historical rows (e.g. rescheduled).
                count=needed + len(existing_dates),
            )
            fresh = []
            for d in candidates:
                if len(fresh) >= needed:
                    break
                if d in existing_dates:
                    continue
                fresh.append(d)
                existing_dates.add(d)

            for d in fresh:
                m = ParentConnectionGroupMeeting(
                    group_id=group.id,
                    meeting_date=d,
                    scheduled_time=group.meeting_time,
                    location=group.location,
                    status="scheduled",
                )
                db.add(m)
            if fresh:
                await db.flush()

            # Re-read so caller gets the canonical ordering + ids.
            existing = list((await db.execute(q)).scalars().all())

        return existing

    @staticmethod
    async def cancel_meeting(
        db: AsyncSession,
        *,
        meeting: ParentConnectionGroupMeeting,
        cancelled_by_id: int,
        reason: str,
        staff_notes: Optional[str] = None,
        patron_message: Optional[str] = None,
    ) -> ParentConnectionGroupMeeting:
        """Flip a meeting to cancelled and record audit columns.

        Caller is responsible for validating that the meeting is not already
        cancelled / in the past (those raise 422 on the route, not here, so
        the validation message stays close to the HTTP boundary).
        """
        meeting.status = "cancelled"
        meeting.cancelled_at = datetime.now(timezone.utc)
        meeting.cancelled_by_id = cancelled_by_id
        meeting.cancelled_reason = reason
        if staff_notes is not None:
            meeting.staff_notes = staff_notes
        if patron_message is not None:
            meeting.patron_message = patron_message
        await db.flush()
        await db.refresh(meeting)
        logger.info(
            "Admin %s cancelled meeting %s (group=%s, reason=%s)",
            cancelled_by_id, meeting.id, meeting.group_id, reason,
        )
        return meeting

    @staticmethod
    async def reschedule_meeting(
        db: AsyncSession,
        *,
        group: ParentConnectionGroup,
        meeting: ParentConnectionGroupMeeting,
        rescheduled_by_id: int,
        new_date: date,
        new_time: Optional[str] = None,
        new_location: Optional[str] = None,
        staff_notes: Optional[str] = None,
        patron_message: Optional[str] = None,
    ) -> tuple[ParentConnectionGroupMeeting, ParentConnectionGroupMeeting]:
        """Reschedule: marks the original row as 'rescheduled' and creates
        a new 'scheduled' row on the new date. Returns (old, new).

        The new row carries the admin-supplied time + location (or falls
        back to the original's), so admins can move a single date without
        retyping fields that don't change.
        """
        new_meeting = ParentConnectionGroupMeeting(
            group_id=group.id,
            meeting_date=new_date,
            scheduled_time=new_time if new_time is not None else meeting.scheduled_time,
            location=new_location if new_location is not None else meeting.location,
            status="scheduled",
            patron_message=patron_message,
            staff_notes=staff_notes,
        )
        db.add(new_meeting)
        await db.flush()
        await db.refresh(new_meeting)

        meeting.status = "rescheduled"
        meeting.rescheduled_to_meeting_id = new_meeting.id
        # Carry the patron-facing message on the *new* row but the staff
        # notes on the *old* row (admins read history; patrons read the
        # current schedule).
        if staff_notes is not None:
            meeting.staff_notes = staff_notes
        meeting.cancelled_by_id = rescheduled_by_id  # acted-by audit
        meeting.cancelled_at = datetime.now(timezone.utc)
        await db.flush()
        await db.refresh(meeting)

        logger.info(
            "Admin %s rescheduled meeting %s (group=%s) to %s as meeting %s",
            rescheduled_by_id, meeting.id, group.id, new_date, new_meeting.id,
        )
        return meeting, new_meeting

    @staticmethod
    async def active_member_emails(
        db: AsyncSession, group_id: int
    ) -> list[tuple[int, str, str]]:
        """Return (patron_id, email, first_name) tuples for active members.

        Excludes waitlisted + pending_approval + inactive — cancellation
        and reschedule emails go only to members who'd actually show up.
        """
        from ..models.user import User as _User
        q = (
            select(ParentConnectionGroupMember.patron_id, _User.email, _User.first_name)
            .join(_User, _User.id == ParentConnectionGroupMember.patron_id)
            .where(
                ParentConnectionGroupMember.group_id == group_id,
                ParentConnectionGroupMember.status == GroupMemberStatus.active,
                _User.is_active.is_(True),
            )
        )
        rows = (await db.execute(q)).all()
        return [(int(pid), email or "", first or "") for (pid, email, first) in rows if email]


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
        """Mark a home visit as completed.

        Legacy method retained for the older ``POST /home-visits/{id}/complete``
        route. New code should call :meth:`mark_complete` which captures
        outcomes properly and writes a history row.
        """
        visit.status = HomeVisitStatus.completed
        visit.actual_end = datetime.now(timezone.utc)
        for key, value in data.items():
            if hasattr(visit, key):
                setattr(visit, key, value)
        await db.flush()
        await db.refresh(visit)
        logger.info("Completed home visit %s", visit.id)
        return visit

    # ------------------------------------------------------------------
    # Status-mutation methods (home_visit_mutations_001)
    #
    # All four methods share the same shape:
    #   1. enforce a valid transition (raise InvalidHomeVisitTransitionError)
    #   2. update the visit row in place
    #   3. write a HomeVisitStatusHistory row
    #   4. write a pii_access_log row tagged HOME_VISIT_STATUS_CHANGE
    #
    # The caller's session is flushed but NOT committed -- the router owns
    # the transaction boundary so that any failure rolls back the entire
    # mutation (visit + history + audit).
    # ------------------------------------------------------------------

    @staticmethod
    async def _record_transition(
        db: AsyncSession,
        *,
        visit: ParentHomeVisit,
        from_status: HomeVisitStatus,
        to_status: HomeVisitStatus,
        changed_by: User,
        reason: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> HomeVisitStatusHistory:
        """Write a history row + PII audit log entry. Internal helper."""
        history = HomeVisitStatusHistory(
            visit_id=visit.id,
            from_status=from_status.value if isinstance(from_status, HomeVisitStatus) else from_status,
            to_status=to_status.value if isinstance(to_status, HomeVisitStatus) else to_status,
            changed_by_id=changed_by.id,
            reason=reason,
            metadata_json=metadata,
        )
        db.add(history)
        await db.flush()

        # Audit log -- home visits touch addresses + family composition, so
        # every status change against a patron's visit is a PII surface
        # event even when the staff didn't open the address pane.
        try:
            await log_pii_access(
                db=db,
                user_id=changed_by.id,
                user_role=changed_by.role,
                endpoint="HOME_VISIT_STATUS_CHANGE",
                fields_accessed=["status"],
                fields_redacted=[],
                patron_ids_accessed=[visit.patron_id],
                additional_context={
                    "visit_id": visit.id,
                    "from_status": history.from_status,
                    "to_status": history.to_status,
                    "history_id": history.id,
                },
            )
        except Exception as exc:  # noqa: BLE001
            # PII audit failure should not block the mutation -- the
            # business action is more important than the audit row.
            # Sentry will pick this up via the logger handler.
            logger.warning(
                "pii_access_log write failed during home_visit status change: %s",
                exc,
            )

        return history

    @staticmethod
    async def confirm_visit(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        changed_by: User,
        reason: Optional[str] = None,
    ) -> ParentHomeVisit:
        """scheduled -> confirmed. Idempotent on confirmed -> 409 elsewhere."""
        current = HomeVisitStatus(visit.status)
        target = HomeVisitStatus.confirmed
        if target not in _HOME_VISIT_TRANSITIONS.get(current, set()):
            raise InvalidHomeVisitTransitionError(current, target)
        visit.status = target.value
        await db.flush()

        await HomeVisitService._record_transition(
            db,
            visit=visit,
            from_status=current,
            to_status=target,
            changed_by=changed_by,
            reason=reason,
        )
        logger.info("Confirmed home visit %s by user %s", visit.id, changed_by.id)
        return visit

    @staticmethod
    async def mark_complete(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        changed_by: User,
        outcomes: str,
        resources_delivered: list[str],
        follow_up_needed: bool = False,
        follow_up_date: Optional[date] = None,
        follow_up_notes: Optional[str] = None,
        referrals: Optional[list[str]] = None,
    ) -> ParentHomeVisit:
        """Mark a visit complete and capture all outcomes on the row.

        Writes to the *new* lifecycle columns (``outcomes`` etc.) added by
        ``home_visit_mutations_001`` -- not the legacy ``visit_notes`` /
        ``items_brought`` columns. Frontend payloads route here.
        """
        current = HomeVisitStatus(visit.status)
        target = HomeVisitStatus.completed
        if target not in _HOME_VISIT_TRANSITIONS.get(current, set()):
            raise InvalidHomeVisitTransitionError(current, target)

        visit.status = target.value
        visit.actual_end = datetime.now(timezone.utc)
        visit.outcomes = outcomes
        visit.resources_delivered = list(resources_delivered or [])
        visit.follow_up_needed = bool(follow_up_needed)
        if follow_up_needed:
            visit.follow_up_date = follow_up_date
        else:
            visit.follow_up_date = None
        # Follow-up notes + referrals don't have dedicated columns yet; they
        # live in history metadata so audit can still reconstruct them.
        await db.flush()

        await HomeVisitService._record_transition(
            db,
            visit=visit,
            from_status=current,
            to_status=target,
            changed_by=changed_by,
            metadata={
                "outcomes": outcomes,
                "resources_delivered": list(resources_delivered or []),
                "follow_up_needed": bool(follow_up_needed),
                "follow_up_date": follow_up_date.isoformat() if follow_up_date else None,
                "follow_up_notes": follow_up_notes,
                "referrals": list(referrals or []),
            },
        )
        logger.info("Completed home visit %s by user %s", visit.id, changed_by.id)
        return visit

    @staticmethod
    async def cancel_visit(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        changed_by: User,
        cancelled_reason: str,
        notify_acknowledged: bool = False,
    ) -> ParentHomeVisit:
        """scheduled|confirmed -> cancelled. Reason is mandatory."""
        current = HomeVisitStatus(visit.status)
        target = HomeVisitStatus.cancelled
        if target not in _HOME_VISIT_TRANSITIONS.get(current, set()):
            raise InvalidHomeVisitTransitionError(current, target)
        visit.status = target.value
        visit.cancelled_reason = cancelled_reason
        await db.flush()

        await HomeVisitService._record_transition(
            db,
            visit=visit,
            from_status=current,
            to_status=target,
            changed_by=changed_by,
            reason=cancelled_reason,
            metadata={"notify_acknowledged": bool(notify_acknowledged)},
        )
        logger.info("Cancelled home visit %s by user %s", visit.id, changed_by.id)
        return visit

    @staticmethod
    async def reschedule_visit(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        changed_by: User,
        new_scheduled_date: date,
        new_scheduled_time: Optional[str] = None,
        duration_minutes: Optional[int] = None,
        reason: str,
    ) -> tuple[ParentHomeVisit, ParentHomeVisit]:
        """Reschedule a visit.

        Marks the original ``rescheduled`` and creates a new ``scheduled``
        row at the new date/time. The original row's ``rescheduled_to_id``
        back-links to the new row's id; ``duration_minutes`` is not yet a
        column on ``parent_home_visits`` so the value is preserved in the
        history metadata for later restoration if a column is added.
        """
        current = HomeVisitStatus(visit.status)
        target = HomeVisitStatus.rescheduled
        if target not in _HOME_VISIT_TRANSITIONS.get(current, set()):
            raise InvalidHomeVisitTransitionError(current, target)

        # Create the replacement visit row first so we have its id for the
        # back-link before we flush the original's status change.
        replacement = ParentHomeVisit(
            patron_id=visit.patron_id,
            visitor_id=visit.visitor_id,
            parent_session_id=visit.parent_session_id,
            purpose=visit.purpose,
            status=HomeVisitStatus.scheduled.value,
            scheduled_date=new_scheduled_date,
            scheduled_time=new_scheduled_time,
            address=visit.address,
        )
        db.add(replacement)
        await db.flush()

        # Original now points at the replacement.
        visit.status = target.value
        visit.rescheduled_to_id = replacement.id
        await db.flush()

        await HomeVisitService._record_transition(
            db,
            visit=visit,
            from_status=current,
            to_status=target,
            changed_by=changed_by,
            reason=reason,
            metadata={
                "replacement_visit_id": replacement.id,
                "new_scheduled_date": new_scheduled_date.isoformat(),
                "new_scheduled_time": new_scheduled_time,
                "duration_minutes": duration_minutes,
            },
        )
        # Initial-state row for the replacement so the new visit's history
        # is non-empty from the start; from_status=None means "created".
        await HomeVisitService._record_transition(
            db,
            visit=replacement,
            from_status=None,
            to_status=HomeVisitStatus.scheduled,
            changed_by=changed_by,
            reason=f"Rescheduled from visit {visit.id}",
            metadata={"source_visit_id": visit.id},
        )
        logger.info(
            "Rescheduled home visit %s -> new visit %s by user %s",
            visit.id,
            replacement.id,
            changed_by.id,
        )
        return visit, replacement

    @staticmethod
    async def get_history(
        db: AsyncSession,
        visit_id: int,
        *,
        limit: int = 50,
    ) -> tuple[list[HomeVisitStatusHistory], int]:
        """Return the status-history rows for a visit, newest first."""
        # selectinload the changed_by user so the response serializer
        # doesn't hit the MissingGreenlet trap when computing a display
        # name (memory: feedback_l30_async_property_landmine).
        query = (
            select(HomeVisitStatusHistory)
            .options(selectinload(HomeVisitStatusHistory.changed_by))
            .where(HomeVisitStatusHistory.visit_id == visit_id)
            .order_by(HomeVisitStatusHistory.changed_at.desc())
            .limit(limit)
        )
        result = await db.execute(query)
        rows = list(result.scalars().all())

        count_query = (
            select(func.count(HomeVisitStatusHistory.id))
            .where(HomeVisitStatusHistory.visit_id == visit_id)
        )
        total = (await db.execute(count_query)).scalar() or 0
        return rows, total

    @staticmethod
    async def check_conflicts(
        db: AsyncSession,
        *,
        visitor_id: int,
        scheduled_date: date,
        exclude_visit_id: Optional[int] = None,
    ) -> list[ParentHomeVisit]:
        """Return same-visitor visits on the same date.

        v1 is date-resolution only (no time/duration arithmetic); time-of-day
        overlap can land in a follow-up PR once libraries actually book
        more than one visit per visitor per day. Excludes cancelled and
        rescheduled visits so the warning isn't noisy.
        """
        query = (
            select(ParentHomeVisit)
            .options(selectinload(ParentHomeVisit.patron))
            .where(
                ParentHomeVisit.visitor_id == visitor_id,
                ParentHomeVisit.scheduled_date == scheduled_date,
                ParentHomeVisit.status.notin_(
                    [
                        HomeVisitStatus.cancelled.value,
                        HomeVisitStatus.rescheduled.value,
                    ]
                ),
            )
            .order_by(ParentHomeVisit.scheduled_time.asc().nullsfirst())
        )
        if exclude_visit_id is not None:
            query = query.where(ParentHomeVisit.id != exclude_visit_id)
        result = await db.execute(query)
        return list(result.scalars().all())


# Module-level constants for the lone-worker safety mechanic. Kept local
# to this service rather than promoted to settings: tuning these requires
# code review + library policy alignment, not a runtime toggle.
SAFETY_GRACE_PERIOD_MINUTES = 15
SAFETY_DEFAULT_DURATION_MINUTES = 60


class HomeVisitSafetyService:
    """Lone-worker safety check-in mechanic for home visits.

    Three actions:
    - mark_safe_arrival: staff confirms they reached the address safely.
      Sets `safety_checkin_at` (now) + `safety_checkout_due_at`
      (now + duration + grace).
    - mark_safe_departure: staff confirms they left safely. Sets
      `safety_checkout_at`. Clears any overdue flag *only if* the visit
      had been flagged but is now resolved (kept for audit trail).
    - scan_overdue: periodic job that finds visits where checkin happened,
      checkout has not, the due time has passed, and no flag exists yet.
      Sets `safety_overdue_flagged_at` and returns the list for the
      caller to dispatch notifications.

    A missing `safety_buddy_user_id` does NOT block checkin -- the route
    surfaces a warning so the staff member can fall back to a supervisor
    alert + manual escalation. The scan still runs and still notifies
    supervisors even if no buddy was assigned (single point-of-failure
    prevention).
    """

    @staticmethod
    async def mark_safe_arrival(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        visit_duration_minutes: int,
        now: Optional[datetime] = None,
    ) -> ParentHomeVisit:
        """Record a safe-arrival check-in and compute the due-at deadline."""
        from datetime import timedelta
        if now is None:
            now = datetime.now(timezone.utc)
        visit.safety_checkin_at = now
        visit.safety_checkout_due_at = now + timedelta(
            minutes=visit_duration_minutes + SAFETY_GRACE_PERIOD_MINUTES
        )
        # A re-checkin (e.g. staff hit the button twice or visit ran long
        # and they extended) clears the prior overdue flag so the scanner
        # can re-flag if the new deadline passes. Without this, a single
        # overdue flag would suppress future alerts permanently.
        visit.safety_overdue_flagged_at = None
        # If staff hadn't started the visit yet, treat checkin as start.
        if visit.actual_start is None:
            visit.actual_start = now
        await db.flush()
        await db.refresh(visit)
        logger.info(
            "Safety check-in recorded for home visit %s (due %s)",
            visit.id,
            visit.safety_checkout_due_at.isoformat(),
        )
        return visit

    @staticmethod
    async def mark_safe_departure(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        now: Optional[datetime] = None,
    ) -> ParentHomeVisit:
        """Record a safe-departure check-out."""
        if now is None:
            now = datetime.now(timezone.utc)
        visit.safety_checkout_at = now
        if visit.actual_end is None:
            visit.actual_end = now
        await db.flush()
        await db.refresh(visit)
        logger.info("Safety check-out recorded for home visit %s", visit.id)
        return visit

    @staticmethod
    async def list_overdue(
        db: AsyncSession,
        *,
        include_flagged: bool = True,
        now: Optional[datetime] = None,
    ) -> list[ParentHomeVisit]:
        """List visits whose safety checkout is past due.

        `include_flagged=True` returns BOTH already-flagged and
        not-yet-flagged overdue visits -- this is the staff-facing
        report. The scan loop passes `include_flagged=False` to find
        ones still needing notification.
        """
        if now is None:
            now = datetime.now(timezone.utc)
        query = (
            select(ParentHomeVisit)
            .where(
                and_(
                    ParentHomeVisit.safety_checkin_at.isnot(None),
                    ParentHomeVisit.safety_checkout_at.is_(None),
                    ParentHomeVisit.safety_checkout_due_at.isnot(None),
                    ParentHomeVisit.safety_checkout_due_at < now,
                )
            )
            .options(
                selectinload(ParentHomeVisit.safety_buddy),
                selectinload(ParentHomeVisit.visitor),
            )
            .order_by(ParentHomeVisit.safety_checkout_due_at.asc())
        )
        if not include_flagged:
            query = query.where(ParentHomeVisit.safety_overdue_flagged_at.is_(None))
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def flag_overdue(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        now: Optional[datetime] = None,
    ) -> ParentHomeVisit:
        """Stamp `safety_overdue_flagged_at` so subsequent scans skip this visit."""
        if now is None:
            now = datetime.now(timezone.utc)
        visit.safety_overdue_flagged_at = now
        await db.flush()
        await db.refresh(visit)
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
        """List resource guide sections with items.

        Eagerly loads `items.verified_by` and `items.flags` so the response
        builder can render the verified-by name and open-flag count without
        touching the DB during Pydantic serialization (which 500s with
        MissingGreenlet on async sessions -- feedback_l30_async_property_landmine).
        """
        query = select(ParentResourceGuideSection).options(
            selectinload(ParentResourceGuideSection.items).selectinload(
                ParentResourceGuideItem.verified_by
            ),
            selectinload(ParentResourceGuideSection.items).selectinload(
                ParentResourceGuideItem.flags
            ),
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

    # ------------------------------------------------------------------
    # Verification trail
    # (spec: 2026-05-18-l30-parent-onboarding-resources-verification-trail.md)
    # ------------------------------------------------------------------

    @staticmethod
    async def get_item(
        db: AsyncSession, item_id: int
    ) -> Optional[ParentResourceGuideItem]:
        """Fetch a single item with verified_by + flags eager-loaded.

        Used by both the verify and flag endpoints so the freshly-mutated
        row can be serialized without a second round-trip.
        """
        query = (
            select(ParentResourceGuideItem)
            .options(
                selectinload(ParentResourceGuideItem.verified_by),
                selectinload(ParentResourceGuideItem.flags),
            )
            .where(ParentResourceGuideItem.id == item_id)
        )
        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def verify_item(
        db: AsyncSession,
        item_id: int,
        user: User,
    ) -> Optional[ParentResourceGuideItem]:
        """Mark item as freshly verified by `user`. Auto-resolves all open
        flags on the item with resolution=verified_current.

        Idempotent: calling twice in a row simply advances last_verified_at
        and clears any flags filed in between. No 409 on double-verify.
        """
        item = await ResourceGuideService.get_item(db, item_id)
        if not item:
            return None

        now = datetime.now(timezone.utc)
        item.last_verified_at = now
        item.verified_by_id = user.id
        # Also set the relationship attribute -- otherwise the cached None
        # from the original eager-load survives the re-fetch (SQLAlchemy
        # treats the relationship + the FK column as independent loaded
        # state). Without this, verified_by_name resolves to None on the
        # immediate response even though the next request reads it
        # correctly. Setting both keeps the route response self-consistent.
        item.verified_by = user

        # Auto-resolve open flags on this item. We could do this in SQL with
        # a single UPDATE, but the row count of open flags on any one item
        # is small (typically 0-3) and going through the ORM keeps the
        # resolved_by audit trail consistent with the patch endpoint.
        for flag in item.flags:
            if flag.status == ResourceGuideFlagStatus.open.value:
                flag.status = ResourceGuideFlagStatus.resolved.value
                flag.resolution = ResourceGuideFlagResolution.verified_current.value
                flag.resolved_by_id = user.id
                flag.resolved_at = now

        await db.flush()
        # db.refresh() would expire item.flags / item.verified_by and force
        # a lazy reload at response-build time -- which 500s with
        # MissingGreenlet on async sessions
        # (feedback_l30_async_property_landmine). Re-fetch through
        # get_item() so verified_by + flags are eager-loaded again with
        # the post-mutation column state.
        return await ResourceGuideService.get_item(db, item_id)

    @staticmethod
    async def flag_item(
        db: AsyncSession,
        item_id: int,
        flagged_by: User,
        reason_code: ResourceGuideFlagReason,
        comment: Optional[str] = None,
    ) -> Optional[ParentResourceGuideFlag]:
        """File a flag against an item. Returns None if the item is missing
        so the route layer can 404 cleanly."""
        item_exists = await db.execute(
            select(ParentResourceGuideItem.id).where(
                ParentResourceGuideItem.id == item_id
            )
        )
        if item_exists.scalar_one_or_none() is None:
            return None

        flag = ParentResourceGuideFlag(
            item_id=item_id,
            flagged_by_id=flagged_by.id,
            reason_code=reason_code.value,
            comment=comment,
            status=ResourceGuideFlagStatus.open.value,
        )
        db.add(flag)
        await db.flush()
        await db.refresh(flag)
        return flag

    @staticmethod
    async def list_flags(
        db: AsyncSession,
        *,
        status: Optional[ResourceGuideFlagStatus] = None,
    ) -> list[ParentResourceGuideFlag]:
        """List flags (defaults to all statuses; filter via `status`).

        Eager-loads item + flagger + resolver so the queue page can render
        each row without N+1 lookups during serialization. Sort is oldest
        first (FIFO triage) per spec.
        """
        query = (
            select(ParentResourceGuideFlag)
            .options(
                selectinload(ParentResourceGuideFlag.item),
                selectinload(ParentResourceGuideFlag.flagged_by),
                selectinload(ParentResourceGuideFlag.resolved_by),
            )
            .order_by(ParentResourceGuideFlag.created_at.asc())
        )
        if status is not None:
            query = query.where(ParentResourceGuideFlag.status == status.value)
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def resolve_flag(
        db: AsyncSession,
        flag_id: int,
        user: User,
        new_status: ResourceGuideFlagStatus,
        resolution: Optional[ResourceGuideFlagResolution] = None,
        resolution_notes: Optional[str] = None,
    ) -> Optional[ParentResourceGuideFlag]:
        """Patch a flag's status / resolution. Idempotent: a no-op transition
        (resolved -> resolved with same resolution) just bumps updated_at.
        """
        result = await db.execute(
            select(ParentResourceGuideFlag)
            .options(
                selectinload(ParentResourceGuideFlag.item),
                selectinload(ParentResourceGuideFlag.flagged_by),
                selectinload(ParentResourceGuideFlag.resolved_by),
            )
            .where(ParentResourceGuideFlag.id == flag_id)
        )
        flag = result.scalar_one_or_none()
        if not flag:
            return None

        flag.status = new_status.value
        if new_status in (
            ResourceGuideFlagStatus.resolved,
            ResourceGuideFlagStatus.dismissed,
        ):
            flag.resolved_by_id = user.id
            flag.resolved_at = datetime.now(timezone.utc)
            if resolution is not None:
                flag.resolution = resolution.value
            if resolution_notes is not None:
                flag.resolution_notes = resolution_notes
        else:
            # Reopen: clear resolution metadata so the audit reads cleanly.
            flag.resolved_by_id = None
            flag.resolved_at = None
            flag.resolution = None

        await db.flush()
        await db.refresh(flag)
        return flag

    @staticmethod
    def is_item_stale(
        item: ParentResourceGuideItem, stale_after_months: int
    ) -> bool:
        """True when an item should be flagged stale in the UI.

        Treats NULL last_verified_at as stale: those rows have never been
        re-checked since entry and that should be visible. Uses 30 days
        per month (good enough for a 6-month default; off by at most a
        week on the boundary, which doesn't change the UX signal).
        """
        if item.last_verified_at is None:
            return True
        now = datetime.now(timezone.utc)
        last = item.last_verified_at
        if last.tzinfo is None:
            # Defensive: SQLite stores naive datetimes; assume UTC.
            last = last.replace(tzinfo=timezone.utc)
        return (now - last).days > stale_after_months * 30

    @staticmethod
    def count_open_flags(item: ParentResourceGuideItem) -> int:
        """Open-flag count over the already-loaded `item.flags` relationship.

        Caller must have eager-loaded `flags` (see list_sections / get_item).
        """
        return sum(
            1 for f in item.flags if f.status == ResourceGuideFlagStatus.open.value
        )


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


# ============================================================================
# Component 8: Session follow-ups + referrals
# ============================================================================
#
# Service classes for the first-class follow-up and referral records.
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-followup-referrals.md
#
# Conventions in this module (consistent with the older services above):
#   - Static methods on a per-noun service class.
#   - Callers commit; services flush + refresh.
#   - List endpoints return (rows, total) so the route can shape pagination.
#   - All session-scoped lookups go through the noun service, not the
#     ParentOnboardingSessionService, so the surface stays cohesive.

from ..models.parent_onboarding import (  # noqa: E402  (extends the imports above)
    FollowupStatus, ParentOnboardingFollowup, ParentOnboardingReferral,
    PartnerAgency,
)
from ..models.user import User  # noqa: E402


class PartnerAgencyService:
    """Lookup + simple writes for canonical partner-agency rows.

    The admin UI for managing this table is out of scope here -- see the spec.
    Only the autocomplete/search and a thin create-from-promotion path are
    used by this PR; the rest is wired for an upcoming admin spec.
    """

    @staticmethod
    async def search(
        db: AsyncSession,
        *,
        q: Optional[str] = None,
        limit: int = 20,
    ) -> list[PartnerAgency]:
        query = select(PartnerAgency).where(PartnerAgency.is_active.is_(True))
        if q:
            # ilike on both name and slug -- agencies are often referenced
            # both ways ("WIC" vs "eastside-wic-clinic"). Cap at 20 results;
            # this is an autocomplete, not a report.
            pattern = f"%{q.strip()}%"
            query = query.where(
                (PartnerAgency.name.ilike(pattern))
                | (PartnerAgency.slug.ilike(pattern))
            )
        query = query.order_by(PartnerAgency.name).limit(limit)
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def get(db: AsyncSession, agency_id: int) -> Optional[PartnerAgency]:
        result = await db.execute(
            select(PartnerAgency).where(PartnerAgency.id == agency_id)
        )
        return result.scalar_one_or_none()


class FollowupService:
    """CRUD + lifecycle helpers for session follow-ups."""

    @staticmethod
    async def list_for_session(
        db: AsyncSession, session_id: int,
    ) -> tuple[list[ParentOnboardingFollowup], int]:
        # selectinload the assignee so response composition doesn't trigger
        # MissingGreenlet on .assignee.first_name access (see
        # feedback_l30_async_property_landmine). The N here is bounded by
        # follow-ups-per-session (low cardinality), so eager-loading is cheap.
        query = (
            select(ParentOnboardingFollowup)
            .where(ParentOnboardingFollowup.session_id == session_id)
            .options(selectinload(ParentOnboardingFollowup.assignee))
            .order_by(ParentOnboardingFollowup.due_date.asc())
        )
        rows = list((await db.execute(query)).scalars().all())
        return rows, len(rows)

    @staticmethod
    async def get(
        db: AsyncSession, followup_id: int,
    ) -> Optional[ParentOnboardingFollowup]:
        result = await db.execute(
            select(ParentOnboardingFollowup)
            .where(ParentOnboardingFollowup.id == followup_id)
            .options(selectinload(ParentOnboardingFollowup.assignee))
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        *,
        session_id: int,
        data: dict,
        created_by_id: Optional[int] = None,
    ) -> ParentOnboardingFollowup:
        followup = ParentOnboardingFollowup(
            session_id=session_id,
            created_by_id=created_by_id,
            **data,
        )
        db.add(followup)
        await db.flush()
        await db.refresh(followup)
        return followup

    @staticmethod
    async def update(
        db: AsyncSession,
        followup: ParentOnboardingFollowup,
        data: dict,
    ) -> ParentOnboardingFollowup:
        for key, value in data.items():
            if hasattr(followup, key):
                setattr(followup, key, value)
        await db.flush()
        await db.refresh(followup)
        return followup

    @staticmethod
    async def complete(
        db: AsyncSession,
        followup: ParentOnboardingFollowup,
        *,
        completed_by: User,
        completion_note: Optional[str] = None,
    ) -> ParentOnboardingFollowup:
        # Idempotent: re-completing a follow-up just updates the note +
        # timestamp. The status moves to "completed" regardless of prior
        # state so an "in_progress -> completed" transition works.
        followup.status = FollowupStatus.completed.value
        followup.completed_at = datetime.now(timezone.utc)
        followup.completed_by_id = completed_by.id
        if completion_note is not None:
            followup.completion_note = completion_note
        await db.flush()
        await db.refresh(followup)
        return followup

    @staticmethod
    async def delete(
        db: AsyncSession, followup: ParentOnboardingFollowup,
    ) -> None:
        await db.delete(followup)
        await db.flush()

    @staticmethod
    async def list_due_on(
        db: AsyncSession, target_date: date,
    ) -> list[ParentOnboardingFollowup]:
        """Open follow-ups with `due_date == target_date`, grouped by assignee.

        The reminder task uses this for both due-tomorrow and overdue passes.
        `in_progress` rows are included so a stalled item doesn't fall off
        the radar; `completed` and `cancelled` rows are excluded.
        """
        query = (
            select(ParentOnboardingFollowup)
            .where(
                ParentOnboardingFollowup.due_date == target_date,
                ParentOnboardingFollowup.status.in_(
                    [FollowupStatus.open.value, FollowupStatus.in_progress.value]
                ),
                ParentOnboardingFollowup.assignee_id.isnot(None),
            )
            .options(
                selectinload(ParentOnboardingFollowup.assignee),
                selectinload(ParentOnboardingFollowup.session),
            )
            .order_by(ParentOnboardingFollowup.assignee_id)
        )
        return list((await db.execute(query)).scalars().all())


class ReferralService:
    """CRUD helpers for session referrals."""

    @staticmethod
    async def list_for_session(
        db: AsyncSession, session_id: int,
    ) -> tuple[list[ParentOnboardingReferral], int]:
        query = (
            select(ParentOnboardingReferral)
            .where(ParentOnboardingReferral.session_id == session_id)
            .options(selectinload(ParentOnboardingReferral.partner_agency))
            .order_by(ParentOnboardingReferral.made_at.desc())
        )
        rows = list((await db.execute(query)).scalars().all())
        return rows, len(rows)

    @staticmethod
    async def get(
        db: AsyncSession, referral_id: int,
    ) -> Optional[ParentOnboardingReferral]:
        result = await db.execute(
            select(ParentOnboardingReferral)
            .where(ParentOnboardingReferral.id == referral_id)
            .options(selectinload(ParentOnboardingReferral.partner_agency))
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        *,
        session_id: int,
        data: dict,
        made_by_id: Optional[int] = None,
    ) -> ParentOnboardingReferral:
        referral = ParentOnboardingReferral(
            session_id=session_id,
            made_by_id=made_by_id,
            **data,
        )
        db.add(referral)
        await db.flush()
        # Re-fetch with eager-loaded partner agency so the response
        # composition can read agency.name without triggering a lazy load.
        return await ReferralService.get(db, referral.id) or referral

    @staticmethod
    async def update(
        db: AsyncSession,
        referral: ParentOnboardingReferral,
        data: dict,
    ) -> ParentOnboardingReferral:
        for key, value in data.items():
            if hasattr(referral, key):
                setattr(referral, key, value)
        await db.flush()
        await db.refresh(referral)
        return referral

    @staticmethod
    async def delete(
        db: AsyncSession, referral: ParentOnboardingReferral,
    ) -> None:
        await db.delete(referral)
        await db.flush()


# ----------------------------------------------------------------------------
# Component 9: Session resource handouts (catalog + per-session assignments)
# ----------------------------------------------------------------------------
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-catalog-handout.md
#
# Two services, kept independent so the catalog one can be reused by other
# session-style features (home-visits will want the same picker eventually).

from ..models.parent_onboarding import (  # noqa: E402
    ParentOnboardingSessionHandout, ResourceHandout,
)


class ResourceHandoutService:
    """Read access to the resource_handouts catalog.

    Admin CRUD (upload, edit metadata) is out of scope for this PR -- see
    the spec's "Out of Scope" section. Catalog rows are seeded via SQL or a
    forthcoming admin spec.
    """

    @staticmethod
    async def list_catalog(
        db: AsyncSession,
        *,
        language: Optional[str] = None,
        category: Optional[str] = None,
        search: Optional[str] = None,
        is_active: bool = True,
        limit: int = 25,
        offset: int = 0,
    ) -> tuple[list[ResourceHandout], int]:
        """List active catalog rows, filtered by language/category/search.

        Returns ``(rows, total_count)``. ``total`` is the unpaginated total
        so the FE can render "All resources (47)" -- the picker's pagination
        is a "Load more" pattern, not an infinite scroll, and needs the
        full count.
        """
        base = select(ResourceHandout)
        if is_active:
            base = base.where(ResourceHandout.is_active.is_(True))
        if language:
            base = base.where(ResourceHandout.language == language)
        if category:
            base = base.where(ResourceHandout.category == category)
        if search:
            # Match title prefix + description fragment + tag membership.
            # ILIKE is fine here; the catalog is small (<100 rows expected
            # for v1) and a trigram index is over-engineering.
            pattern = f"%{search.strip()}%"
            base = base.where(
                (ResourceHandout.title.ilike(pattern))
                | (ResourceHandout.description.ilike(pattern))
            )

        # Count BEFORE pagination so the FE can render "(47)".
        count_q = select(func.count()).select_from(base.subquery())
        total = (await db.execute(count_q)).scalar_one()

        rows_q = (
            base.order_by(ResourceHandout.title.asc())
            .limit(limit)
            .offset(offset)
        )
        rows = list((await db.execute(rows_q)).scalars().all())
        return rows, total

    @staticmethod
    async def get(
        db: AsyncSession, handout_id: int,
    ) -> Optional[ResourceHandout]:
        result = await db.execute(
            select(ResourceHandout).where(ResourceHandout.id == handout_id)
        )
        return result.scalar_one_or_none()


class SessionHandoutService:
    """CRUD for the parent_onboarding_session_handouts join table."""

    @staticmethod
    async def list_for_session(
        db: AsyncSession, session_id: int,
    ) -> tuple[list[ParentOnboardingSessionHandout], int]:
        """List assignments for a session, eager-loading the handout +
        link + given_by user.

        Eager-loading every relationship up front sidesteps the
        MissingGreenlet landmine (see feedback_l30_async_property_landmine)
        when the response composer reads ``handout.resource_handout.title``,
        ``handout.community_resource_link.name``, and
        ``handout.given_by.first_name``.
        """
        query = (
            select(ParentOnboardingSessionHandout)
            .where(
                ParentOnboardingSessionHandout.session_id == session_id,
            )
            .options(
                selectinload(
                    ParentOnboardingSessionHandout.resource_handout,
                ),
                selectinload(
                    ParentOnboardingSessionHandout.community_resource_link,
                ),
                selectinload(
                    ParentOnboardingSessionHandout.given_by,
                ),
            )
            .order_by(ParentOnboardingSessionHandout.given_at.asc())
        )
        rows = list((await db.execute(query)).scalars().all())
        return rows, len(rows)

    @staticmethod
    async def get(
        db: AsyncSession, assignment_id: int,
    ) -> Optional[ParentOnboardingSessionHandout]:
        result = await db.execute(
            select(ParentOnboardingSessionHandout)
            .where(
                ParentOnboardingSessionHandout.id == assignment_id,
            )
            .options(
                selectinload(
                    ParentOnboardingSessionHandout.resource_handout,
                ),
                selectinload(
                    ParentOnboardingSessionHandout.community_resource_link,
                ),
                selectinload(
                    ParentOnboardingSessionHandout.given_by,
                ),
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create(
        db: AsyncSession,
        *,
        session_id: int,
        data: dict,
        given_by_id: Optional[int] = None,
    ) -> ParentOnboardingSessionHandout:
        # Drop given_at when None so the server_default (now()) applies
        # rather than landing a NULL.
        clean = dict(data)
        if clean.get("given_at") is None:
            clean.pop("given_at", None)

        assignment = ParentOnboardingSessionHandout(
            session_id=session_id,
            given_by_id=given_by_id,
            **clean,
        )
        db.add(assignment)
        await db.flush()
        # Re-fetch with relationships loaded so the response composer
        # never triggers a lazy load.
        return await SessionHandoutService.get(db, assignment.id) or assignment

    @staticmethod
    async def delete(
        db: AsyncSession, assignment: ParentOnboardingSessionHandout,
    ) -> None:
        await db.delete(assignment)
        await db.flush()
