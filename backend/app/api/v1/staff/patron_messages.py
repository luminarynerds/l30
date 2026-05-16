# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Staff - Patron Message Print Queue Endpoints

Backs librarian-agent print_only / email_or_print delivery modes. Messages
written with channel=PRINT land here in status=QUEUED; staff fetch the
queue, run print, then POST mark-printed to flip status to PRINTED.
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.patron_communication import MessageChannel, MessageStatus, PatronMessage
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/staff/messages", tags=["staff-patron-messages"])


class PrintQueueMessage(BaseModel):
    """A patron message awaiting print delivery."""
    id: int
    patron_id: int
    patron_name: str
    patron_card: Optional[str] = None
    patron_address_line1: Optional[str] = None
    patron_address_line2: Optional[str] = None
    patron_city: Optional[str] = None
    patron_state: Optional[str] = None
    patron_zip_code: Optional[str] = None
    message_type: str
    subject: str
    body: str
    sent_at: datetime
    status: str


class PrintQueueResponse(BaseModel):
    """Paginated print-queue view."""
    items: list[PrintQueueMessage]
    total: int


@router.get("/print-queue", response_model=PrintQueueResponse)
async def list_print_queue(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Patron messages queued for print delivery (channel=print, status=queued)."""
    count_q = await db.execute(
        select(func.count(PatronMessage.id)).where(
            PatronMessage.channel == MessageChannel.PRINT,
            PatronMessage.status == MessageStatus.QUEUED,
        )
    )
    total = count_q.scalar() or 0

    rows_q = await db.execute(
        select(PatronMessage, User)
        .join(User, User.id == PatronMessage.patron_id)
        .where(
            PatronMessage.channel == MessageChannel.PRINT,
            PatronMessage.status == MessageStatus.QUEUED,
        )
        .order_by(PatronMessage.sent_at.asc())
        .limit(limit)
        .offset(offset)
    )

    items = [
        PrintQueueMessage(
            id=msg.id,
            patron_id=patron.id,
            patron_name=f"{patron.first_name} {patron.last_name}".strip(),
            patron_card=patron.library_card,
            patron_address_line1=patron.address_line1,
            patron_address_line2=patron.address_line2,
            patron_city=patron.city,
            patron_state=patron.state,
            patron_zip_code=patron.zip_code,
            message_type=str(msg.message_type),
            subject=msg.subject,
            body=msg.body,
            sent_at=msg.sent_at,
            status=str(msg.status),
        )
        for msg, patron in rows_q.all()
    ]
    return PrintQueueResponse(items=items, total=total)


@router.post("/{message_id}/mark-printed")
async def mark_message_printed(
    message_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a queued print message as printed. No-op if already printed."""
    msg = await get_or_404(db, PatronMessage, message_id, "Message not found")

    if msg.channel != MessageChannel.PRINT:
        raise HTTPException(
            status_code=400,
            detail=f"Message {message_id} is not on the print channel "
                   f"(channel={msg.channel.value})",
        )

    if msg.status == MessageStatus.PRINTED:
        return {"id": msg.id, "status": msg.status.value, "already_printed": True}

    if msg.status != MessageStatus.QUEUED:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot mark printed from status={msg.status.value}; "
                   f"must be queued",
        )

    msg.status = MessageStatus.PRINTED
    await db.flush()
    return {"id": msg.id, "status": msg.status.value, "already_printed": False}
