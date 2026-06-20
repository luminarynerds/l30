# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from app.core.logging import get_logger
from datetime import date, datetime, timezone
from typing import Optional

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.pii_audit import log_pii_access
from ...models.parent_onboarding import (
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
from ...models.user import User

logger = get_logger(__name__)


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

    def __init__(self, from_status: HomeVisitStatus, to_status: HomeVisitStatus) -> None:
        self.from_status = from_status
        self.to_status = to_status
        super().__init__(
            f"Invalid home visit transition: {from_status} -> {to_status}"
        )


class ParentOnboardingSessionService:

    @staticmethod
    async def create_session(
        db: AsyncSession, data: dict
    ) -> ParentOnboardingSession:
        session = ParentOnboardingSession(**data)
        db.add(session)
        await db.flush()
        await db.refresh(session)
        logger.info("Created parent onboarding session %s for patron %s", session.id, data.get("patron_id"))
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int) -> Optional[ParentOnboardingSession]:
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

    @staticmethod
    async def create_assignment(
        db: AsyncSession, data: dict
    ) -> CareCoordinatorAssignment:
        assignment = CareCoordinatorAssignment(**data)
        db.add(assignment)
        await db.flush()
        await db.refresh(assignment)
        logger.info("Created care assignment %s for patron %s", assignment.id, data.get("patron_id"))
        return assignment

    @staticmethod
    async def get_assignment(db: AsyncSession, assignment_id: int) -> Optional[CareCoordinatorAssignment]:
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

    @staticmethod
    async def create_session(
        db: AsyncSession, data: dict
    ) -> ChildcareSession:
        session = ChildcareSession(**data)
        db.add(session)
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def get_session(db: AsyncSession, session_id: int) -> Optional[ChildcareSession]:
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

    def __init__(self, detail: str, *, has_authorized_list: bool) -> None:
        super().__init__(detail)
        self.detail = detail
        self.has_authorized_list = has_authorized_list


class ServiceEnrollmentService:

    @staticmethod
    async def create_enrollment(
        db: AsyncSession, data: dict
    ) -> ServiceEnrollmentFacilitation:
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

    @staticmethod
    async def create_visit(
        db: AsyncSession, data: dict
    ) -> ParentHomeVisit:
        visit = ParentHomeVisit(**data)
        db.add(visit)
        await db.flush()
        await db.refresh(visit)
        logger.info("Created home visit %s for patron %s", visit.id, data.get("patron_id"))
        return visit

    @staticmethod
    async def get_visit(db: AsyncSession, visit_id: int) -> Optional[ParentHomeVisit]:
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

    @staticmethod
    async def mark_safe_arrival(
        db: AsyncSession,
        visit: ParentHomeVisit,
        *,
        visit_duration_minutes: int,
        now: Optional[datetime] = None,
    ) -> ParentHomeVisit:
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
        if now is None:
            now = datetime.now(timezone.utc)
        visit.safety_overdue_flagged_at = now
        await db.flush()
        await db.refresh(visit)
        return visit


class ResourceGuideService:

    @staticmethod
    async def list_sections(
        db: AsyncSession,
        *,
        branch_id: Optional[int] = None,
        active_only: bool = True,
    ) -> list[ParentResourceGuideSection]:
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
        section = ParentResourceGuideSection(**data)
        db.add(section)
        await db.flush()
        await db.refresh(section)
        return section

    @staticmethod
    async def create_item(
        db: AsyncSession, section_id: int, data: dict
    ) -> ParentResourceGuideItem:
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
        return sum(
            1 for f in item.flags if f.status == ResourceGuideFlagStatus.open.value
        )


class ParentOnboardingDashboardService:

    @staticmethod
    async def get_dashboard(db: AsyncSession) -> dict:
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

from ...models.parent_onboarding import (  # noqa: E402  (extends the imports above)
    FollowupStatus, ParentOnboardingFollowup, ParentOnboardingReferral,
    PartnerAgency,
)
from ...models.user import User  # noqa: E402


class PartnerAgencyService:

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

from ...models.parent_onboarding import (  # noqa: E402
    ParentOnboardingSessionHandout, ResourceHandout,
)


class ResourceHandoutService:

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

    @staticmethod
    async def list_for_session(
        db: AsyncSession, session_id: int,
    ) -> tuple[list[ParentOnboardingSessionHandout], int]:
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
