# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Read side of the bookmobile schedule: what the public sees, closures applied."""

from collections.abc import Sequence
from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone_utils import utc_to_local
from app.models.bookmobile import BookmobileStop, BookmobileVisit, BookmobileVisitStatus
from app.models.emergency_operations import BuildingClosure
from app.models.multi_branch import Branch, BranchClosure, BranchStatus, BranchType, LibrarySystem
from app.schemas.bookmobile import (
    PublicBookmobile,
    PublicNextVisit,
    PublicStop,
    PublicStopWithNext,
    PublicVisit,
)

BUILDING_CLOSURE_FALLBACK = "The library is closed"
DEFAULT_TIMEZONE = "UTC"

# Largest UTC offset is 14 hours, so one day of slack on each side keeps every
# closure that could touch the range; closure_reason then decides exactly.
_UTC_SLACK = timedelta(days=1)


def _active_bookmobile_branches():
    return (
        select(Branch, LibrarySystem.timezone)
        .join(LibrarySystem, LibrarySystem.id == Branch.library_system_id, isouter=True)
        .where(
            Branch.branch_type == BranchType.BOOKMOBILE.value,
            Branch.status == BranchStatus.ACTIVE.value,
        )
    )


async def library_today(db: AsyncSession, now_utc: datetime | None = None) -> date:
    row = (await db.execute(_active_bookmobile_branches().order_by(Branch.id).limit(1))).first()
    tz = (row[1] if row else None) or DEFAULT_TIMEZONE
    return utc_to_local(now_utc or datetime.now(UTC), tz).date()


def closure_reason(
    visit_date: date,
    branch_id: int,
    branch_closures: Sequence[BranchClosure],
    building_closures: Sequence[BuildingClosure],
    tz: str,
    visit_start: time | None = None,
    visit_end: time | None = None,
) -> str | None:
    """Public reason a closure cancels a visit on this date, or None.

    A branch closure with both start_time and end_time is partial-day: it only
    counts when the visit's [visit_start, visit_end) overlaps that window. With
    no visit times given, it is treated as a whole-day closure.
    """
    for closure in branch_closures:
        if closure.start_date <= visit_date <= closure.end_date and (
            closure.branch_id == branch_id or closure.is_system_wide
        ):
            partial = closure.start_time and closure.end_time
            if (
                partial
                and visit_start is not None
                and visit_end is not None
                and not (visit_start < closure.end_time and closure.start_time < visit_end)
            ):
                continue
            return closure.reason

    for closure in building_closures:
        if not closure.is_active:
            continue
        if closure.branches_affected is not None and branch_id not in closure.branches_affected:
            continue
        if utc_to_local(closure.closure_start, tz).date() > visit_date:
            continue
        reopening = closure.actual_reopening or closure.estimated_reopening
        if reopening is not None and utc_to_local(reopening, tz).date() < visit_date:
            continue
        return closure.public_message or BUILDING_CLOSURE_FALLBACK
    return None


async def _load_closures(
    db: AsyncSession, start: date, end: date
) -> tuple[list[BranchClosure], list[BuildingClosure]]:
    """Every closure that overlaps [start, end], including ones that began earlier."""
    branch_closures = (
        await db.scalars(
            select(BranchClosure).where(
                BranchClosure.start_date <= end, BranchClosure.end_date >= start
            )
        )
    ).all()

    range_start = datetime.combine(start, datetime.min.time(), tzinfo=UTC) - _UTC_SLACK
    range_end = (
        datetime.combine(end, datetime.min.time(), tzinfo=UTC) + timedelta(days=1) + _UTC_SLACK
    )
    reopening = func.coalesce(BuildingClosure.actual_reopening, BuildingClosure.estimated_reopening)
    building_closures = (
        await db.scalars(
            select(BuildingClosure).where(
                BuildingClosure.is_active.is_(True),
                BuildingClosure.closure_start <= range_end,
                or_(reopening.is_(None), reopening >= range_start),
            )
        )
    ).all()
    return list(branch_closures), list(building_closures)


