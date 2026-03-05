"""
Background tasks for ebook access card management.
Handles monthly resets, expiration checking, and renewal reminders.
"""
from datetime import datetime, timezone, timedelta
from typing import Optional
import logging

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.ebook_access_card import EbookAccessCard, EbookCardStatus
from ..core.database import get_db
from ..core.email import send_email

logger = logging.getLogger(__name__)


async def reset_monthly_borrows(db: AsyncSession) -> dict:
    """
    Reset borrows_this_month counters to 0 on the 1st of each month.
    Called by scheduler at 00:00 UTC on the 1st.
    """
    try:
        # Get all active cards
        query = select(EbookAccessCard).where(
            EbookAccessCard.status == EbookCardStatus.ACTIVE
        )
        result = await db.execute(query)
        cards = result.scalars().all()

        count = 0
        for card in cards:
            if hasattr(card, 'borrows_this_month'):
                card.borrows_this_month = 0
                count += 1

        await db.commit()
        logger.info(f"Reset monthly borrow counters for {count} active cards")

        return {
            "status": "success",
            "cards_reset": count,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"Failed to reset monthly borrows: {str(e)}")
        await db.rollback()
        return {
            "status": "error",
            "message": str(e),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }


async def expire_and_notify_cards(db: AsyncSession) -> dict:
    """
    Check for expired cards and send renewal reminders to users.
    Also send notifications to users with cards expiring in the next 7 days.
    Called by scheduler daily.
    """
    try:
        now = datetime.now(timezone.utc)
        expired_count = 0
        reminded_count = 0

        # 1. Expire cards past their expiration date
        query = select(EbookAccessCard).where(
            and_(
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
                EbookAccessCard.expires_at < now,
            )
        )
        result = await db.execute(query)
        expired_cards = result.scalars().all()

        for card in expired_cards:
            card.status = EbookCardStatus.EXPIRED
            expired_count += 1

            # Send expiration notification
            if card.user and card.user.email:
                await send_email(
                    to=card.user.email,
                    subject="Your Ebook Access Card Has Expired",
                    template="ebook_card_expired",
                    context={
                        "user_name": card.user.display_name or card.user.email,
                        "card_number": card.card_number,
                        "tier": card.tier,
                        "renewal_url": f"https://littleschitt.com/indie/vault/subscribe",
                    },
                )

        # 2. Send renewal reminders to cards expiring in 7 days
        reminder_date = now + timedelta(days=7)
        query = select(EbookAccessCard).where(
            and_(
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
                EbookAccessCard.expires_at <= reminder_date,
                EbookAccessCard.expires_at > now,
            )
        )
        result = await db.execute(query)
        expiring_soon = result.scalars().all()

        for card in expiring_soon:
            if card.user and card.user.email:
                days_left = (card.expires_at - now).days
                await send_email(
                    to=card.user.email,
                    subject=f"Your Ebook Access Card Expires in {days_left} Days",
                    template="ebook_card_renewal_reminder",
                    context={
                        "user_name": card.user.display_name or card.user.email,
                        "card_number": card.card_number,
                        "tier": card.tier,
                        "days_left": days_left,
                        "renewal_url": f"https://littleschitt.com/indie/vault/subscribe",
                    },
                )
                reminded_count += 1

        await db.commit()
        logger.info(
            f"Expired {expired_count} cards, sent {reminded_count} renewal reminders"
        )

        return {
            "status": "success",
            "expired": expired_count,
            "reminders_sent": reminded_count,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"Failed to expire and notify cards: {str(e)}")
        await db.rollback()
        return {
            "status": "error",
            "message": str(e),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }


async def send_monthly_digest(db: AsyncSession) -> dict:
    """
    Send monthly reading digest to Standard and Unlimited tier subscribers.
    Called on the 1st of each month.
    """
    try:
        # Get all active Standard and Unlimited cards
        query = select(EbookAccessCard).where(
            and_(
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
                EbookAccessCard.tier.in_(["standard", "unlimited"]),
            )
        )
        result = await db.execute(query)
        cards = result.scalars().all()

        sent_count = 0
        for card in cards:
            if card.user and card.user.email:
                # TODO: Get user's reading stats and recent borrows
                await send_email(
                    to=card.user.email,
                    subject="Your Monthly Reading Digest",
                    template="monthly_reading_digest",
                    context={
                        "user_name": card.user.display_name or card.user.email,
                        "card_number": card.card_number,
                        "tier": card.tier,
                        # Add reading stats here
                    },
                )
                sent_count += 1

        logger.info(f"Sent {sent_count} monthly digests")
        return {
            "status": "success",
            "digests_sent": sent_count,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"Failed to send monthly digests: {str(e)}")
        return {
            "status": "error",
            "message": str(e),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
