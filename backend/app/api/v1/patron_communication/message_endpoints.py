"""
Patron Communication API Endpoints

Staff-only endpoints for managing:
- Patron notes (internal staff notes)
- Patron messages (email/SMS communication history)
"""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.patron_communication import (
    MessageChannel,
    MessageType,
    NoteCategory,
    NotePriority,
    PatronMessage,
    PatronNote,
    NoteAudit,
    NoteTemplate,
    PatronPreference,
)
from ....models.user import User, UserRole
from ..dependencies import require_staff


router = APIRouter()



@router.get("/{patron_id}/messages", response_model=PatronMessageListResponse)
async def get_patron_messages(
    patron_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    message_type: Optional[MessageType] = None,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get message history for a patron.

    Staff only.
    """
    # Verify patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # Build query
    query = select(PatronMessage).where(PatronMessage.patron_id == patron_id)

    if message_type:
        query = query.where(PatronMessage.message_type == message_type)

    # Get total count
    count_query = select(PatronMessage.id).where(PatronMessage.patron_id == patron_id)
    if message_type:
        count_query = count_query.where(PatronMessage.message_type == message_type)
    count_result = await db.execute(count_query)
    total = len(count_result.all())

    # Get messages with pagination
    query = query.order_by(PatronMessage.sent_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    messages = result.scalars().all()

    # Fetch sender names
    sender_ids = [m.sender_id for m in messages if m.sender_id]
    senders = {}
    if sender_ids:
        sender_result = await db.execute(
            select(User).where(User.id.in_(sender_ids))
        )
        for sender in sender_result.scalars().all():
            senders[sender.id] = f"{sender.first_name} {sender.last_name}"

    return PatronMessageListResponse(
        messages=[
            PatronMessageResponse(
                id=msg.id,
                patron_id=msg.patron_id,
                sender_id=msg.sender_id,
                sender_name=senders.get(msg.sender_id) if msg.sender_id else None,
                message_type=msg.message_type.value,
                channel=msg.channel.value,
                subject=msg.subject,
                body=msg.body,
                recipient_email=msg.recipient_email,
                recipient_phone=msg.recipient_phone,
                sent_at=msg.sent_at,
                delivered=msg.delivered,
                delivery_error=msg.delivery_error,
            )
            for msg in messages
        ],
        total=total,
    )


@router.post("/{patron_id}/messages", response_model=PatronMessageResponse, status_code=201)
async def send_patron_message(
    patron_id: int,
    message_in: PatronMessageCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a message to a patron and record it in history.

    This endpoint:
    1. Records the message in the database
    2. In a real implementation, would trigger actual email/SMS sending

    Staff only.
    """
    # Get patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Validate channel requirements
    if message_in.channel == MessageChannel.EMAIL and not patron.email:
        raise HTTPException(
            status_code=400, detail="Patron does not have an email address"
        )
    if message_in.channel == MessageChannel.SMS and not patron.phone:
        raise HTTPException(
            status_code=400, detail="Patron does not have a phone number"
        )

    # Replace template variables in subject and body
    patron_name = f"{patron.first_name} {patron.last_name}"
    subject = message_in.subject.replace("{patron_name}", patron_name)
    body = message_in.body.replace("{patron_name}", patron_name)

    # For fine amount, we would need to fetch actual fine balance
    # For now, use a placeholder if the variable exists
    if "{fine_amount}" in body:
        body = body.replace("{fine_amount}", "$0.00")

    # Create message record
    message = PatronMessage(
        patron_id=patron_id,
        sender_id=staff_user.id,
        message_type=message_in.message_type,
        channel=message_in.channel,
        subject=subject,
        body=body,
        recipient_email=patron.email if message_in.channel == MessageChannel.EMAIL else None,
        recipient_phone=patron.phone if message_in.channel == MessageChannel.SMS else None,
        delivered=True,  # In real implementation, this would be set after actual send
    )
    db.add(message)
    await db.commit()
    await db.refresh(message)

    # In a real implementation, we would trigger actual email/SMS sending here
    # using an email service like SendGrid, SES, etc.

    return PatronMessageResponse(
        id=message.id,
        patron_id=message.patron_id,
        sender_id=message.sender_id,
        sender_name=f"{staff_user.first_name} {staff_user.last_name}",
        message_type=message.message_type.value,
        channel=message.channel.value,
        subject=message.subject,
        body=message.body,
        recipient_email=message.recipient_email,
        recipient_phone=message.recipient_phone,
        sent_at=message.sent_at,
        delivered=message.delivered,
        delivery_error=message.delivery_error,
    )
