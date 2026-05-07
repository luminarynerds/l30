"""Board meeting minutes management API endpoints with lifecycle and approval workflow."""

import json
from datetime import datetime, timezone
from typing import List, Optional
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.encryption import encrypt_pii, decrypt_pii, is_encryption_enabled
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404

logger = logging.getLogger(__name__)
from ....models.board import BoardMeeting, BoardMinutes, MinutesStatus
from ....models.board_audit_log import BoardAuditLog, BoardAuditAction
from ....models.user import User, UserRole
from ....schemas.board import (BoardMinutesCreate, BoardMinutesResponse,
                              BoardMinutesUpdate)
from ..auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/board/meetings", tags=["board-minutes"])


# ============ Authenticated Minutes Management ============


@router.post("/{meeting_id}/minutes", response_model=BoardMinutesResponse)
async def create_minutes(
    meeting_id: int,
    minutes: BoardMinutesCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create or update meeting minutes (staff/admin)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists and is not cancelled
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot create minutes for a cancelled meeting"
        )

    # Check if minutes already exist
    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    existing = result.scalar_one_or_none()

    if existing:
        # Cannot modify approved minutes
        if existing.approved:
            raise HTTPException(
                status_code=400,
                detail="Cannot modify approved minutes. Create an amendment instead.",
            )
        for key, value in minutes.model_dump(exclude_unset=True).items():
            if key != "meeting_id":
                setattr(existing, key, value)
        existing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(existing)
        return existing

    # Create new minutes with meeting_id from path parameter
    minutes_data = minutes.model_dump(exclude={"meeting_id"} if hasattr(minutes, "meeting_id") else set())
    db_minutes = BoardMinutes(
        **minutes_data,
        meeting_id=meeting_id,
        created_by_id=current_user.id,
    )
    db.add(db_minutes)
    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes


@router.get("/{meeting_id}/minutes", response_model=Optional[BoardMinutesResponse])
async def get_meeting_minutes(
    meeting_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get minutes for a specific meeting. Sealed content requires DIRECTOR or LEGAL role."""
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    minutes = result.scalar_one_or_none()

    if not minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    # If sealed, decrypt for authorized users only
    if minutes.is_sealed:
        authorized_roles = [UserRole.DIRECTOR, UserRole.LEGAL]
        if current_user and current_user.role in authorized_roles:
            if minutes.sealed_sections_encrypted:
                try:
                    decrypted = decrypt_pii(minutes.sealed_sections_encrypted)
                    if decrypted:
                        minutes.sections = json.loads(decrypted)
                except Exception:
                    logger.warning(f"Failed to decrypt sealed minutes {minutes.id}")

    return minutes


@router.post("/{meeting_id}/minutes/approve", response_model=BoardMinutesResponse, status_code=status.HTTP_200_OK)
async def approve_minutes(
    meeting_id: int,
    vote_result: str = Query(..., description="Vote result (e.g., Approved 5-0)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Approve meeting minutes (admin/director with separation of duties).
    Endpoint 9: POST /api/v1/board/meetings/{id}/minutes/approve
    Minutes approval workflow with transaction support.
    """
    # Verify ADMIN, SUPER_ADMIN, or DIRECTOR role
    valid_roles = [UserRole.DIRECTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if current_user.role not in valid_roles:
        raise HTTPException(status_code=403, detail="Director or admin access required for approval")

    # Get minutes by meeting_id (minutes table has unique meeting_id)
    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    db_minutes = result.scalar_one_or_none()

    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    # Prevent re-approval
    if db_minutes.approved:
        raise HTTPException(
            status_code=400, detail="Minutes have already been approved"
        )

    # Separation of duties - approver should not be the creator
    if db_minutes.created_by_id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="Minutes cannot be approved by the same person who created them",
        )

    # Use transaction for approval
    try:
        now = datetime.now(timezone.utc)
        db_minutes.approved = True
        db_minutes.approved_at = now
        db_minutes.approved_by_id = current_user.id
        db_minutes.approval_vote_result = vote_result
        db_minutes.status = MinutesStatus.APPROVED.value

        # Log minutes approval to audit trail
        audit_entry = BoardAuditLog(
            user_id=current_user.id,
            action=BoardAuditAction.MINUTES_APPROVED,
            entity_type="BoardMinutes",
            entity_id=db_minutes.id,
            meeting_id=meeting_id,
            details={
                "vote_result": vote_result,
                "approved_at": now.isoformat(),
                "approved_by": f"{current_user.first_name} {current_user.last_name}",
                "created_by_id": db_minutes.created_by_id,
                "meeting_title": db_minutes.meeting.title if db_minutes.meeting else "Unknown"
            },
            notes=f"Minutes approved with vote: {vote_result}"
        )
        db.add(audit_entry)

        await db.commit()
        await db.refresh(db_minutes)
        return db_minutes
    except Exception:
        await db.rollback()
        logger.exception("Failed to approve minutes")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)


