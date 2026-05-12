# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Reading-program patron notifications.

Foundation pass for P2-6. This module **writes Notification rows** (the
queueable internal model) but does **not** send email yet. The follow-up
PR will add three SendGrid templates and a worker that picks up rows
where ``notification_type LIKE 'reading_program_%'`` and ``status =
PENDING`` and dispatches them. Until that ships:

* The row's ``status`` is left at ``PENDING`` and never transitions.
* ``subject`` and ``message`` are populated with reasonable plaintext
  defaults so a "send raw text" worker can ship the row as-is if needed.
* In-app delivery is unaffected -- the live notification feed already
  reads from a sibling table (``PatronNotification``).

What this module ships:

* :func:`maybe_send_progress_nudge` -- fires when a registration crosses
  a goal threshold (50 percent, 80 percent). Dedup is keyed on
  ``(user_id, notification_type, context_data->>'registration_id',
  context_data->>'threshold')`` so a patron only ever gets one nudge per
  threshold per registration.

Out of scope for this PR (tracked in the design doc at
``docs/superpowers/specs/2026-05-12-l30-reading-program-notifications-spec.md``):

* Streak alerts (need a nightly job).
* Prize unlock notifications (need an upstream "prize earned" trigger
  the codebase does not have today).
* SendGrid templates and an outbound worker.
* COPPA parent-notify routing for minor patrons.
"""

import logging
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import Notification, NotificationStatus, NotificationType
from app.models.reading import (
    ReadingLogEntry,
    ReadingProgram,
    ReadingRegistration,
)
from app.services.notification_preferences_service import (
    NotificationPreferencesService,
)

logger = logging.getLogger(__name__)

# Order matters: higher thresholds tested first so we pick the maximum
# crossed in one pass.
PROGRESS_THRESHOLDS = (80, 50)


async def maybe_send_progress_nudge(
    db: AsyncSession, registration_id: int
) -> Optional[Notification]:
    """Fire a progress nudge if the registration just crossed a threshold.

    Idempotent: if a Notification of the same type already exists for the
    same registration + threshold, this is a no-op and returns ``None``.

    Returns the created Notification on a fire, ``None`` otherwise.
    """
    registration = await db.get(ReadingRegistration, registration_id)
    if registration is None:
        return None

    program = await db.get(ReadingProgram, registration.program_id)
    if program is None or not registration.goal_target:
        return None

    pct = await _compute_completion_pct(db, registration, program)
    threshold = _highest_crossed(pct)
    if threshold is None:
        return None

    if not await _user_opted_in(db, registration.user_id):
        logger.debug(
            "rp-notify: user=%s opted out of reading_program; skipping nudge",
            registration.user_id,
        )
        return None

    if await _already_sent(db, registration, threshold):
        return None

    return await _insert_progress_nudge(db, registration, program, threshold, pct)


async def _compute_completion_pct(
    db: AsyncSession,
    registration: ReadingRegistration,
    program: ReadingProgram,
) -> float:
    """Per-registration completion percentage for the program's goal metric."""
    from sqlalchemy import func

    metric_col = {
        "minutes": func.coalesce(func.sum(ReadingLogEntry.minutes_read), 0),
        "books": func.coalesce(func.sum(ReadingLogEntry.books_read), 0),
        "pages": func.coalesce(func.sum(ReadingLogEntry.pages_read), 0),
    }.get(program.reading_goal_type)

    if metric_col is None or not registration.goal_target:
        return 0.0

    total = (
        await db.execute(
            select(metric_col).where(
                ReadingLogEntry.registration_id == registration.id
            )
        )
    ).scalar() or 0

    return (float(total) / registration.goal_target) * 100.0


def _highest_crossed(pct: float) -> Optional[int]:
    for threshold in PROGRESS_THRESHOLDS:
        if pct >= threshold:
            return threshold
    return None


async def _user_opted_in(db: AsyncSession, user_id: int) -> bool:
    prefs = await NotificationPreferencesService.get_preferences(user_id, db)
    for entry in prefs.preferences:
        if entry.notification_type == "reading_program":
            # Honor email + in-app channels: if either is on, we still create
            # the Notification row. The send worker will pick the channel.
            return bool(entry.channel_email or entry.channel_in_app)
    # No saved preference -> default is on (matches the rest of the
    # notification_preferences_service merge logic).
    return True


async def _already_sent(
    db: AsyncSession, registration: ReadingRegistration, threshold: int
) -> bool:
    """True if this exact nudge (registration + threshold) was already created.

    We narrow by ``user_id`` + ``notification_type`` in SQL, then check the
    ``context_data`` JSON in Python rather than querying through it. The
    column is plain ``JSON`` (not ``JSONB``) so server-side filtering through
    it is finicky across versions; the per-user notification volume is
    small enough that an in-process scan is fine here.
    """
    rows = (
        (
            await db.execute(
                select(Notification).where(
                    Notification.user_id == registration.user_id,
                    Notification.notification_type
                    == NotificationType.READING_PROGRAM_PROGRESS_NUDGE,
                )
            )
        )
        .scalars()
        .all()
    )
    for n in rows:
        ctx = n.context_data or {}
        if (
            ctx.get("registration_id") == registration.id
            and ctx.get("threshold") == threshold
        ):
            return True
    return False


async def try_send_progress_nudge_safe(
    db: AsyncSession, registration_id: int
) -> Optional[Notification]:
    """Wrapper that callers in the API layer use.

    Commits the new Notification row on success. Swallows every exception so
    a failure here can never bubble up and 500 the log-entry create call.
    """
    try:
        notification = await maybe_send_progress_nudge(db, registration_id)
        if notification is not None:
            await db.commit()
        return notification
    except Exception:  # noqa: BLE001 -- best-effort side channel
        logger.exception(
            "rp-notify: progress nudge failed for registration=%s",
            registration_id,
        )
        try:
            await db.rollback()
        except Exception:  # noqa: BLE001
            pass
        return None


async def _insert_progress_nudge(
    db: AsyncSession,
    registration: ReadingRegistration,
    program: ReadingProgram,
    threshold: int,
    pct: float,
) -> Notification:
    subject = f"You're {threshold}% to your {program.name} goal!"
    message = (
        f"Nice work -- you've logged {round(pct)}% of your reading goal for "
        f"\"{program.name}\". Keep it up!"
    )
    notification = Notification(
        user_id=registration.user_id,
        notification_type=NotificationType.READING_PROGRAM_PROGRESS_NUDGE,
        status=NotificationStatus.PENDING,
        subject=subject,
        message=message,
        context_data={
            "program_id": program.id,
            "registration_id": registration.id,
            "threshold": threshold,
            "completion_pct": round(pct, 2),
        },
    )
    db.add(notification)
    await db.flush()
    return notification
