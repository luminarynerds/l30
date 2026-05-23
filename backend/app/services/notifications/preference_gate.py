# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Notification preference gate.

Single source of truth for deciding whether an outbound patron notification
should actually be delivered, based on the preferences a patron saves on the
/notifications/preferences page.

Those preferences are persisted to ``UserNotificationPreference`` (the canonical
model written by ``NotificationPreferencesService``). Senders consult this gate
before delivering so that per-channel toggles, Quiet Hours, and Digest Mode are
honored.

REQUIRED notification types (hold ready, hold expiring, overdue notice) are
always delivered: they bypass channel toggles, Quiet Hours, and Digest Mode.
This matches the frontend ``CRITICAL_NOTIFICATION_TYPES`` constant and the
explicit promise on the preferences page that urgent notices always send.

Digest Mode: when a patron has Digest Mode enabled, ``should_send_email``
suppresses the immediate email AND -- if the caller passes digest content
(``summary``) -- enqueues a row in ``notification_digest_queue``. The
scheduled ``send_notification_digests`` job later batches those rows into one
summary email at the patron's cadence. Callers that do not pass ``summary``
keep the suppress-only behavior, so this is backward compatible.

Timezone NOTE: Quiet Hours start/end and quiet days are evaluated against
server time (UTC). Per-patron timezone is a known follow-up; see the PR.
"""

import logging
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.notification import NotificationDigestQueue
from ...models.notification_preference import UserNotificationPreference
from ...models.user import User

logger = logging.getLogger(__name__)


# Notification types that must ALWAYS be delivered regardless of channel
# toggles, Quiet Hours, or Digest Mode. Must stay in sync with the frontend
# CRITICAL_NOTIFICATION_TYPES (NotificationPreferencesPage.tsx).
REQUIRED_NOTIFICATION_TYPES: frozenset[str] = frozenset(
    {"hold_ready", "hold_expiring", "overdue_notice"}
)


def _parse_hhmm(value: str) -> tuple[int, int] | None:
    """Parse an 'HH:MM' string into (hour, minute), or None if malformed."""
    try:
        hh, mm = value.split(":")
        h, m = int(hh), int(mm)
        if 0 <= h <= 23 and 0 <= m <= 59:
            return h, m
    except (ValueError, AttributeError):
        pass
    return None


def _in_quiet_hours(pref: UserNotificationPreference, now: datetime) -> bool:
    """Return True if ``now`` falls inside the patron's Quiet Hours window.

    Handles windows that wrap past midnight (start > end) and only applies on
    days listed in ``quiet_hours_days`` (0=Monday .. 6=Sunday).
    """
    if not pref.quiet_hours_enabled:
        return False

    days = pref.quiet_hours_days or [0, 1, 2, 3, 4, 5, 6]
    if now.weekday() not in days:
        return False

    start = _parse_hhmm(pref.quiet_hours_start or "22:00")
    end = _parse_hhmm(pref.quiet_hours_end or "08:00")
    if start is None or end is None:
        return False

    now_minutes = now.hour * 60 + now.minute
    start_minutes = start[0] * 60 + start[1]
    end_minutes = end[0] * 60 + end[1]

    if start_minutes == end_minutes:
        # Zero-length window: never quiet.
        return False
    if start_minutes < end_minutes:
        # Same-day window, e.g. 09:00 -> 17:00.
        return start_minutes <= now_minutes < end_minutes
    # Wrapping window, e.g. 22:00 -> 08:00.
    return now_minutes >= start_minutes or now_minutes < end_minutes


async def _enqueue_digest_item(
    db: AsyncSession,
    user_id: int,
    notification_type: str,
    summary: str,
    context_data: dict | None,
    dedup_key: str,
) -> None:
    """Add (or no-op-merge) one pending item to a patron's digest queue.

    The ``(user_id, notification_type, dedup_key)`` unique constraint makes a
    re-enqueue of the same source event idempotent: a sweep that runs twice in
    one digest window will not list the item twice. The flush is wrapped in a
    SAVEPOINT so a unique-violation does not poison the caller's transaction.
    """
    item = NotificationDigestQueue(
        user_id=user_id,
        notification_type=notification_type,
        summary=summary[:500],
        context_data=context_data,
        dedup_key=(dedup_key or "")[:128],
    )
    try:
        async with db.begin_nested():
            db.add(item)
            await db.flush()
    except Exception:
        # Most likely a duplicate (already queued this event). Suppression is
        # still correct -- the patron will get the already-queued copy.
        logger.debug(
            "Digest item not enqueued (likely duplicate)",
            extra={"user_id": user_id, "notification_type": notification_type},
        )


async def should_send_email(
    user_id: int,
    notification_type: str,
    db: AsyncSession,
    *,
    now: datetime | None = None,
    summary: str | None = None,
    context_data: dict | None = None,
    dedup_key: str | None = None,
) -> bool:
    """Decide whether an email notification of ``notification_type`` may be sent.

    REQUIRED types always return True. Otherwise the patron's canonical
    preferences are consulted:
      * email channel toggled off -> False
      * Digest Mode enabled -> False; if ``summary`` is given, the item is also
        enqueued for the batched digest email
      * inside Quiet Hours -> False

    Digest batching: pass ``summary`` (a short human-readable line) and
    optionally ``dedup_key`` (the source entity id, for idempotency) so a
    digest-mode patron receives a batched summary instead of nothing. Callers
    that omit ``summary`` keep the plain suppress behavior.

    Fails open: if preferences cannot be loaded, returns True so a transient
    error never silently drops a notification.
    """
    if notification_type in REQUIRED_NOTIFICATION_TYPES:
        return True

    try:
        stmt = select(UserNotificationPreference).where(
            UserNotificationPreference.user_id == user_id
        )
        result = await db.execute(stmt)
        pref = result.scalar_one_or_none()
    except Exception:
        logger.warning(
            "Notification preference lookup failed; failing open",
            extra={"user_id": user_id, "notification_type": notification_type},
            exc_info=True,
        )
        return True

    if pref is None:
        # No saved preferences: defaults allow email (matches the UI default).
        return True

    channels = pref.channel_preferences or {}
    type_prefs = channels.get(notification_type, {})

    if type_prefs.get("email", True) is False:
        return False

    if pref.digest_enabled:
        # Digest Mode: suppress the immediate per-event email. When the caller
        # supplies digest content, enqueue it for the batched summary email
        # built by the send_notification_digests job.
        if summary is not None:
            await _enqueue_digest_item(
                db, user_id, notification_type, summary, context_data, dedup_key or ""
            )
        return False

    if _in_quiet_hours(pref, now or datetime.now(timezone.utc)):
        return False

    return True


async def should_send_email_by_email(
    email: str | None,
    notification_type: str,
    db: AsyncSession,
    *,
    now: datetime | None = None,
    summary: str | None = None,
    context_data: dict | None = None,
    dedup_key: str | None = None,
) -> bool:
    """Email-resolve variant of ``should_send_email`` for callers without a user_id.

    Used by senders whose source row keys patrons by email rather than user_id
    (e.g. ``EventRegistration.patron_email`` — registration is open to
    non-account holders). The patron's email is resolved to a User row via a
    case-insensitive match; if found, the call delegates to ``should_send_email``
    so the same channel-toggle / Quiet Hours / Digest Mode rules apply.

    If no matching user is found, the registration is a true guest with no
    preferences to honor and the send is allowed (returns True). REQUIRED
    types short-circuit to True without needing a lookup.

    Fails open: if the lookup itself errors, returns True so a transient DB
    issue never silently drops a notification.
    """
    if notification_type in REQUIRED_NOTIFICATION_TYPES:
        return True

    if not email:
        return True

    try:
        normalized = email.strip().lower()
        stmt = select(User.id).where(func.lower(User.email) == normalized)
        result = await db.execute(stmt)
        user_id = result.scalar_one_or_none()
    except Exception:
        logger.warning(
            "User-by-email lookup failed; failing open",
            extra={"notification_type": notification_type},
            exc_info=True,
        )
        return True

    if user_id is None:
        # Guest registration -- no account, no preferences to honor.
        return True

    return await should_send_email(
        user_id,
        notification_type,
        db,
        now=now,
        summary=summary,
        context_data=context_data,
        dedup_key=dedup_key,
    )