@router.post("/{meeting_id}/minutes/seal", response_model=BoardMinutesResponse)
async def seal_minutes(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Seal executive session minutes with encryption (director/legal only)."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(status_code=403, detail="Director or legal access required")

    if not is_encryption_enabled():
        raise HTTPException(
            status_code=503,
            detail="Encryption infrastructure required for sealing executive session minutes",
        )

    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    db_minutes = result.scalar_one_or_none()

    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    if not db_minutes.approved:
        raise HTTPException(status_code=400, detail="Only approved minutes can be sealed")

    if db_minutes.is_sealed:
        raise HTTPException(status_code=400, detail="Minutes are already sealed")

    # Encrypt the sections content
    sections_json = json.dumps(db_minutes.sections)
    encrypted = encrypt_pii(sections_json)
    if not encrypted:
        raise HTTPException(status_code=500, detail="Encryption failed")

    now = datetime.now(timezone.utc)
    db_minutes.sealed_sections_encrypted = encrypted
    db_minutes.sections = [{"title": "Executive Session", "content": "[SEALED]", "order": 1}]
    db_minutes.is_sealed = True
    db_minutes.sealed_at = now
    db_minutes.sealed_by_id = current_user.id

    audit_entry = BoardAuditLog(
        user_id=current_user.id,
        action=BoardAuditAction.MINUTES_SEALED,
        entity_type="BoardMinutes",
        entity_id=db_minutes.id,
        meeting_id=meeting_id,
        details={
            "sealed_at": now.isoformat(),
            "sealed_by": f"{current_user.first_name} {current_user.last_name}",
        },
    )
    db.add(audit_entry)

    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes


@router.post("/{meeting_id}/minutes/unseal", response_model=BoardMinutesResponse)
async def unseal_minutes(
    meeting_id: int,
    reason: str = Query(..., min_length=10, description="Reason for unsealing"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unseal executive session minutes (director/legal only, with reason)."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(status_code=403, detail="Director or legal access required")

    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    db_minutes = result.scalar_one_or_none()

    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    if not db_minutes.is_sealed:
        raise HTTPException(status_code=400, detail="Minutes are not sealed")

    # Decrypt sections
    if db_minutes.sealed_sections_encrypted:
        decrypted = decrypt_pii(db_minutes.sealed_sections_encrypted)
        if decrypted:
            db_minutes.sections = json.loads(decrypted)
        else:
            raise HTTPException(status_code=500, detail="Decryption failed -- contact system administrator")

    now = datetime.now(timezone.utc)
    db_minutes.sealed_sections_encrypted = None
    db_minutes.is_sealed = False
    db_minutes.unsealed_at = now
    db_minutes.unsealed_by_id = current_user.id
    db_minutes.unseal_reason = reason

    audit_entry = BoardAuditLog(
        user_id=current_user.id,
        action=BoardAuditAction.MINUTES_UNSEALED,
        entity_type="BoardMinutes",
        entity_id=db_minutes.id,
        meeting_id=meeting_id,
        details={
            "unsealed_at": now.isoformat(),
            "unsealed_by": f"{current_user.first_name} {current_user.last_name}",
            "unseal_reason": reason,
        },
    )
    db.add(audit_entry)

    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes
