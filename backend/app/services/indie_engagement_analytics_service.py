"""
Indie Engagement Analytics Service.

Real timeseries analytics for the author dashboard, replacing the hardcoded scaffold.
All methods are static and take an AsyncSession + author_id.
"""
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, func, case, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import IndieAuthor, IndieEbook, IndieEbookBorrow, RoyaltyTransaction, BorrowStatus
from ..models.indie_engagement import (
    PatronAuthorFollow, PatronFavorite, ReadingListItem,
    AuthorUpdate, UpdateReaction,
)
from ..models.event import Event
from ..models.event_registration import EventRegistration
from ..models.ama_session import AmaSession, AmaQuestion

logger = logging.getLogger(__name__)


def _period_to_trunc(period: str) -> str:
    """Map period string to PostgreSQL date_trunc interval."""
    return {"day": "day", "week": "week", "month": "month"}.get(period, "week")


def _period_to_lookback(period: str) -> timedelta:
    """Map period string to how far back to look."""
    return {
        "day": timedelta(days=30),
        "week": timedelta(weeks=12),
        "month": timedelta(days=365),
    }.get(period, timedelta(weeks=12))


class IndieEngagementAnalyticsService:
    """Engagement-platform analytics for indie authors."""

    @staticmethod
    async def get_borrow_timeseries(
        db: AsyncSession, author_id: int, period: str, book_id: int | None = None
    ) -> dict:
        """Returns {period, timeseries: [{date, count}], total}."""
        trunc = _period_to_trunc(period)
        lookback = _period_to_lookback(period)
        since = datetime.now(timezone.utc) - lookback

        # Get author's ebook IDs
        if book_id:
            ebook_ids_q = select(IndieEbook.id).where(
                IndieEbook.id == book_id, IndieEbook.author_id == author_id
            )
        else:
            ebook_ids_q = select(IndieEbook.id).where(IndieEbook.author_id == author_id)

        ebook_ids_result = await db.execute(ebook_ids_q)
        ebook_ids = [r[0] for r in ebook_ids_result.all()]

        if not ebook_ids:
            return {"period": period, "timeseries": [], "total": 0}

        result = await db.execute(
            select(
                func.date_trunc(trunc, IndieEbookBorrow.borrowed_at).label("bucket"),
                func.count(IndieEbookBorrow.id).label("cnt"),
            )
            .where(
                IndieEbookBorrow.ebook_id.in_(ebook_ids),
                IndieEbookBorrow.borrowed_at >= since,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
        rows = result.all()

        timeseries = [{"date": r.bucket.strftime("%Y-%m-%d"), "count": r.cnt} for r in rows]
        total = sum(r.cnt for r in rows)

        return {"period": period, "timeseries": timeseries, "total": total}

    @staticmethod
    async def get_follower_timeseries(db: AsyncSession, author_id: int, period: str) -> dict:
        """Returns {total, timeseries: [{date, count}]}."""
        trunc = _period_to_trunc(period)
        lookback = _period_to_lookback(period)
        since = datetime.now(timezone.utc) - lookback

        # Total followers
        total_result = await db.execute(
            select(func.count(PatronAuthorFollow.id)).where(
                PatronAuthorFollow.author_id == author_id
            )
        )
        total = total_result.scalar() or 0

        # Timeseries of new follows
        result = await db.execute(
            select(
                func.date_trunc(trunc, PatronAuthorFollow.followed_at).label("bucket"),
                func.count(PatronAuthorFollow.id).label("cnt"),
            )
            .where(
                PatronAuthorFollow.author_id == author_id,
                PatronAuthorFollow.followed_at >= since,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
        rows = result.all()
        timeseries = [{"date": r.bucket.strftime("%Y-%m-%d"), "count": r.cnt} for r in rows]

        return {"total": total, "timeseries": timeseries}

    @staticmethod
    async def get_top_books(
        db: AsyncSession, author_id: int, sort_by: str = "borrows", limit: int = 10
    ) -> list[dict]:
        """Returns [{ebook_id, title, cover_url, borrows, favorites, avg_rating, earnings}]."""
        # Get author's ebooks with aggregated stats
        ebooks_result = await db.execute(
            select(IndieEbook).where(IndieEbook.author_id == author_id)
        )
        ebooks = ebooks_result.scalars().all()

        books = []
        for ebook in ebooks:
            # Favorites count
            fav_result = await db.execute(
                select(func.count(PatronFavorite.id)).where(PatronFavorite.ebook_id == ebook.id)
            )
            favorites = fav_result.scalar() or 0

            # Earnings
            earn_result = await db.execute(
                select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0.0)).where(
                    RoyaltyTransaction.ebook_id == ebook.id
                )
            )
            earnings = float(earn_result.scalar() or 0.0)

            books.append({
                "ebook_id": ebook.id,
                "title": ebook.title,
                "cover_url": ebook.cover_url,
                "borrows": ebook.total_borrows or 0,
                "favorites": favorites,
                "avg_rating": ebook.average_rating,
                "earnings": earnings,
            })

        # Sort
        sort_key = {
            "borrows": lambda b: b["borrows"],
            "favorites": lambda b: b["favorites"],
            "ratings": lambda b: b["avg_rating"] or 0,
            "earnings": lambda b: b["earnings"],
        }.get(sort_by, lambda b: b["borrows"])

        books.sort(key=sort_key, reverse=True)
        return books[:limit]

    @staticmethod
    async def get_engagement_summary(db: AsyncSession, author_id: int, period: str) -> dict:
        """Returns {favorites, reading_list_appearances, update_reactions, new_followers}."""
        lookback = _period_to_lookback(period)
        since = datetime.now(timezone.utc) - lookback

        # Get author's ebook IDs
        ebook_ids_result = await db.execute(
            select(IndieEbook.id).where(IndieEbook.author_id == author_id)
        )
        ebook_ids = [r[0] for r in ebook_ids_result.all()]

        # Favorites in period
        favorites = 0
        if ebook_ids:
            fav_result = await db.execute(
                select(func.count(PatronFavorite.id)).where(
                    PatronFavorite.ebook_id.in_(ebook_ids),
                    PatronFavorite.favorited_at >= since,
                )
            )
            favorites = fav_result.scalar() or 0

        # Reading list appearances in period
        reading_list_appearances = 0
        if ebook_ids:
            rl_result = await db.execute(
                select(func.count(ReadingListItem.id)).where(
                    ReadingListItem.ebook_id.in_(ebook_ids),
                    ReadingListItem.added_at >= since,
                )
            )
            reading_list_appearances = rl_result.scalar() or 0

        # Update reactions in period
        update_ids_result = await db.execute(
            select(AuthorUpdate.id).where(AuthorUpdate.author_id == author_id)
        )
        update_ids = [r[0] for r in update_ids_result.all()]

        update_reactions = 0
        if update_ids:
            react_result = await db.execute(
                select(func.count(UpdateReaction.id)).where(
                    UpdateReaction.update_id.in_(update_ids),
                    UpdateReaction.reacted_at >= since,
                )
            )
            update_reactions = react_result.scalar() or 0

        # New followers in period
        follow_result = await db.execute(
            select(func.count(PatronAuthorFollow.id)).where(
                PatronAuthorFollow.author_id == author_id,
                PatronAuthorFollow.followed_at >= since,
            )
        )
        new_followers = follow_result.scalar() or 0

        return {
            "favorites": favorites,
            "reading_list_appearances": reading_list_appearances,
            "update_reactions": update_reactions,
            "new_followers": new_followers,
        }

    @staticmethod
    async def get_earnings_timeseries(db: AsyncSession, author_id: int, period: str) -> dict:
        """Returns {period, timeseries: [{date, amount}], total}."""
        trunc = _period_to_trunc(period)
        lookback = _period_to_lookback(period)
        since = datetime.now(timezone.utc) - lookback

        result = await db.execute(
            select(
                func.date_trunc(trunc, RoyaltyTransaction.transaction_date).label("bucket"),
                func.sum(RoyaltyTransaction.amount).label("amt"),
            )
            .where(
                RoyaltyTransaction.author_id == author_id,
                RoyaltyTransaction.transaction_date >= since,
            )
            .group_by("bucket")
            .order_by("bucket")
        )
        rows = result.all()

        timeseries = [{"date": r.bucket.strftime("%Y-%m-%d"), "amount": float(r.amt or 0)} for r in rows]
        total = sum(float(r.amt or 0) for r in rows)

        return {"period": period, "timeseries": timeseries, "total": total}

    @staticmethod
    async def get_event_performance(db: AsyncSession, author_id: int) -> list[dict]:
        """Returns [{event_id, event_title, start_time, rsvp_count, questions_count}]."""
        # Get events linked to this author
        events_result = await db.execute(
            select(Event).where(Event.indie_author_id == author_id)
            .order_by(Event.start_time.desc())
        )
        events = events_result.scalars().all()

        performances = []
        for event in events:
            # RSVP count
            rsvp_result = await db.execute(
                select(func.count(EventRegistration.id)).where(
                    EventRegistration.event_id == event.id
                )
            )
            rsvp_count = rsvp_result.scalar() or 0

            # Questions count (from AMA sessions linked to this event)
            questions_count = 0
            ama_result = await db.execute(
                select(AmaSession.id).where(AmaSession.event_id == event.id)
            )
            ama_id = ama_result.scalar_one_or_none()
            if ama_id:
                q_result = await db.execute(
                    select(func.count(AmaQuestion.id)).where(
                        AmaQuestion.ama_session_id == ama_id
                    )
                )
                questions_count = q_result.scalar() or 0

            performances.append({
                "event_id": event.id,
                "event_title": event.title,
                "start_time": event.start_time.isoformat() if event.start_time else None,
                "rsvp_count": rsvp_count,
                "questions_count": questions_count,
            })

        return performances
