"""
Indie Ebook Borrowing Service

Handles ebook borrow operations, returns, rating, and waitlist management.
Manages the lending lifecycle for indie ebooks.
"""

import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookBorrow, IndieEbookWaitlist,
    BorrowStatus
)
from .indie_royalty_service import RoyaltyCalculationService

logger = logging.getLogger(__name__)


class IndieLendingService:
    """Service for managing indie ebook lending operations."""

    async def borrow_ebook(
        self,
        ebook: IndieEbook,
        user_id: int,
        db: AsyncSession
    ) -> IndieEbookBorrow:
        """
        Borrow an ebook if available.
        Creates a royalty transaction for the author.
        """
        if not ebook.is_available:
            raise ValueError("This ebook is not available for borrowing")

        # Check if user already has this book borrowed
        existing = await db.execute(
            select(IndieEbookBorrow).where(
                IndieEbookBorrow.ebook_id == ebook.id,
                IndieEbookBorrow.user_id == user_id,
                IndieEbookBorrow.status == BorrowStatus.ACTIVE
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError("You have already borrowed this ebook")

        # Create borrow record
        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=user_id,
            due_at=datetime.now(timezone.utc) + timedelta(days=ebook.borrow_duration_days),
            access_token=secrets.token_urlsafe(32),
            status=BorrowStatus.ACTIVE
        )

        # Update ebook stats
        ebook.current_borrows += 1
        ebook.total_borrows += 1

        # Update author stats
        author = await db.get(IndieAuthor, ebook.author_id)
        if author:
            author.total_borrows += 1

        db.add(borrow)
        await db.commit()
        await db.refresh(borrow)

        # Create royalty transaction
        try:
            await RoyaltyCalculationService.create_royalty_transaction(
                borrow=borrow,
                ebook=ebook,
                author=author,
                db=db,
                notes=f"Checkout of '{ebook.title}' by user #{user_id}"
            )
        except Exception as e:
            logger.error("Failed to create royalty transaction for borrow %s: %s", borrow.id, e)

        # Notify LiberLibrary (fire-and-forget)
        if ebook.liberlibrary_ebook_id:
            try:
                from .liberlibrary_client import get_liberlibrary_client
                from ..utils.patron_hash import generate_patron_hash
                client = get_liberlibrary_client()
                result = await client.borrow_indie(ebook.liberlibrary_ebook_id, generate_patron_hash(user_id))
                liberlibrary_borrow_id = result.get("borrow_id")
                if liberlibrary_borrow_id:
                    borrow.liberlibrary_borrow_id = liberlibrary_borrow_id
                    await db.commit()
                logger.info("Notified LiberLibrary of indie borrow: ebook=%d, liberlibrary_id=%d", ebook.id, ebook.liberlibrary_ebook_id)
            except Exception as e:
                logger.warning("Failed to notify LiberLibrary of indie borrow: %s", e)

        return borrow

    async def return_ebook(
        self,
        borrow: IndieEbookBorrow,
        rating: Optional[int],
        db: AsyncSession,
        review_text: Optional[str] = None,
    ) -> IndieEbookBorrow:
        """
        Return a borrowed ebook.
        """
        if borrow.status != BorrowStatus.ACTIVE:
            raise ValueError("This borrow is not active")

        borrow.status = BorrowStatus.RETURNED
        borrow.returned_at = datetime.now(timezone.utc)
        borrow.rating = rating
        borrow.review_text = review_text

        # Update ebook stats
        ebook = await db.get(IndieEbook, borrow.ebook_id)
        if ebook:
            ebook.current_borrows = max(0, ebook.current_borrows - 1)

            # Update rating
            if rating:
                total_rating = (ebook.average_rating or 0) * ebook.rating_count + rating
                ebook.rating_count += 1
                ebook.average_rating = total_rating / ebook.rating_count

        await db.commit()
        await db.refresh(borrow)

        # Notify LiberLibrary of return (fire-and-forget)
        if borrow.liberlibrary_borrow_id:
            try:
                from .liberlibrary_client import get_liberlibrary_client
                from ..utils.patron_hash import generate_patron_hash
                client = get_liberlibrary_client()
                await client.return_indie(borrow.liberlibrary_borrow_id, generate_patron_hash(borrow.user_id))
                logger.info("Notified LiberLibrary of indie return: borrow=%d, liberlibrary_borrow_id=%d", borrow.id, borrow.liberlibrary_borrow_id)
            except Exception as e:
                logger.warning("Failed to notify LiberLibrary of indie return: %s", e)

        # Check waitlist — only if ebook was found
        if ebook:
            await self._process_waitlist(ebook.id, db)

        return borrow

    async def _process_waitlist(self, ebook_id: int, db: AsyncSession):
        """Process waitlist when a copy becomes available."""
        # Get next person in waitlist
        result = await db.execute(
            select(IndieEbookWaitlist).where(
                IndieEbookWaitlist.ebook_id == ebook_id,
                IndieEbookWaitlist.notified_at.is_(None)
            ).order_by(IndieEbookWaitlist.position).limit(1)
        )
        waitlist_entry = result.scalar_one_or_none()

        if waitlist_entry:
            # Mark as notified (in production, send email)
            waitlist_entry.notified_at = datetime.now(timezone.utc)
            waitlist_entry.notification_expires_at = datetime.now(timezone.utc) + timedelta(hours=48)
            await db.commit()
            logger.info("Notified user %s about available ebook %s", waitlist_entry.user_id, ebook_id)

    async def join_waitlist(
        self,
        ebook_id: int,
        user_id: int,
        db: AsyncSession
    ) -> IndieEbookWaitlist:
        """Add user to waitlist for an ebook."""
        # Get current max position
        result = await db.execute(
            select(func.max(IndieEbookWaitlist.position)).where(
                IndieEbookWaitlist.ebook_id == ebook_id
            )
        )
        max_pos = result.scalar() or 0

        entry = IndieEbookWaitlist(
            ebook_id=ebook_id,
            user_id=user_id,
            position=max_pos + 1
        )

        db.add(entry)
        await db.commit()
        await db.refresh(entry)

        return entry

    async def expire_overdue_borrows(self, db: AsyncSession) -> int:
        """
        Mark overdue borrows as expired.
        Should be run periodically (e.g., daily cron).
        """
        result = await db.execute(
            select(IndieEbookBorrow).where(
                IndieEbookBorrow.status == BorrowStatus.ACTIVE,
                IndieEbookBorrow.due_at < datetime.now(timezone.utc)
            )
        )
        overdue = result.scalars().all()

        count = 0
        for borrow in overdue:
            borrow.status = BorrowStatus.EXPIRED

            # Update ebook current borrows
            ebook = await db.get(IndieEbook, borrow.ebook_id)
            if ebook:
                ebook.current_borrows = max(0, ebook.current_borrows - 1)

                # Log activity for the patron's reading shelf feed
                try:
                    from .reading_activity_service import ReadingActivityService
                    await ReadingActivityService.log_ebook_expired(
                        db,
                        user_id=borrow.user_id,
                        title=ebook.title,
                    )
                except Exception:
                    logger.warning(
                        "Failed to log ebook_expired activity for user %s",
                        borrow.user_id,
                    )

            count += 1

        if count > 0:
            await db.commit()
            logger.info("Expired %s overdue indie ebook borrows", count)

        return count


# Singleton instance
_lending_service: Optional[IndieLendingService] = None


def get_lending_service() -> IndieLendingService:
    global _lending_service
    if _lending_service is None:
        _lending_service = IndieLendingService()
    return _lending_service
