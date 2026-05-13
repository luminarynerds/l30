# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Book Club Patron API Endpoints

Provides patron-facing book club operations: browsing, joining,
discussion forums, and real-time chat.
"""

from typing import Optional, List

from fastapi import APIRouter, Depends, Query, Path
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...schemas.book_club_patron import (
    BookClubListResponse,
    BookClubDetail,
    DiscussionThread,
    DiscussionReply,
    CreateDiscussionRequest,
    CreateReplyRequest,
)
from ...models.user import User
from ...services.book_club_patron_service import BookClubPatronService
from .auth import get_current_user, get_optional_user

router = APIRouter(prefix="/book-clubs", tags=["Book Clubs"])


@router.get("", response_model=BookClubListResponse)
async def list_book_clubs(
    genre: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List public book clubs with optional filtering."""
    user_id = None
    return await BookClubPatronService.list_clubs(
        genre=genre, search=search, page=page, per_page=per_page,
        user_id=user_id, db=db,
    )


@router.get("/genres", response_model=List[str])
async def list_book_club_genres(
    db: AsyncSession = Depends(get_db),
):
    """Return distinct genres in use across active, public book clubs."""
    return await BookClubPatronService.list_genres(db=db)


@router.get("/{club_id}", response_model=Optional[BookClubDetail])
async def get_book_club(
    club_id: int = Path(...),
    current_user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Get book club details. Public endpoint; is_member reflects auth state."""
    return await BookClubPatronService.get_club_detail(
        club_id=club_id,
        user_id=current_user.id if current_user else None,
        db=db,
    )


@router.post("/{club_id}/join")
async def join_book_club(
    club_id: int = Path(...),
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Join a book club."""
    success = await BookClubPatronService.join_club(
        club_id=club_id, user_id=current_user.id, db=db,
    )
    return {"success": success}


@router.delete("/{club_id}/leave")
async def leave_book_club(
    club_id: int = Path(...),
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Leave a book club."""
    success = await BookClubPatronService.leave_club(
        club_id=club_id, user_id=current_user.id, db=db,
    )
    return {"success": success}


@router.get("/{club_id}/meetings/{meeting_id}/discussions", response_model=List[DiscussionThread])
async def list_discussions(
    club_id: int = Path(...),
    meeting_id: int = Path(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List discussion threads for a meeting."""
    return await BookClubPatronService.list_discussions(
        club_id=club_id, meeting_id=meeting_id, db=db,
    )


@router.post("/{club_id}/meetings/{meeting_id}/discussions", response_model=DiscussionThread)
async def create_discussion(
    body: CreateDiscussionRequest,
    club_id: int = Path(...),
    meeting_id: int = Path(...),
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new discussion thread."""
    return await BookClubPatronService.create_discussion(
        club_id=club_id,
        meeting_id=meeting_id,
        user_id=current_user.id,
        title=body.title,
        content=body.content,
        db=db,
    )


@router.get("/{club_id}/discussions/{discussion_id}/replies", response_model=List[DiscussionReply])
async def list_replies(
    club_id: int = Path(...),
    discussion_id: int = Path(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List replies for a discussion."""
    return await BookClubPatronService.list_replies(discussion_id=discussion_id, db=db)


@router.post("/{club_id}/discussions/{discussion_id}/replies", response_model=DiscussionReply)
async def create_reply(
    body: CreateReplyRequest,
    club_id: int = Path(...),
    discussion_id: int = Path(...),
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Post a reply to a discussion."""
    return await BookClubPatronService.create_reply(
        discussion_id=discussion_id,
        user_id=current_user.id,
        content=body.content,
        db=db,
    )
