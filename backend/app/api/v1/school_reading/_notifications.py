# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Librarian notifications for teacher-driven school_reading actions.

Wraps the in-app ``Notification`` row write + Resend email fan-out so that
the seven teacher-facing routes in ``family_engagement.py`` can call one
function. Notify failures NEVER bubble: the user action is the source of
truth, the helper just logs.

Why a separate module (not ``_shared.py``):
- ``_shared.py`` is auth/scope helpers, intentionally narrow + already
  imported by every sub-router. Putting model + email imports there
  thickens the import graph for routes that don't notify.

Recipient resolution (see CLAUDE memo
``feedback_l30_navconfig_patron_only``-style ``role`` thinking):
- Librarian users (LIBRARY_ADMIN / STAFF / ADMIN / SUPER_ADMIN / DIRECTOR)
  are library-wide, not per-school: ``User.school_id`` is teacher-only.
  So broadcasts go to every active staff-level user UNLESS
  ``target_user_id`` overrides (e.g. the slot's ``librarian_id``).

In-app notification type:
- We reuse ``NotificationType.EVENT_UPDATED`` -- a pre-existing PG enum
  value -- exactly as ``claims_returned_service.py`` does. Adding a new
  enum value requires alembic, which is out of scope.

Skip-noise (cancel within grace window):
- ``NOTIFY_CANCEL_GRACE_SECONDS`` is the module-level config constant.
  When a teacher cancels a booking they made <60s ago, we skip the email
  so librarians aren't pinged for fat-finger fixes. The in-app notification
  is also skipped in this window -- both channels are about awareness, and
  a noisy in-app feed is just as bad as a noisy inbox.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....models.notification import (
    Notification,
    NotificationStatus,
    NotificationType,
)
from ....models.outreach import OutreachPartner
from ....models.user import User, UserRole

logger = logging.getLogger(__name__)

# Grace window for cancel-noise suppression. If a teacher cancels a booking
# within this window of having made it, we skip notifying librarians.
NOTIFY_CANCEL_GRACE_SECONDS: int = 60

# Roles that should receive school_reading librarian notifications. Mirrors
# the role set used by `claims_returned_service._notify_staff_of_threat`.
_LIBRARIAN_ROLES = (
    UserRole.LIBRARY_ADMIN,
    UserRole.STAFF,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.DIRECTOR,
)


def _staff_outreach_link(frontend_url: str, school_id: int) -> str:
    """Deep link to the staff outreach page for a school. The page hashes
    the partner_id in its sidebar state; we pass the school_id as a query
    parameter so the existing list view can highlight it.
    """
    base = (frontend_url or "").rstrip("/")
    return f"{base}/staff/outreach?schoolId={school_id}"


def _action_verb(action_type: str) -> str:
    """Map an action_type slug to a human verb for the email subject."""
    return {
        "reading_list_request": "requested",
        "consultation_book": "booked",
        "consultation_cancel": "cancelled",
        "library_visit_request": "requested",
        "library_visit_cancel": "cancelled",
        "family_challenge_join": "joined",
        "training_module_complete": "completed",
    }.get(action_type, "submitted")


def _action_noun(action_type: str) -> str:
    """Map an action_type slug to a human noun for the email subject/body."""
    return {
        "reading_list_request": "a reading-list request",
        "consultation_book": "a librarian consultation",
        "consultation_cancel": "a librarian consultation",
        "library_visit_request": "a library visit",
        "library_visit_cancel": "a library visit request",
        "family_challenge_join": "a family reading challenge",
        "training_module_complete": "a training module",
    }.get(action_type, "a teacher action")


def is_within_cancel_grace(created_at: Optional[datetime]) -> bool:
    """Return True if ``created_at`` is within the cancel-noise grace window
    of now. ``None`` is treated as "outside grace" (notify normally) -- we
    can't prove fat-finger when we don't know when the booking was made.
    """
    if created_at is None:
        return False
    # Models use timezone-aware DateTime(timezone=True); coerce naive safely.
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - created_at
    return delta.total_seconds() < NOTIFY_CANCEL_GRACE_SECONDS


async def _resolve_recipients(
    db: AsyncSession,
    *,
    target_user_id: Optional[int],
) -> list[User]:
    """Return the list of librarian users to notify.

    If ``target_user_id`` is provided (e.g. a consultation slot's
    ``librarian_id``), notify only that user. Otherwise broadcast to every
    active staff-level user.
    """
    if target_user_id is not None:
        result = await db.execute(
            select(User).where(User.id == target_user_id, User.is_active == True)  # noqa: E712
        )
        user = result.scalar_one_or_none()
        return [user] if user else []

    result = await db.execute(
        select(User).where(
            User.role.in_([r.value for r in _LIBRARIAN_ROLES]),
            User.is_active == True,  # noqa: E712
        )
    )
    return list(result.scalars().all())


async def _resolve_school(
    db: AsyncSession,
    school_id: Optional[int],
) -> Optional[OutreachPartner]:
    """Best-effort school lookup. Returns None if school_id is None or row
    is missing -- we still send the notification, just with an unknown
    school name."""
    if school_id is None:
        return None
    result = await db.execute(
        select(OutreachPartner).where(OutreachPartner.id == school_id)
    )
    return result.scalar_one_or_none()


def _render_email_html(
    *,
    teacher_name: str,
    school_name: str,
    verb: str,
    noun: str,
    extra_details: Optional[str],
    deep_link: str,
) -> str:
    """Minimal inline-HTML email body. Mirrors the style of
    ``send_card_application_received`` -- no shared template required.
    """
    detail_block = (
        f'<p style="color:#5C4F3D;">{extra_details}</p>' if extra_details else ""
    )
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color:#2C1810;">Teacher action: {verb} {noun}</h2>
        <p>
            <strong>{teacher_name}</strong> at <strong>{school_name}</strong>
            {verb} {noun}.
        </p>
        {detail_block}
        <p>
            <a href="{deep_link}"
               style="display:inline-block; background-color:#D68533; color:#fff;
                      padding:10px 18px; border-radius:6px; text-decoration:none;">
                Open in staff outreach
            </a>
        </p>
        <hr style="border:none; border-top:1px solid #E5E0D8; margin:30px 0;">
        <p style="color:#8B7B6A; font-size:12px;">
            This is an automated staff notification. Reply to the teacher
            directly, or open the link above to manage the request.
        </p>
    </div>
    """


async def _notify_librarian_of_teacher_action(
    db: AsyncSession,
    *,
    teacher: User,
    school_id: Optional[int],
    action_type: str,
    payload: Optional[dict] = None,
    target_user_id: Optional[int] = None,
    booked_at: Optional[datetime] = None,
) -> None:
    """Notify librarian(s) that a teacher performed ``action_type``.

    Dispatches two channels:
      1. In-app ``Notification`` row per recipient (reuses
         ``NotificationType.EVENT_UPDATED`` -- no enum migration needed).
      2. Resend email per recipient with a unique tag per (action, user_id).

    Failures NEVER 500 the caller. Every external dispatch is wrapped in
    try/except, and the helper itself returns None on any unhandled error.

    Args:
        db: Active AsyncSession. We do NOT commit -- caller's commit covers
            the in-app rows (they participate in the same transaction).
        teacher: The acting teacher.
        school_id: The school the action targets. May be None if the action
            doesn't carry one (the school name in the email then defaults).
        action_type: A short slug. See ``_action_verb``/``_action_noun``.
        payload: Optional dict folded into ``Notification.context_data`` and
            rendered into the email body via ``extra_details``.
        target_user_id: If set, notify only this user (overrides the broadcast).
        booked_at: For cancel actions, when the underlying booking was made.
            If within ``NOTIFY_CANCEL_GRACE_SECONDS`` of now, skip-noise.
    """
    try:
        is_cancel = action_type.endswith("_cancel")
        if is_cancel and is_within_cancel_grace(booked_at):
            logger.info(
                "Skipping librarian notification: cancel within grace window",
                extra={
                    "action_type": action_type,
                    "teacher_user_id": teacher.id,
                    "booked_at": booked_at.isoformat() if booked_at else None,
                },
            )
            return

        recipients = await _resolve_recipients(db, target_user_id=target_user_id)
        if not recipients:
            logger.info(
                "No librarian recipients for teacher action",
                extra={"action_type": action_type, "school_id": school_id},
            )
            return

        school = await _resolve_school(db, school_id)
        school_name = school.name if school else "your school"
        teacher_name = getattr(teacher, "full_name", None) or teacher.email or "A teacher"
        verb = _action_verb(action_type)
        noun = _action_noun(action_type)

        # Defer settings import to runtime so test environments that stub
        # core.config don't need to provide it.
        try:
            from ....core.config import get_settings

            frontend_url = get_settings().frontend_url or ""
        except Exception:  # pragma: no cover - defensive
            frontend_url = ""
        deep_link = _staff_outreach_link(frontend_url, school_id or 0)

        subject = f"{teacher_name} {verb} {noun} at {school_name}"
        context_data = {
            "action_type": action_type,
            "teacher_user_id": teacher.id,
            "teacher_name": teacher_name,
            "school_id": school_id,
            "school_name": school_name,
            "deep_link": deep_link,
            "payload": payload or {},
        }
        extra_details = None
        if payload:
            # One line per payload field, compactly. Keep PII surface low --
            # callers should pass only action metadata (counts, dates, ids).
            extra_details = "<br>".join(
                f"<strong>{k}:</strong> {v}" for k, v in payload.items()
            )

        # --- In-app rows (one per recipient) ------------------------------
        for recipient in recipients:
            try:
                db.add(
                    Notification(
                        user_id=recipient.id,
                        notification_type=NotificationType.EVENT_UPDATED,
                        status=NotificationStatus.SENT,
                        subject=subject,
                        message=(
                            f"{teacher_name} {verb} {noun} at {school_name}."
                        ),
                        context_data=context_data,
                        sent_at=datetime.now(timezone.utc),
                    )
                )
            except Exception:  # pragma: no cover - defensive
                logger.exception(
                    "Failed to enqueue in-app notification",
                    extra={
                        "action_type": action_type,
                        "recipient_user_id": recipient.id,
                    },
                )

        # Flush the in-app rows alongside the caller's commit. The caller
        # already did `await db.commit()` before we got here, so we issue
        # a follow-up commit just for our rows.
        try:
            await db.commit()
        except Exception:
            logger.exception(
                "Failed to commit in-app librarian notification rows",
                extra={"action_type": action_type},
            )
            try:
                await db.rollback()
            except Exception:  # pragma: no cover - defensive
                pass

        # --- Email fan-out ------------------------------------------------
        # Lazy import to keep this module importable in test environments
        # that stub email/Resend.
        try:
            from ....core.email import send_email
        except Exception:  # pragma: no cover - defensive
            send_email = None  # type: ignore

        if send_email is not None:
            html = _render_email_html(
                teacher_name=teacher_name,
                school_name=school_name,
                verb=verb,
                noun=noun,
                extra_details=extra_details,
                deep_link=deep_link,
            )
            for recipient in recipients:
                if not getattr(recipient, "email", None):
                    continue
                try:
                    # Unique Resend tag name per (action, recipient) -- Resend
                    # rejects duplicate tag names within a single send, and we
                    # want per-recipient analytics.
                    tag = f"teacher_action_{action_type}_u{recipient.id}"
                    await send_email(
                        recipient.email,
                        subject,
                        html,
                        categories=[tag],
                        notification_type=f"teacher_action_{action_type}",
                    )
                except Exception:
                    logger.exception(
                        "Failed to send librarian email for teacher action",
                        extra={
                            "action_type": action_type,
                            "recipient_user_id": recipient.id,
                        },
                    )
                    # Continue with other recipients.
    except Exception:
        # Top-level safety net: notify failures must not 500 the caller.
        logger.exception(
            "Unhandled error in librarian notification helper",
            extra={"action_type": action_type},
        )
