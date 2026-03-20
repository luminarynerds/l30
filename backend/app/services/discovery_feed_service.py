"""
Discovery Feed Service.

Provides personalized "For You" feed and "Happening Now" live activity aggregation.
SQL-based personalization (no ML). Falls back to staff-curated content for anonymous users.
"""
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.indie_author import IndieAuthor, IndieEbook, IndieEbookBorrow, BorrowStatus, EbookSubmissionStatus
from ..models.indie_engagement import (
    PatronAuthorFollow, PatronFavorite, AuthorUpdate,
)
from ..models.event import Event
from ..models.ama_session import AmaSession, AmaSessionStatus

logger = logging.getLogger(__name__)


class DiscoveryFeedService:
    """Discovery feed for the indie platform."""

    @staticmethod
    async def get_personalized_feed(
        db: AsyncSession, patron_id: int | None, page: int, limit: int
    ) -> dict:
        """
        Returns a mixed feed with feed_reason tags.
        Personalized for authenticated patrons, staff-curated fallback for anonymous.
        """
        offset = (page - 1) * limit
        items = []
        seen_ebook_ids: set[int] = set()

        if patron_id:
            # 1. New releases from followed authors (last 30 days)
            thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
            followed_ids_q = select(PatronAuthorFollow.author_id).where(
                PatronAuthorFollow.patron_id == patron_id
            )

            new_releases = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(
                    IndieEbook.author_id.in_(followed_ids_q),
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.approved_at.isnot(None),
                    IndieEbook.approved_at >= thirty_days_ago,
                )
                .order_by(IndieEbook.approved_at.desc())
                .limit(5)
            )
            for ebook in new_releases.scalars().all():
                if ebook.id not in seen_ebook_ids:
                    seen_ebook_ids.add(ebook.id)
                    items.append({
                        "type": "book",
                        "feed_reason": "followed_author",
                        "ebook_id": ebook.id,
                        "title": ebook.title,
                        "cover_url": ebook.cover_url,
                        "author_pen_name": ebook.author.pen_name if ebook.author else None,
                        "author_id": ebook.author_id,
                    })

            # 2. Updates from followed authors
            updates_result = await db.execute(
                select(AuthorUpdate)
                .options(selectinload(AuthorUpdate.author))
                .where(
                    AuthorUpdate.author_id.in_(followed_ids_q),
                    AuthorUpdate.is_draft == False,
                    AuthorUpdate.staff_approved == True,
                    AuthorUpdate.published_at.isnot(None),
                )
                .order_by(AuthorUpdate.published_at.desc())
                .limit(5)
            )
            for upd in updates_result.scalars().all():
                items.append({
                    "type": "update",
                    "feed_reason": "followed_author",
                    "update_id": upd.id,
                    "title": upd.title,
                    "body": upd.body[:200] if upd.body else None,
                    "author_pen_name": upd.author.pen_name if upd.author else None,
                    "author_id": upd.author_id,
                    "published_at": upd.published_at.isoformat() if upd.published_at else None,
                })

            # 3. Collaborative filtering: books favorited by patrons who share favorites
            my_fav_ebook_ids_q = select(PatronFavorite.ebook_id).where(
                PatronFavorite.patron_id == patron_id
            )
            similar_patron_ids_q = (
                select(PatronFavorite.patron_id)
                .where(
                    PatronFavorite.ebook_id.in_(my_fav_ebook_ids_q),
                    PatronFavorite.patron_id != patron_id,
                )
                .distinct()
                .limit(50)
            )
            cf_result = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .join(PatronFavorite, PatronFavorite.ebook_id == IndieEbook.id)
                .where(
                    PatronFavorite.patron_id.in_(similar_patron_ids_q),
                    IndieEbook.id.notin_(my_fav_ebook_ids_q),
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                )
                .group_by(IndieEbook.id)
                .order_by(func.count(PatronFavorite.id).desc())
                .limit(5)
            )
            for ebook in cf_result.scalars().all():
                if ebook.id not in seen_ebook_ids:
                    seen_ebook_ids.add(ebook.id)
                    items.append({
                        "type": "book",
                        "feed_reason": "similar_readers",
                        "ebook_id": ebook.id,
                        "title": ebook.title,
                        "cover_url": ebook.cover_url,
                        "author_pen_name": ebook.author.pen_name if ebook.author else None,
                        "author_id": ebook.author_id,
                    })

            # 4. Genre affinity: books in genres patron borrows most
            genre_result = await db.execute(
                select(IndieEbook.genre, func.count(IndieEbookBorrow.id).label("cnt"))
                .join(IndieEbookBorrow, IndieEbookBorrow.ebook_id == IndieEbook.id)
                .where(
                    IndieEbookBorrow.user_id == patron_id,
                    IndieEbook.genre.isnot(None),
                )
                .group_by(IndieEbook.genre)
                .order_by(desc("cnt"))
                .limit(3)
            )
            top_genres = [r.genre for r in genre_result.all()]

            if top_genres:
                genre_books = await db.execute(
                    select(IndieEbook)
                    .options(selectinload(IndieEbook.author))
                    .where(
                        IndieEbook.genre.in_(top_genres),
                        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                        IndieEbook.id.notin_(list(seen_ebook_ids)) if seen_ebook_ids else True,
                    )
                    .order_by(IndieEbook.total_borrows.desc())
                    .limit(5)
                )
                for ebook in genre_books.scalars().all():
                    if ebook.id not in seen_ebook_ids:
                        seen_ebook_ids.add(ebook.id)
                        items.append({
                            "type": "book",
                            "feed_reason": "genre_match",
                            "ebook_id": ebook.id,
                            "title": ebook.title,
                            "cover_url": ebook.cover_url,
                            "author_pen_name": ebook.author.pen_name if ebook.author else None,
                            "author_id": ebook.author_id,
                            "genre": ebook.genre,
                        })

        # 5. Backfill: staff picks and trending (for all users or to fill remaining slots)
        remaining = max(0, limit - len(items))
        if remaining > 0:
            backfill = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    or_(IndieEbook.is_staff_pick == True, IndieEbook.is_featured == True),
                    IndieEbook.id.notin_(list(seen_ebook_ids)) if seen_ebook_ids else True,
                )
                .order_by(IndieEbook.staff_pick_order.asc(), IndieEbook.featured_order.asc())
                .limit(remaining)
            )
            for ebook in backfill.scalars().all():
                if ebook.id not in seen_ebook_ids:
                    seen_ebook_ids.add(ebook.id)
                    items.append({
                        "type": "book",
                        "feed_reason": "staff_pick",
                        "ebook_id": ebook.id,
                        "title": ebook.title,
                        "cover_url": ebook.cover_url,
                        "author_pen_name": ebook.author.pen_name if ebook.author else None,
                        "author_id": ebook.author_id,
                    })

        # If still need more, add trending by borrows
        remaining = max(0, limit - len(items))
        if remaining > 0:
            trending = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.id.notin_(list(seen_ebook_ids)) if seen_ebook_ids else True,
                )
                .order_by(IndieEbook.total_borrows.desc())
                .limit(remaining)
            )
            for ebook in trending.scalars().all():
                if ebook.id not in seen_ebook_ids:
                    seen_ebook_ids.add(ebook.id)
                    items.append({
                        "type": "book",
                        "feed_reason": "trending",
                        "ebook_id": ebook.id,
                        "title": ebook.title,
                        "cover_url": ebook.cover_url,
                        "author_pen_name": ebook.author.pen_name if ebook.author else None,
                        "author_id": ebook.author_id,
                    })

        # Paginate
        paginated = items[offset:offset + limit]

        return {
            "items": paginated,
            "page": page,
            "limit": limit,
            "total": len(items),
        }

    @staticmethod
    async def get_happening_now(db: AsyncSession) -> dict:
        """
        Aggregates live activity signals:
        - Upcoming events (next 30 days)
        - Live AMA sessions
        - Recent author updates (last 7 days)
        - New releases (last 7 days)
        - Active reader count
        """
        now = datetime.now(timezone.utc)
        seven_days_ago = now - timedelta(days=7)
        thirty_days_ahead = now + timedelta(days=30)

        # Upcoming events
        events_result = await db.execute(
            select(Event.id, Event.title, Event.start_time, Event.is_virtual)
            .where(
                Event.start_time >= now,
                Event.start_time <= thirty_days_ahead,
                Event.is_published == True,
            )
            .order_by(Event.start_time.asc())
            .limit(3)
        )
        events = [
            {
                "id": r.id,
                "title": r.title,
                "start_time": r.start_time.isoformat() if r.start_time else None,
                "is_virtual": r.is_virtual,
            }
            for r in events_result.all()
        ]

        # Live AMAs
        live_amas_result = await db.execute(
            select(AmaSession.id, AmaSession.event_id, AmaSession.total_questions)
            .where(AmaSession.status == AmaSessionStatus.LIVE)
        )
        live_amas = [
            {
                "id": r.id,
                "event_id": r.event_id,
                "total_questions": r.total_questions,
            }
            for r in live_amas_result.all()
        ]

        # Recent updates
        updates_result = await db.execute(
            select(
                AuthorUpdate.id,
                AuthorUpdate.title,
                AuthorUpdate.published_at,
                AuthorUpdate.author_id,
            )
            .where(
                AuthorUpdate.is_draft == False,
                AuthorUpdate.staff_approved == True,
                AuthorUpdate.published_at.isnot(None),
                AuthorUpdate.published_at >= seven_days_ago,
            )
            .order_by(AuthorUpdate.published_at.desc())
            .limit(5)
        )
        recent_updates = [
            {
                "id": r.id,
                "title": r.title,
                "published_at": r.published_at.isoformat() if r.published_at else None,
                "author_id": r.author_id,
            }
            for r in updates_result.all()
        ]

        # New releases
        new_releases_result = await db.execute(
            select(IndieEbook.id, IndieEbook.title, IndieEbook.cover_url, IndieEbook.author_id)
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.approved_at.isnot(None),
                IndieEbook.approved_at >= seven_days_ago,
            )
            .order_by(IndieEbook.approved_at.desc())
            .limit(5)
        )
        new_releases = [
            {
                "id": r.id,
                "title": r.title,
                "cover_url": r.cover_url,
                "author_id": r.author_id,
            }
            for r in new_releases_result.all()
        ]

        # Active readers count
        active_result = await db.execute(
            select(func.count(IndieEbookBorrow.id)).where(
                IndieEbookBorrow.status == BorrowStatus.ACTIVE
            )
        )
        active_readers = active_result.scalar() or 0

        return {
            "events": events,
            "live_amas": live_amas,
            "recent_updates": recent_updates,
            "new_releases": new_releases,
            "active_readers": active_readers,
        }
