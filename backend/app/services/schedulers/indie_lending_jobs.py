# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Scheduled jobs for indie ebook lending -- expiry and due-soon notifications."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, select
from sqlalchemy.orm import selectinload

from ...core.config import get_settings
from ...core.database import AsyncSessionLocal
from ...core.email import send_email, COLORS
from ...core.frontend_routes import routes
from ...core.logging import get_logger
from ...models.indie_ebook_borrow import IndieEbookBorrow, BorrowStatus
from ...models.job_failure import JobSeverity
from ...models.user import User
from ..job_failure_service import JobExecutionContext

settings = get_settings()
logger = get_logger(__name__)

DUE_SOON_DAYS = 3


async def expire_overdue_indie_borrows() -> None:
    """Mark overdue indie ebook borrows as expired.

    Runs daily. Finds active borrows past due_at and flips status to expired.
    """
    async with JobExecutionContext(
        job_id="indie_borrow_expiry",
        job_name="Indie Ebook Borrow Expiry",
        severity=JobSeverity.MEDIUM,
    ) as ctx:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            result = await db.execute(
                select(IndieEbookBorrow).where(
                    and_(
                        IndieEbookBorrow.status == BorrowStatus.active,
                        IndieEbookBorrow.due_at < now,
                    )
                )
            )
            overdue = result.scalars().all()

            for borrow in overdue:
                try:
                    borrow.status = BorrowStatus.expired
                    ctx.record_success()
                except Exception as e:
                    logger.error(
                        "Error expiring indie borrow %d: %s", borrow.id, e,
                        exc_info=True,
                    )
                    ctx.record_failure(
                        error=e,
                        entity_type="indie_ebook_borrow",
                        entity_id=borrow.id,
                    )

            if overdue:
                await db.commit()

            ctx.add_metric("borrows_expired", len(overdue))
            logger.info(
                "Indie borrow expiry completed",
                extra={"borrows_expired": len(overdue)},
            )


async def send_indie_due_soon_notifications() -> None:
    """Send email notifications for indie ebook borrows due within 3 days.

    Runs daily. Only notifies once per borrow (tracks via due_soon_notified_at).
    """
    async with JobExecutionContext(
        job_id="indie_due_soon_notifications",
        job_name="Indie Ebook Due Soon Notifications",
        severity=JobSeverity.LOW,
    ) as ctx:
        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            threshold = now + timedelta(days=DUE_SOON_DAYS)

            # Active borrows due within 3 days that haven't been notified yet
            result = await db.execute(
                select(IndieEbookBorrow)
                .options(selectinload(IndieEbookBorrow.user))
                .where(
                    and_(
                        IndieEbookBorrow.status == BorrowStatus.active,
                        IndieEbookBorrow.due_at <= threshold,
                        IndieEbookBorrow.due_at > now,
                        IndieEbookBorrow.due_soon_notified_at.is_(None),
                    )
                )
            )
            borrows = result.scalars().all()

            notifications_sent = 0

            for borrow in borrows:
                try:
                    user = borrow.user
                    if not user or not user.email:
                        continue

                    days_left = max(1, (borrow.due_at - now).days)
                    day_word = "day" if days_left == 1 else "days"

                    success = await _send_due_soon_email(
                        user, borrow, days_left, day_word,
                    )

                    if success:
                        borrow.due_soon_notified_at = now
                        notifications_sent += 1

                    ctx.record_success()
                except Exception as e:
                    logger.error(
                        "Error sending due-soon notification for borrow %d: %s",
                        borrow.id, e,
                        exc_info=True,
                    )
                    ctx.record_failure(
                        error=e,
                        entity_type="indie_ebook_borrow",
                        entity_id=borrow.id,
                    )

            if notifications_sent:
                await db.commit()

            ctx.add_metric("notifications_sent", notifications_sent)
            logger.info(
                "Indie due-soon notifications completed",
                extra={"notifications_sent": notifications_sent},
            )


async def _send_due_soon_email(
    user: User,
    borrow: IndieEbookBorrow,
    days_left: int,
    day_word: str,
) -> bool:
    """Send a due-soon reminder email for an indie ebook borrow."""
    due_date = borrow.due_at.strftime("%B %d, %Y")
    subject = f"Your indie ebook borrow is due in {days_left} {day_word}"

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Borrow Due Soon</h2>
        <p>Hi {user.first_name},</p>
        <p>Your indie ebook borrow is due on <strong>{due_date}</strong>
           ({days_left} {day_word} from now).</p>
        <p>If you haven't finished reading, you can return the ebook early or
           it will be automatically returned on the due date.</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.indie_dashboard)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Borrows
            </a>
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name} - {settings.library_name}
        </p>
    </div>
    """

    try:
        return await send_email(
            user.email, subject, html_content,
            patron_id=user.id,
            notification_type="indie_due_soon",
        )
    except Exception as e:
        logger.error(
            "Failed to send indie due-soon email to user %d: %s",
            user.id, e,
            exc_info=True,
        )
        return False
