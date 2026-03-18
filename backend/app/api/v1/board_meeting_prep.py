"""
Board Meeting Prep API Endpoints

Provides meeting preparation packet generation for board members.
"""

from fastapi import APIRouter, Depends, HTTPException, Path
from .auth import get_current_user
from .dependencies import require_staff
from app.schemas.meeting_prep import MeetingPrepPacket
from app.services.meeting_prep_service import MeetingPrepService

router = APIRouter(prefix="/board/meetings", tags=["Board"])


@router.get("/{meeting_id}/prep", response_model=MeetingPrepPacket)
async def get_meeting_prep(meeting_id: int = Path(...), current_user=Depends(require_staff)):
    """Get compiled meeting prep packet."""
    packet = await MeetingPrepService.compile_prep_packet(meeting_id=meeting_id)
    if not packet:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return packet
