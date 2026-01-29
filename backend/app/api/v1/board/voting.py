"""Board voting system endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import BoardMember, BoardVote, BoardVoteCast
from ....models.user import User
from ....schemas.board import (BoardVoteCreate, BoardVoteResponse,
                               VoteCastCreate, VoteCastResponse)
from ..auth import get_current_user

router = APIRouter()


# ============ Voting Endpoints ============


@router.post("/votes", response_model=BoardVoteResponse)
async def create_vote(
    vote: BoardVoteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board vote (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_vote = BoardVote(
        **vote.model_dump(), status="upcoming", created_by_id=current_user.id
    )
    db.add(db_vote)
    await db.commit()
    await db.refresh(db_vote)
    return db_vote


@router.get("/votes", response_model=List[BoardVoteResponse])
async def get_votes(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get board votes (authenticated users)."""
    query = select(BoardVote)
    if status:
        query = query.where(BoardVote.status == status)
    query = query.order_by(BoardVote.closes_at.desc())

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/votes/{vote_id}/cast", response_model=VoteCastResponse)
async def cast_vote(
    vote_id: int,
    vote_cast: VoteCastCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cast a vote (board members only)."""
    # Verify user is a current board member
    member_result = await db.execute(
        select(BoardMember).where(
            and_(
                BoardMember.user_id == current_user.id,
                BoardMember.is_current == True,
            )
        )
    )
    board_member = member_result.scalar_one_or_none()
    if not board_member:
        raise HTTPException(
            status_code=403, detail="Only current board members can vote"
        )

    # Check vote exists and is open
    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    if db_vote.status != "open":
        raise HTTPException(status_code=400, detail="Vote is not open")

    # Check if already voted
    result = await db.execute(
        select(BoardVoteCast).where(
            and_(
                BoardVoteCast.vote_id == vote_id,
                BoardVoteCast.board_member_id == current_user.id,
            )
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already voted")

    db_cast = BoardVoteCast(
        vote_id=vote_id,
        board_member_id=current_user.id,
        choice=vote_cast.choice,
        comment=vote_cast.comment,
    )
    db.add(db_cast)
    await db.commit()
    await db.refresh(db_cast)
    return db_cast


@router.post("/votes/{vote_id}/open")
async def open_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Open a vote for voting (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")

    # Validate vote state - can only open from upcoming
    if db_vote.status != "upcoming":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot open vote with status '{db_vote.status}'. Only upcoming votes can be opened.",
        )

    # Enforce vote timing - cannot open before opens_at
    if db_vote.opens_at:
        # Ensure opens_at is timezone-aware for proper comparison
        opens_at_aware = db_vote.opens_at if db_vote.opens_at.tzinfo else db_vote.opens_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) < opens_at_aware:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot open vote before scheduled time: {db_vote.opens_at}",
            )

    db_vote.status = "open"
    db_vote.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Vote opened"}


@router.post("/votes/{vote_id}/close")
async def close_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Close a vote and tally results (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")

    # Validate vote state - must be open to close
    if db_vote.status != "open":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot close vote with status '{db_vote.status}'. Vote must be open.",
        )

    # Tally votes
    result = await db.execute(
        select(BoardVoteCast).where(BoardVoteCast.vote_id == vote_id)
    )
    votes_cast = result.scalars().all()

    yes_count = sum(1 for v in votes_cast if v.choice == "yes")
    no_count = sum(1 for v in votes_cast if v.choice == "no")
    abstain_count = sum(1 for v in votes_cast if v.choice == "abstain")

    db_vote.status = "closed"
    db_vote.final_tally_yes = yes_count
    db_vote.final_tally_no = no_count
    db_vote.final_tally_abstain = abstain_count
    db_vote.closed_by_id = current_user.id
    db_vote.closed_at_actual = datetime.now(timezone.utc)

    # Determine if passed based on vote type
    # Quorum counts all participants (including abstentions) - members who are present
    members_participating = yes_count + no_count + abstain_count
    # Voting total excludes abstentions for pass/fail calculation
    voting_total = yes_count + no_count

    if members_participating >= db_vote.quorum_required:
        if db_vote.vote_type == "simple_majority":
            db_vote.passed = yes_count > no_count
        elif db_vote.vote_type == "two_thirds":
            # Use integer math to avoid floating point issues: yes >= 2/3 * total
            # Equivalent to: yes * 3 >= total * 2
            db_vote.passed = (yes_count * 3) >= (voting_total * 2) if voting_total > 0 else False
        elif db_vote.vote_type == "unanimous":
            db_vote.passed = no_count == 0 and yes_count > 0
        else:
            # Default to simple majority for unknown vote types
            db_vote.passed = yes_count > no_count
    else:
        db_vote.passed = False  # Failed quorum

    db_vote.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {
        "message": "Vote closed",
        "passed": db_vote.passed,
        "quorum_met": members_participating >= db_vote.quorum_required,
        "members_participating": members_participating,
        "yes": yes_count,
        "no": no_count,
        "abstain": abstain_count,
    }


@router.delete("/votes/{vote_id}")
async def delete_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a board vote (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")

    # Cannot delete votes that are currently open
    if db_vote.status == "open":
        raise HTTPException(
            status_code=400,
            detail="Cannot delete an open vote. Close it first.",
        )

    # Delete associated vote casts first
    await db.execute(
        BoardVoteCast.__table__.delete().where(BoardVoteCast.vote_id == vote_id)
    )
    await db.delete(db_vote)
    await db.commit()
    return {"message": "Vote deleted"}