def _public_stop(stop: BookmobileStop) -> PublicStop:
    return PublicStop(
        id=stop.id,
        name=stop.name,
        address_line1=stop.address_line1,
        city=stop.city,
        state=stop.state,
        zip_code=stop.zip_code,
        latitude=stop.latitude,
        longitude=stop.longitude,
        location_notes=stop.location_notes,
    )


def _visit_query(*conditions):
    return (
        select(BookmobileVisit, BookmobileStop, Branch, LibrarySystem.timezone)
        .join(BookmobileStop, BookmobileStop.id == BookmobileVisit.stop_id)
        .join(Branch, Branch.id == BookmobileStop.branch_id)
        .join(LibrarySystem, LibrarySystem.id == Branch.library_system_id, isouter=True)
        .where(
            BookmobileStop.is_active.is_(True),
            Branch.branch_type == BranchType.BOOKMOBILE.value,
            Branch.status == BranchStatus.ACTIVE.value,
            *conditions,
        )
        .order_by(
            BookmobileVisit.visit_date,
            BookmobileVisit.start_time,
            BookmobileStop.display_order,
            BookmobileStop.id,
        )
    )


def _effective_reason(visit, branch_id, tz, branch_closures, building_closures) -> str | None:
    """Why this visit shows as canceled, or None if it is running."""
    if visit.status == BookmobileVisitStatus.CANCELLED.value:
        return visit.cancellation_reason
    return closure_reason(
        visit.visit_date,
        branch_id,
        branch_closures,
        building_closures,
        tz,
        visit.start_time,
        visit.end_time,
    )


async def get_schedule(db: AsyncSession, start: date, end: date) -> list[PublicVisit]:
    rows = (
        await db.execute(
            _visit_query(BookmobileVisit.visit_date >= start, BookmobileVisit.visit_date <= end)
        )
    ).all()
    branch_closures, building_closures = await _load_closures(db, start, end)

    visits = []
    for visit, stop, branch, tz in rows:
        own_cancelled = visit.status == BookmobileVisitStatus.CANCELLED.value
        reason = _effective_reason(
            visit, branch.id, tz or DEFAULT_TIMEZONE, branch_closures, building_closures
        )
        canceled = own_cancelled or reason is not None
        visits.append(
            PublicVisit(
                id=visit.id,
                visit_date=visit.visit_date,
                start_time=visit.start_time,
                end_time=visit.end_time,
                status="cancelled" if canceled else "scheduled",
                cancellation_reason=reason if canceled else None,
                stop=_public_stop(stop),
                bookmobile_id=branch.id,
                bookmobile_name=branch.name,
            )
        )
    return visits


async def list_bookmobiles(db: AsyncSession, today: date) -> list[PublicBookmobile]:
    branches = (await db.execute(_active_bookmobile_branches().order_by(Branch.id))).all()
    stops = (
        await db.scalars(
            select(BookmobileStop)
            .where(BookmobileStop.is_active.is_(True))
            .order_by(BookmobileStop.display_order, BookmobileStop.id)
        )
    ).all()

    rows = (
        await db.execute(
            _visit_query(
                BookmobileVisit.visit_date >= today,
                BookmobileVisit.status == BookmobileVisitStatus.SCHEDULED.value,
            )
        )
    ).all()
    next_by_stop: dict[int, PublicNextVisit] = {}
    if rows:
        branch_closures, building_closures = await _load_closures(
            db, today, max(visit.visit_date for visit, *_ in rows)
        )
        for visit, stop, branch, tz in rows:
            if stop.id in next_by_stop:
                continue
            if (
                _effective_reason(
                    visit, branch.id, tz or DEFAULT_TIMEZONE, branch_closures, building_closures
                )
                is None
            ):
                next_by_stop[stop.id] = PublicNextVisit(
                    visit_date=visit.visit_date,
                    start_time=visit.start_time,
                    end_time=visit.end_time,
                )

    return [
        PublicBookmobile(
            id=branch.id,
            name=branch.name,
            phone=branch.phone,
            stops=[
                PublicStopWithNext(
                    **_public_stop(stop).model_dump(), next_visit=next_by_stop.get(stop.id)
                )
                for stop in stops
                if stop.branch_id == branch.id
            ],
        )
        for branch, _tz in branches
    ]
