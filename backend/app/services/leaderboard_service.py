# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Leaderboard Service - Manages reading program leaderboards and rankings.

Handles leaderboard creation, ranking calculations, entry management,
and historical tracking for reading programs.
"""

from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading import (
    Leaderboard,
    LeaderboardEntry,
    LeaderboardHistory,
    LeaderboardPeriod,
    LeaderboardType,
    ReadingLogEntry,
    ReadingProgram,
    ReadingRegistration,
)
from ..models.user import User


class LeaderboardService:
    """Service for managing reading leaderboards and rankings."""

    def __init__(self, session: AsyncSession):
        """Initialize the leaderboard service with a database session."""
        self.session = session

    async def create_leaderboard(
        self,
        name: str,
        leaderboard_type: LeaderboardType,
        period: LeaderboardPeriod,
        metric: str,
        program_id: Optional[int] = None,
        region_id: Optional[int] = None,
        branch_id: Optional[int] = None,
        age_group: Optional[str] = None,
        school_partner_id: Optional[int] = None,
        description: Optional[str] = None,
        is_active: bool = True,
        is_public: bool = True,
        min_entries_to_rank: int = 1,
        show_top_n: int = 100,
        created_by_id: Optional[int] = None,
    ) -> Leaderboard:
        """
        Create a new leaderboard.

        Args:
            name: Leaderboard display name
            leaderboard_type: Type of leaderboard (program, regional, age_group, global, school)
            period: Competition period (weekly, monthly, quarterly, yearly, all_time)
            metric: Scoring metric (books, minutes, points, pages)
            program_id: Program ID (for program-specific leaderboards)
            region_id: Region ID (for regional leaderboards)
            branch_id: Branch ID (for branch-specific leaderboards)
            age_group: Age group identifier (for age-based leaderboards)
            school_partner_id: School partner ID (for school leaderboards)
            description: Optional leaderboard description
            is_active: Whether leaderboard is active
            is_public: Whether leaderboard is publicly visible
            min_entries_to_rank: Minimum log entries required to appear
            show_top_n: Maximum number of top entries to display
            created_by_id: User ID of leaderboard creator

        Returns:
            Created Leaderboard instance
        """
        # Calculate period dates
        period_start, period_end = self._calculate_period_dates(period)

        leaderboard = Leaderboard(
            name=name,
            description=description,
            leaderboard_type=leaderboard_type,
            period=period,
            metric=metric,
            program_id=program_id,
            region_id=region_id,
            branch_id=branch_id,
            age_group=age_group,
            school_partner_id=school_partner_id,
            period_start=period_start,
            period_end=period_end,
            is_active=is_active,
            is_public=is_public,
            min_entries_to_rank=min_entries_to_rank,
            show_top_n=show_top_n,
            created_by_id=created_by_id,
        )

        self.session.add(leaderboard)
        await self.session.flush()
        return leaderboard

    async def get_leaderboard(self, leaderboard_id: int) -> Optional[Leaderboard]:
        """Get a leaderboard by ID."""
        query = select(Leaderboard).where(Leaderboard.id == leaderboard_id)
        result = await self.session.execute(query)
        return result.scalars().first()

    async def get_entries(
        self,
        leaderboard_id: int,
        limit: int = 100,
        offset: int = 0,
    ) -> List[LeaderboardEntry]:
        """
        Get ranked entries for a leaderboard.

        Args:
            leaderboard_id: Leaderboard ID
            limit: Maximum entries to return
            offset: Offset for pagination

        Returns:
            List of LeaderboardEntry objects sorted by rank
        """
        query = (
            select(LeaderboardEntry)
            .where(LeaderboardEntry.leaderboard_id == leaderboard_id)
            .order_by(LeaderboardEntry.rank)
            .limit(limit)
            .offset(offset)
        )
        result = await self.session.execute(query)
        return result.scalars().all()

    async def get_user_rank(
        self,
        leaderboard_id: int,
        user_id: int,
    ) -> Optional[LeaderboardEntry]:
        """
        Get a specific user's rank on a leaderboard.

        Args:
            leaderboard_id: Leaderboard ID
            user_id: User ID

        Returns:
            LeaderboardEntry if user is ranked, None otherwise
        """
        query = select(LeaderboardEntry).where(
            and_(
                LeaderboardEntry.leaderboard_id == leaderboard_id,
                LeaderboardEntry.user_id == user_id,
            )
        )
        result = await self.session.execute(query)
        return result.scalars().first()

    async def calculate_rankings(self, leaderboard_id: int) -> int:
        """
        Recalculate all rankings for a leaderboard.

        Uses in-place updates instead of delete-and-rewrite to avoid a window
        where the leaderboard appears empty to concurrent readers. Tracks
        previous ranks so users can see rank movement.

        Args:
            leaderboard_id: Leaderboard ID

        Returns:
            Number of entries updated
        """
        # Get the leaderboard
        leaderboard = await self.get_leaderboard(leaderboard_id)
        if not leaderboard:
            return 0

        # Get all aggregated scores for the period
        scores = await self._get_period_scores(leaderboard)

        # Snapshot existing entries keyed by user_id for rank-change tracking
        existing_query = select(LeaderboardEntry).where(
            LeaderboardEntry.leaderboard_id == leaderboard_id
        )
        result = await self.session.execute(existing_query)
        existing_entries = {e.user_id: e for e in result.scalars().all()}
        previous_ranks = {uid: e.rank for uid, e in existing_entries.items()}

        # Build new ranked entries
        entries_updated = 0
        total_participants = len(scores)

        # Sort by score descending
        sorted_scores = sorted(
            scores.items(),
            key=lambda x: x[1]["score"],
            reverse=True,
        )

        # Track which user_ids have current scores (to remove stale entries later)
        ranked_user_ids = set()

        # Assign ranks
        current_rank = 1
        for idx, (user_id, score_data) in enumerate(sorted_scores):
            # Skip if below minimum entries requirement
            if score_data["entries_count"] < leaderboard.min_entries_to_rank:
                continue

            ranked_user_ids.add(user_id)

            # Check for ties
            is_tied = False
            if idx > 0:
                prev_score = sorted_scores[idx - 1][1]["score"]
                is_tied = score_data["score"] == prev_score
            elif idx < len(sorted_scores) - 1:
                next_score = sorted_scores[idx + 1][1]["score"]
                is_tied = score_data["score"] == next_score

            # Calculate percentile
            percentile = int(
                100 * (1 - (current_rank - 1) / max(1, total_participants - 1))
            )

            # Determine badges
            is_top_10 = current_rank <= 10
            is_top_50 = current_rank <= 50
            is_top_100 = current_rank <= 100
            is_champion = current_rank == 1

            # Rank-change tracking
            prev_rank = previous_ranks.get(user_id)
            rank_change = (prev_rank - current_rank) if prev_rank is not None else None
            is_new = user_id not in previous_ranks

            # Update existing entry in-place or create new one
            if user_id in existing_entries:
                entry = existing_entries[user_id]
                entry.rank = current_rank
                entry.score = score_data["score"]
                entry.percentile = percentile
                entry.is_tied = is_tied
                entry.is_new_entry = False
                entry.previous_rank = prev_rank
                entry.rank_change = rank_change
                entry.is_top_10 = is_top_10
                entry.is_top_50 = is_top_50
                entry.is_top_100 = is_top_100
                entry.is_champion = is_champion
                entry.entries_count = score_data["entries_count"]
                entry.last_entry_at = score_data.get("last_entry_at")
                entry.updated_at = datetime.now(timezone.utc)
            else:
                entry = LeaderboardEntry(
                    leaderboard_id=leaderboard_id,
                    user_id=user_id,
                    rank=current_rank,
                    score=score_data["score"],
                    percentile=percentile,
                    is_tied=is_tied,
                    is_new_entry=is_new,
                    previous_rank=prev_rank,
                    rank_change=rank_change,
                    is_top_10=is_top_10,
                    is_top_50=is_top_50,
                    is_top_100=is_top_100,
                    is_champion=is_champion,
                    entries_count=score_data["entries_count"],
                    last_entry_at=score_data.get("last_entry_at"),
                )
                self.session.add(entry)
            entries_updated += 1

            if not is_tied or idx < len(sorted_scores) - 1:
                if idx < len(sorted_scores) - 1:
                    next_is_tied = (
                        score_data["score"] == sorted_scores[idx + 1][1]["score"]
                    )
                    if not next_is_tied:
                        current_rank = idx + 2
                else:
                    current_rank = idx + 2

        # Remove stale entries (users no longer qualifying) after new ranks are set
        for user_id, entry in existing_entries.items():
            if user_id not in ranked_user_ids:
                await self.session.delete(entry)

        await self.session.flush()
        return entries_updated

    async def update_entry(
        self,
        user_id: int,
        leaderboard_id: int,
        score: int,
    ) -> Optional[LeaderboardEntry]:
        """
        Update a user's score on a leaderboard entry.

        Usually called after a new reading log is added.

        Args:
            user_id: User ID
            leaderboard_id: Leaderboard ID
            score: Updated score value

        Returns:
            Updated LeaderboardEntry
        """
        entry = await self.get_user_rank(leaderboard_id, user_id)

        if entry:
            entry.score = score
            entry.updated_at = datetime.now(timezone.utc)
        else:
            # Create new entry
            entry = LeaderboardEntry(
                leaderboard_id=leaderboard_id,
                user_id=user_id,
                rank=None,  # Will be set by calculate_rankings
                score=score,
                is_new_entry=True,
            )
            self.session.add(entry)

        await self.session.flush()
        return entry

    async def get_leaderboards_for_program(
        self,
        program_id: int,
    ) -> List[Leaderboard]:
        """
        Get all leaderboards for a specific program.

        Args:
            program_id: Program ID

        Returns:
            List of Leaderboard objects for the program
        """
        query = (
            select(Leaderboard)
            .where(Leaderboard.program_id == program_id)
            .order_by(Leaderboard.period)
        )
        result = await self.session.execute(query)
        return result.scalars().all()

    async def archive_history(self, leaderboard_id: int) -> int:
        """
        Save a historical snapshot of current leaderboard rankings.

        Should be called at period end to preserve ranking history.
        Uses batched fetching to avoid loading unbounded result sets.

        Args:
            leaderboard_id: Leaderboard ID

        Returns:
            Number of history records created
        """
        history_count = 0
        batch_size = 200
        offset = 0

        while True:
            entries = await self.get_entries(
                leaderboard_id, limit=batch_size, offset=offset
            )
            if not entries:
                break

            for entry in entries:
                history = LeaderboardHistory(
                    leaderboard_id=leaderboard_id,
                    user_id=entry.user_id,
                    rank=entry.rank,
                    score=entry.score,
                    snapshot_date=date.today(),
                    snapshot_time=datetime.now(timezone.utc),
                )
                self.session.add(history)
                history_count += 1

            await self.session.flush()
            offset += batch_size

        return history_count

    async def get_history_for_user(
        self,
        leaderboard_id: int,
        user_id: int,
        days: int = 30,
    ) -> List[LeaderboardHistory]:
        """
        Get ranking history for a user over a time period.

        Args:
            leaderboard_id: Leaderboard ID
            user_id: User ID
            days: Number of days to look back

        Returns:
            List of LeaderboardHistory records
        """
        start_date = date.today() - timedelta(days=days)

        query = (
            select(LeaderboardHistory)
            .where(
                and_(
                    LeaderboardHistory.leaderboard_id == leaderboard_id,
                    LeaderboardHistory.user_id == user_id,
                    LeaderboardHistory.snapshot_date >= start_date,
                )
            )
            .order_by(LeaderboardHistory.snapshot_date)
        )
        result = await self.session.execute(query)
        return result.scalars().all()

    # Private helper methods

    def _calculate_period_dates(
        self,
        period: LeaderboardPeriod,
    ) -> Tuple[date, date]:
        """
        Calculate start and end dates for a leaderboard period.

        Args:
            period: LeaderboardPeriod enum value

        Returns:
            Tuple of (period_start, period_end) dates
        """
        today = date.today()

        if period == LeaderboardPeriod.WEEKLY:
            # Week starts on Monday
            start = today - timedelta(days=today.weekday())
            end = start + timedelta(days=6)
        elif period == LeaderboardPeriod.MONTHLY:
            # Month starts on 1st
            start = today.replace(day=1)
            if today.month == 12:
                end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(
                    days=1
                )
            else:
                end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
        elif period == LeaderboardPeriod.QUARTERLY:
            # Quarter starts on Q1=1/1, Q2=4/1, Q3=7/1, Q4=10/1
            quarter = (today.month - 1) // 3
            start = today.replace(month=quarter * 3 + 1, day=1)
            if quarter == 3:
                end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(
                    days=1
                )
            else:
                end = start.replace(month=start.month + 3, day=1) - timedelta(days=1)
        elif period == LeaderboardPeriod.YEARLY:
            # Year starts on 1/1
            start = today.replace(month=1, day=1)
            end = today.replace(month=12, day=31)
        else:  # ALL_TIME
            # Use a very old date as start
            start = date(year=1970, month=1, day=1)
            end = date(year=2099, month=12, day=31)

        return start, end

    async def _get_period_scores(
        self,
        leaderboard: Leaderboard,
    ) -> Dict[int, Dict]:
        """
        Get aggregated scores for all users in a leaderboard period.

        Args:
            leaderboard: Leaderboard instance

        Returns:
            Dictionary with user_id as key and score data as value
        """
        metric = leaderboard.metric.lower()

        # Build the base query joining through ReadingRegistration to get user_id
        query = select(
            ReadingRegistration.user_id,
            func.count(ReadingLogEntry.id).label("entries_count"),
            func.max(ReadingLogEntry.logged_at).label("last_entry_at"),
        )

        # Add metric-specific column
        if metric == "books":
            query = query.add_columns(
                func.sum(ReadingLogEntry.books_read).label("score")
            )
        elif metric == "minutes":
            query = query.add_columns(
                func.sum(ReadingLogEntry.minutes_read).label("score")
            )
        elif metric == "pages":
            query = query.add_columns(
                func.sum(ReadingLogEntry.pages_read).label("score")
            )
        else:
            # Default to book count
            query = query.add_columns(
                func.sum(ReadingLogEntry.books_read).label("score")
            )

        # Join through registration to get user_id
        query = query.join(
            ReadingRegistration,
            ReadingLogEntry.registration_id == ReadingRegistration.id,
        )

        # Filter by date range using logged_at
        query = query.where(
            and_(
                ReadingLogEntry.logged_at >= leaderboard.period_start,
                ReadingLogEntry.logged_at <= leaderboard.period_end,
            )
        )

        # Filter by scope (program, age group, etc.)
        if leaderboard.program_id:
            query = query.where(
                ReadingRegistration.program_id == leaderboard.program_id
            )

        if leaderboard.age_group:
            query = query.join(
                User, ReadingRegistration.user_id == User.id,
            )
            age_group = leaderboard.age_group.lower()
            if age_group == "child":
                query = query.where(User.patron_type == "child")
            elif age_group == "teen":
                query = query.where(User.patron_type == "teen")
            elif age_group == "adult":
                query = query.where(User.patron_type == "adult")
            else:
                query = query.where(User.patron_type == age_group)

        query = query.group_by(ReadingRegistration.user_id)

        result = await self.session.execute(query)
        rows = result.all()

        # Convert to dictionary format
        scores = {}
        for row in rows:
            scores[row[0]] = {
                "score": row[3] or 0,  # The aggregated score
                "entries_count": row[1],
                "last_entry_at": row[2],
            }

        return scores
