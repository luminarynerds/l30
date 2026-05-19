# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Course lifecycle stage service.

Centralizes stage-transition rules + audit-log writes for the new
admin-courses lifecycle (PR-C1 of the spec). Endpoints land in PR-C2.

This module is the single source of truth for "what stage can a course
move to from here" — endpoints, scheduled jobs, and tests must call
``transition_course_stage`` rather than mutating ``Course.lifecycle_stage``
directly so the audit table stays complete.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.learning import (Course, CourseLifecycleStage,
                                 CourseStageTransition, Lesson, Module)
from app.models.user import User


# Allowed stage transitions. Read as: from KEY you may move to any stage in
# VALUE. Anything not in the set raises ValueError.
#
# Notes:
#   - ARCHIVED is a one-way terminal-ish stage; only DRAFT can come back out
#     of it (intentionally — re-publishing an archived course must re-enter
#     the review flow).
#   - PUBLISHED cannot go directly back to DRAFT/IN_REVIEW; it must first
#     transition to NEEDS_REVISION so the audit trail records the reason.
#   - Every stage has at least one outbound transition (verified by test).
ALLOWED_TRANSITIONS: dict[CourseLifecycleStage, set[CourseLifecycleStage]] = {
    CourseLifecycleStage.DRAFT: {
        CourseLifecycleStage.IN_REVIEW,
        CourseLifecycleStage.ARCHIVED,
    },
    CourseLifecycleStage.IN_REVIEW: {
        CourseLifecycleStage.PUBLISHED,
        CourseLifecycleStage.DRAFT,
        CourseLifecycleStage.ARCHIVED,
    },
    CourseLifecycleStage.PUBLISHED: {
        CourseLifecycleStage.NEEDS_REVISION,
        CourseLifecycleStage.ARCHIVED,
    },
    CourseLifecycleStage.NEEDS_REVISION: {
        CourseLifecycleStage.IN_REVIEW,
        CourseLifecycleStage.DRAFT,
        CourseLifecycleStage.ARCHIVED,
    },
    CourseLifecycleStage.ARCHIVED: {
        CourseLifecycleStage.DRAFT,
    },
}


# How long after publishing/last review a course is considered current.
# 365 days (intentionally a fixed number of days, not "12 months") to keep
# the migration backfill and the runtime computation aligned exactly.
REVIEW_CADENCE = timedelta(days=365)


class EmptyCourseError(ValueError):
    """Raised when a publish transition is attempted on a course with no
    lessons. Matches the precondition currently enforced inline in the
    publish-toggle endpoint (PR-C2 will switch that endpoint to use this
    service)."""


def is_transition_allowed(
    current: CourseLifecycleStage, target: CourseLifecycleStage
) -> bool:
    """Pure lookup, no DB. Useful for FE-mirroring tests and gating UI."""
    return target in ALLOWED_TRANSITIONS.get(current, set())


def compute_review_due(now: datetime) -> datetime:
    """``now + REVIEW_CADENCE``. Helper so callers don't need to import the
    timedelta constant."""
    return now + REVIEW_CADENCE


async def _course_has_lessons(db: AsyncSession, course_id: int) -> bool:
    """Empty-course precondition for transitions TO ``published``.

    Mirrors the lesson-count check in
    ``learning.toggle_course_publish`` so PR-C2 can replace the inline
    check with a call here without changing behavior. Any lesson row in
    any module of the course counts as content.
    """
    result = await db.execute(
        select(func.count(Lesson.id))
        .join(Module, Module.id == Lesson.module_id)
        .where(Module.course_id == course_id)
    )
    return (result.scalar_one() or 0) > 0


async def transition_course_stage(
    db: AsyncSession,
    course: Course,
    to_stage: CourseLifecycleStage,
    actor: User,
    note: Optional[str] = None,
) -> Course:
    """Transition ``course`` to ``to_stage``, writing an audit row.

    Side effects on transition TO ``published``:
      - ``last_reviewed_at`` = now (UTC, tz-aware)
      - ``last_reviewed_by_id`` = actor.id
      - ``review_due_at`` = now + ``REVIEW_CADENCE``

    Side effects on transition INTO ``archived``:
      - None on ``is_published``. The legacy flag is kept untouched in
        this PR; the compat shim that derives it from lifecycle_stage
        ships in PR-C4 (along with dropping the column).

    Raises:
      ValueError: if the transition is not in ALLOWED_TRANSITIONS for the
        course's current stage.
      EmptyCourseError: if ``to_stage`` is ``published`` and the course has
        no lessons (matches the existing publish-toggle endpoint gate).

    The function does NOT commit — callers control the transaction
    boundary so the audit row and the course mutation land atomically
    with whatever else the caller is doing.
    """
    # SQLite returns the enum column as a raw ``str`` even when declared
    # ``native_enum=False``; PostgreSQL adapts cleanly. Coerce defensively
    # so the lookup table + the audit-row write both see the enum.
    if isinstance(course.lifecycle_stage, str):
        course.lifecycle_stage = CourseLifecycleStage(course.lifecycle_stage)
    current = course.lifecycle_stage
    if not is_transition_allowed(current, to_stage):
        raise ValueError(
            f"Disallowed course lifecycle transition: {current.value} -> {to_stage.value}"
        )

    if to_stage == CourseLifecycleStage.PUBLISHED:
        if not await _course_has_lessons(db, course.id):
            raise EmptyCourseError(
                "Cannot publish an empty course. Add at least one module "
                "with at least one lesson before publishing."
            )

    now = datetime.now(timezone.utc)

    # Audit row first so a downstream commit failure on the course mutation
    # doesn't leave a Course updated without a transition record. Both flush
    # to the same session, so the caller's commit lands them together.
    transition = CourseStageTransition(
        course_id=course.id,
        from_stage=current,
        to_stage=to_stage,
        actor_id=actor.id,
        note=note,
    )
    db.add(transition)

    course.lifecycle_stage = to_stage
    if to_stage == CourseLifecycleStage.PUBLISHED:
        course.last_reviewed_at = now
        course.last_reviewed_by_id = actor.id
        course.review_due_at = compute_review_due(now)

    # Compat shim: keep legacy ``is_published`` mirroring ``lifecycle_stage``
    # so the patron-facing ``GET /learning/courses`` filter keeps working
    # while we migrate readers off the bool. PR-C4 will drop the column +
    # the shim. Inline here (not a SQLAlchemy event hook) so the service
    # remains the single mutation point — every code path that goes
    # through ``transition_course_stage`` gets the mirror for free.
    course.is_published = to_stage == CourseLifecycleStage.PUBLISHED

    await db.flush()
    return course
