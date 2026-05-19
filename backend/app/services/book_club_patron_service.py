# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Book Club Patron Service

Handles patron-facing book club operations: browsing, joining, leaving,
discussion threads, replies, and chat message management.
"""

from typing import List, Optional
from datetime import datetime, timezone

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.models.book_club import (
    BookClub, BookClubMember, BookClubMeeting, BookClubRole, BookClubStatus,
    DiscussionStatus,
)
from app.models.user import User
from app.schemas.book_club_patron import (
    BookClubListItem,
    BookClubDetail,
    BookClubMemberInfo,
    BookClubMeetingInfo,
    DiscussionThread,
    DiscussionReply,
    ChatMessage,
    BookClubListResponse,
)


class BookClubPatronService:
    """Service for patron-facing book club operations."""

    @staticmethod
    async def list_clubs(
        genre: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
        user_id: Optional[int] = None,
        db: Optional[AsyncSession] = None,
    ) -> BookClubListResponse:
        """List public book clubs with optional genre/search filter."""
        if db is None:
            return BookClubListResponse(clubs=[], total=0, page=page, per_page=per_page)

        query = (
            select(BookClub)
            .where(
                and_(
                    BookClub.is_public == True,
                    BookClub.status == BookClubStatus.active,
                )
            )
            .options(joinedload(BookClub.members), joinedload(BookClub.meetings).joinedload(BookClubMeeting.catalog_item))
        )

        if search:
            safe_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            query = query.where(
                BookClub.name.ilike(f"%{safe_search}%")
                | BookClub.description.ilike(f"%{safe_search}%")
            )

        if genre:
            query = query.where(BookClub.genre == genre)

        # Count total before pagination
        count_query = select(func.count(BookClub.id)).where(
            and_(
                BookClub.is_public == True,
                BookClub.status == BookClubStatus.active,
            )
        )
        if search:
            count_query = count_query.where(
                BookClub.name.ilike(f"%{safe_search}%")
                | BookClub.description.ilike(f"%{safe_search}%")
            )
        if genre:
            count_query = count_query.where(BookClub.genre == genre)
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        # Paginate
        offset = (page - 1) * per_page
        query = query.order_by(BookClub.name).offset(offset).limit(per_page)

        result = await db.execute(query)
        clubs = result.unique().scalars().all()

        items = []
        for club in clubs:
            member_count = len(club.members) if club.members else 0
            is_member = False
            if user_id and club.members:
                is_member = any(m.user_id == user_id for m in club.members)

            # Find next upcoming meeting
            now = datetime.now(timezone.utc)
            all_meetings = [m for m in (club.meetings or []) if m.meeting_date]
            upcoming = [
                m for m in all_meetings
                if m.meeting_date > now
                and m.status in (DiscussionStatus.planned, DiscussionStatus.in_progress)
            ]
            upcoming.sort(key=lambda m: m.meeting_date)
            next_meeting = upcoming[0] if upcoming else None

            # Pick the meeting whose catalog_item represents the "currently reading" book:
            # prefer the next upcoming meeting with a linked catalog_item; otherwise fall back
            # to the most recent past meeting with a linked catalog_item. catalog_item is
            # eager-loaded via joinedload above to avoid MissingGreenlet on async access.
            current_book_meeting = None
            for m in upcoming:
                if m.catalog_item is not None:
                    current_book_meeting = m
                    break
            if current_book_meeting is None:
                past_with_book = [
                    m for m in all_meetings
                    if m.meeting_date <= now and m.catalog_item is not None
                ]
                past_with_book.sort(key=lambda m: m.meeting_date, reverse=True)
                current_book_meeting = past_with_book[0] if past_with_book else None

            current_book_title = (
                current_book_meeting.catalog_item.title
                if current_book_meeting and current_book_meeting.catalog_item
                else None
            )
            current_book_author = (
                current_book_meeting.catalog_item.author
                if current_book_meeting and current_book_meeting.catalog_item
                else None
            )

            items.append(BookClubListItem(
                id=club.id,
                name=club.name,
                description=club.description,
                genre=club.genre,
                meeting_frequency=club.meeting_frequency,
                member_count=member_count,
                max_members=club.max_members,
                current_book_title=current_book_title,
                current_book_author=current_book_author,
                is_member=is_member,
                next_meeting_date=next_meeting.meeting_date if next_meeting else None,
            ))

        return BookClubListResponse(clubs=items, total=total, page=page, per_page=per_page)

    @staticmethod
    async def list_genres(db: Optional[AsyncSession] = None) -> list[str]:
        """Return distinct genres in use on active, public clubs (sorted)."""
        if db is None:
            return []
        result = await db.execute(
            select(BookClub.genre)
            .where(
                and_(
                    BookClub.is_public == True,
                    BookClub.status == BookClubStatus.active,
                    BookClub.genre.isnot(None),
                )
            )
            .distinct()
        )
        rows = result.scalars().all()
        return sorted([g for g in rows if g])

    @staticmethod
    async def get_club_detail(club_id: int, user_id: Optional[int] = None, db: Optional[AsyncSession] = None) -> Optional[BookClubDetail]:
        """Get detailed info for a book club."""
        if db is None:
            return None

        query = (
            select(BookClub)
            .where(BookClub.id == club_id)
            .options(
                joinedload(BookClub.members).joinedload(BookClubMember.user),
                joinedload(BookClub.meetings),
            )
        )
        result = await db.execute(query)
        club = result.unique().scalars().first()

        if not club:
            return None

        member_count = len(club.members) if club.members else 0
        is_member = user_id is not None and any(m.user_id == user_id for m in (club.members or []))

        # Anonymous callers don't see the roster; authenticated callers do.
        members: Optional[list[BookClubMemberInfo]] = None
        if user_id is not None:
            members = []
            for m in (club.members or []):
                display_name = "Member"
                if m.user:
                    display_name = f"{m.user.first_name or ''} {m.user.last_name or ''}".strip() or m.user.email
                members.append(BookClubMemberInfo(
                    id=m.id,
                    user_id=m.user_id,
                    display_name=display_name,
                    joined_at=m.joined_at,
                    role=m.role.value if m.role else "member",
                ))

        # Build upcoming meetings
        now = datetime.now(timezone.utc)
        upcoming_meetings = []
        for mtg in (club.meetings or []):
            if mtg.meeting_date and mtg.meeting_date > now and mtg.status != DiscussionStatus.cancelled:
                upcoming_meetings.append(BookClubMeetingInfo(
                    id=mtg.id,
                    title=mtg.title,
                    scheduled_at=mtg.meeting_date,
                    location=mtg.location,
                ))
        upcoming_meetings.sort(key=lambda m: m.scheduled_at)

        return BookClubDetail(
            id=club.id,
            name=club.name,
            description=club.description,
            meeting_frequency=club.meeting_frequency,
            member_count=member_count,
            max_members=club.max_members,
            is_member=is_member,
            created_at=club.created_at,
            members=members,
            upcoming_meetings=upcoming_meetings[:10],
        )

    @staticmethod
    async def join_club(club_id: int, user_id: int, db: Optional[AsyncSession] = None) -> bool:
        """Join a book club. Returns False if full or already a member."""
        if db is None:
            return False

        # Check club exists and is active
        club_result = await db.execute(
            select(BookClub)
            .where(and_(BookClub.id == club_id, BookClub.status == BookClubStatus.active))
            .options(joinedload(BookClub.members))
        )
        club = club_result.unique().scalars().first()
        if not club:
            return False

        # Check already a member
        if any(m.user_id == user_id for m in (club.members or [])):
            return False

        # Check max members
        if club.max_members and len(club.members or []) >= club.max_members:
            return False

        member = BookClubMember(
            book_club_id=club_id,
            user_id=user_id,
            role=BookClubRole.member,
        )
        db.add(member)
        await db.commit()
        return True

    @staticmethod
    async def leave_club(club_id: int, user_id: int, db: Optional[AsyncSession] = None) -> bool:
        """Leave a book club."""
        if db is None:
            return False

        result = await db.execute(
            select(BookClubMember).where(
                and_(
                    BookClubMember.book_club_id == club_id,
                    BookClubMember.user_id == user_id,
                )
            )
        )
        member = result.scalars().first()
        if not member:
            return False

        await db.delete(member)
        await db.commit()
        return True

    @staticmethod
    async def list_discussions(
        club_id: int, meeting_id: int, db: Optional[AsyncSession] = None
    ) -> List[DiscussionThread]:
        """List discussion threads for a meeting."""
        # Discussion threads aren't stored in a separate table yet.
        # Return empty list - threads will be added when the discussion
        # model is created in a future iteration.
        return []

    @staticmethod
    async def create_discussion(
        club_id: int,
        meeting_id: int,
        user_id: int,
        title: str,
        content: str,
        db: Optional[AsyncSession] = None,
    ) -> DiscussionThread:
        """Create a new discussion thread."""
        return DiscussionThread(
            id=0,
            meeting_id=meeting_id,
            user_id=user_id,
            author_name="",
            title=title,
            content=content,
            created_at=datetime.now(timezone.utc),
        )

    @staticmethod
    async def list_replies(
        discussion_id: int, db: Optional[AsyncSession] = None
    ) -> List[DiscussionReply]:
        """List replies for a discussion thread."""
        return []

    @staticmethod
    async def create_reply(
        discussion_id: int,
        user_id: int,
        content: str,
        db: Optional[AsyncSession] = None,
    ) -> DiscussionReply:
        """Post a reply to a discussion thread."""
        return DiscussionReply(
            id=0,
            discussion_id=discussion_id,
            user_id=user_id,
            author_name="",
            content=content,
            created_at=datetime.now(timezone.utc),
        )

    @staticmethod
    async def list_chat_messages(
        meeting_id: int, limit: int = 50, db: Optional[AsyncSession] = None
    ) -> List[ChatMessage]:
        """Get recent chat messages for a meeting."""
        return []

    @staticmethod
    async def get_meetings_for_ics(
        club_id: int, db: AsyncSession
    ) -> Optional[tuple[BookClub, list[BookClubMeeting]]]:
        """Return (club, future non-cancelled meetings) for the iCal feed.

        Returns None if the club doesn't exist. Mirrors the visibility of
        get_club_detail (no extra is_public filter) so the .ics surface
        matches what's already reachable via the patron detail page.
        """
        club_result = await db.execute(
            select(BookClub).where(BookClub.id == club_id)
        )
        club = club_result.scalars().first()
        if not club:
            return None

        now = datetime.now(timezone.utc)
        meetings_result = await db.execute(
            select(BookClubMeeting)
            .where(
                and_(
                    BookClubMeeting.book_club_id == club_id,
                    BookClubMeeting.meeting_date >= now,
                    BookClubMeeting.status != DiscussionStatus.cancelled,
                )
            )
            .order_by(BookClubMeeting.meeting_date)
        )
        meetings = list(meetings_result.scalars().all())
        return club, meetings
