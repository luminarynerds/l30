# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Helpers shared between alembic data migrations and their pytest coverage.

Keeping the data-mutation logic here (rather than inline in the alembic
file) lets us unit-test it before the migration runs against prod.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.learning import Course, CourseLifecycleStage, CourseStageTransition


async def backfill_course_stage_transitions(db: AsyncSession) -> int:
    """Insert one synthetic ``imported_from_pre_lifecycle`` row per published
    course that lacks any history. Idempotent: re-running inserts zero.

    Returns the number of rows inserted.

    Wave 2 / W2-E. The ``course_stage_transitions`` table was added in
    pre-Wave-1 lifecycle work but holds zero rows in prod because all 12
    published courses were direct-seeded and bypassed the transition API.
    This populates the audit log so the admin "stage history" drawer
    shows something meaningful for historical courses too.

    Uses ``created_at`` from the course as the synthetic transition
    timestamp when present, so the audit row sorts naturally with any
    future real transitions.
    """
    has_history = exists().where(
        CourseStageTransition.course_id == Course.id
    )
    result = await db.execute(
        select(Course).where(
            Course.lifecycle_stage == CourseLifecycleStage.PUBLISHED,
            ~has_history,
        )
    )
    candidates = list(result.scalars().all())
    if not candidates:
        return 0

    now = datetime.now(timezone.utc)
    for course in candidates:
        db.add(
            CourseStageTransition(
                course_id=course.id,
                from_stage=None,
                to_stage=CourseLifecycleStage.PUBLISHED,
                actor_id=None,
                note="imported_from_pre_lifecycle",
                created_at=getattr(course, "created_at", None) or now,
            )
        )
    await db.commit()
    return len(candidates)
