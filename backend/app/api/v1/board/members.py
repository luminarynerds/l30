"""Board member management endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import BoardMember
from ....schemas.board import (BoardMemberCreate, BoardMemberResponse,
                               BoardMemberUpdate)
from ..auth import get_current_user
from ....models.user import User

router = APIRouter()


# ============ Public Endpoints ============


@router.get("/members", response_model=List[BoardMemberResponse])
async def get_board_members(
    current_only: bool = Query(True, description="Only return current board members"),
    db: AsyncSession = Depends(get_db),
):
    """Get public board member directory."""
    query = select(BoardMember)
    if current_only:
        query = query.where(BoardMember.is_current == True)
    query = query.order_by(BoardMember.position, BoardMember.full_name)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/members/{member_id}", response_model=BoardMemberResponse)
async def get_board_member(member_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific board member."""
    result = await db.execute(select(BoardMember).where(BoardMember.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Board member not found")
    return member


# ============ Authenticated Endpoints (Board Members/Staff) ============


@router.post("/members", response_model=BoardMemberResponse)
async def create_board_member(
    member_data: BoardMemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board member - staff/admin only."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    member = BoardMember(**member_data.model_dump())
    db.add(member)
    await db.commit()
    await db.refresh(member)
    return member


@router.put("/members/{member_id}", response_model=BoardMemberResponse)
async def update_board_member(
    member_id: int,
    member_data: BoardMemberUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a board member - staff/admin only."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(select(BoardMember).where(BoardMember.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Board member not found")

    for field, value in member_data.model_dump(exclude_unset=True).items():
        setattr(member, field, value)

    await db.commit()
    await db.refresh(member)
    return member


@router.delete("/members/{member_id}")
async def delete_board_member(
    member_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a board member - admin only."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(select(BoardMember).where(BoardMember.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Board member not found")

    await db.delete(member)
    await db.commit()
    return {"message": "Board member deleted"}
