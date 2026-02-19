"""
Book Club Patron API Endpoints

Provides patron-facing book club operations: browsing, joining,
discussion forums, and real-time chat.
"""

from typing import Optional, List

from fastapi import APIRouter, Depends, Query, Path

from app.schemas.book_club_patron import (
    BookClubListResponse,
    BookClubDetail,
    DiscussionThread,
    DiscussionReply,
    CreateDiscussionRequest,
    CreateReplyRequest,
)
from app.services.book_club_patron_service import BookClubPatronService
from .auth import get_current_user

router = APIRouter(prefix="/book-clubs", tags=["Book Clubs"])


@router.get("", response_model=BookClubListResponse)
async def list_book_clubs(
    genre: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
):
    """List public book clubs with optional filtering."""
    return await BookClubPatronService.list_clubs(
        genre=genre, page=page, per_page=per_page
    )


@router.get("/{club_id}", response_model=Optional[BookClubDetail])
async def get_book_club(club_id: int = Path(...), current_user=Depends(get_current_user)):
    """Get book club details."""
    return await BookClubPatronService.get_club_detail(club_id=club_id, user_id=current_user.id)


@router.post("/{club_id}/join")
async def join_book_club(club_id: int = Path(...), current_user=Depends(get_current_user)):
    """Join a book club."""
    success = await BookClubPatronService.join_club(club_id=club_id, user_id=current_user.id)
    return {"success": success}


@router.delete("/{club_id}/leave")
async def leave_book_club(club_id: int = Path(...), current_user=Depends(get_current_user)):
    """Leave a book club."""
    success = await BookClubPatronService.leave_club(club_id=club_id, user_id=current_user.id)
    return {"success": success}


@router.get("/{club_id}/meetings/{meeting_id}/discussions", response_model=List[DiscussionThread])
async def list_discussions(
    club_id: int = Path(...),
    meeting_id: int = Path(...),
):
    """List discussion threads for a meeting."""
    return await BookClubPatronService.list_discussions(
        club_id=club_id, meeting_id=meeting_id
    )


@router.post("/{club_id}/meetings/{meeting_id}/discussions", response_model=DiscussionThread)
async def create_discussion(
    body: CreateDiscussionRequest,
    club_id: int = Path(...),
    meeting_id: int = Path(...),
    current_user=Depends(get_current_user),
):
    """Create a new discussion thread."""
    return await BookClubPatronService.create_discussion(
        club_id=club_id,
        meeting_id=meeting_id,
        user_id=current_user.id,
        title=body.title,
        content=body.content,
    )


@router.get("/{club_id}/discussions/{discussion_id}/replies", response_model=List[DiscussionReply])
async def list_replies(
    club_id: int = Path(...),
    discussion_id: int = Path(...),
):
    """List replies for a discussion."""
    return await BookClubPatronService.list_replies(discussion_id=discussion_id)


@router.post("/{club_id}/discussions/{discussion_id}/replies", response_model=DiscussionReply)
async def create_reply(
    body: CreateReplyRequest,
    club_id: int = Path(...),
    discussion_id: int = Path(...),
    current_user=Depends(get_current_user),
):
    """Post a reply to a discussion."""
    return await BookClubPatronService.create_reply(
        discussion_id=discussion_id,
        user_id=current_user.id,
        content=body.content,
    )
