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

from ...core.database import get_db
from ...models.patron_communication import (
    MessageChannel,
    MessageType,
    NoteCategory,
    PatronMessage,
    PatronNote,
)
from ...models.user import User, UserRole
from .dependencies import require_staff

router = APIRouter(prefix="/staff/patrons", tags=["patron-communication"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class PatronNoteCreate(BaseModel):
    """Schema for creating a new patron note"""

    content: str = Field(..., min_length=1, max_length=10000)
    category: NoteCategory = NoteCategory.GENERAL


class PatronNoteUpdate(BaseModel):
    """Schema for updating a patron note"""

    content: Optional[str] = Field(None, min_length=1, max_length=10000)
    category: Optional[NoteCategory] = None


class PatronNoteResponse(BaseModel):
    """Response schema for a patron note"""

    id: int
    patron_id: int
    author_id: Optional[int]
    author_name: Optional[str]
    category: str
    content: str
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class PatronNoteListResponse(BaseModel):
    """Response schema for list of patron notes"""

    notes: List[PatronNoteResponse]
    total: int


class PatronMessageCreate(BaseModel):
    """Schema for creating/sending a patron message"""

    message_type: MessageType = MessageType.CUSTOM
    channel: MessageChannel = MessageChannel.EMAIL
    subject: str = Field(..., min_length=1, max_length=500)
    body: str = Field(..., min_length=1, max_length=50000)


class PatronMessageResponse(BaseModel):
    """Response schema for a patron message"""

    id: int
    patron_id: int
    sender_id: Optional[int]
    sender_name: Optional[str]
    message_type: str
    channel: str
    subject: str
    body: str
    recipient_email: Optional[str]
    recipient_phone: Optional[str]
    sent_at: datetime
    delivered: bool
    delivery_error: Optional[str]

    class Config:
        from_attributes = True


class PatronMessageListResponse(BaseModel):
    """Response schema for list of patron messages"""

    messages: List[PatronMessageResponse]
    total: int


class MessageTemplateResponse(BaseModel):
    """Response schema for a message template"""

    id: str
    name: str
    subject: str
    body: str


# =============================================================================
# Message Templates
# =============================================================================

MESSAGE_TEMPLATES = {
    MessageType.OVERDUE_NOTICE: {
        "name": "Overdue Notice",
        "subject": "Library Items Overdue - Action Required",
        "body": """Dear {patron_name},

This is a reminder that you have library items that are currently overdue.

Please return these items as soon as possible to avoid additional late fees.

If you have any questions or need to renew your items, please contact us at the library or visit your account online.

Thank you,
Little Schitt Creek Library""",
    },
    MessageType.HOLD_READY: {
        "name": "Hold Ready for Pickup",
        "subject": "Your Library Hold is Ready for Pickup",
        "body": """Dear {patron_name},

Great news! An item you placed on hold is now ready for pickup at the library.

Please pick up your item within 7 days to avoid it being returned to the shelf.

If you are unable to pick up your hold, please contact us or cancel the hold through your account.

Thank you,
Little Schitt Creek Library""",
    },
    MessageType.FINE_REMINDER: {
        "name": "Fine Reminder",
        "subject": "Outstanding Library Fines - Reminder",
        "body": """Dear {patron_name},

This is a reminder that you have an outstanding fine balance of {fine_amount} on your library account.

To continue enjoying full library privileges, please pay your fines at your earliest convenience.

You can pay in person at the library or contact us to discuss payment options.

Thank you,
Little Schitt Creek Library""",
    },
    MessageType.ACCOUNT_BLOCKED: {
        "name": "Account Blocked Notice",
        "subject": "Your Library Account Has Been Blocked",
        "body": """Dear {patron_name},

Your library account has been temporarily blocked.

This may be due to overdue materials, outstanding fines, or other account issues.

Please contact the library to resolve this matter and restore your borrowing privileges.

Thank you,
Little Schitt Creek Library""",
    },
    MessageType.WELCOME_NEW_PATRON: {
        "name": "Welcome New Patron",
        "subject": "Welcome to Little Schitt Creek Library!",
        "body": """Dear {patron_name},

Welcome to the Little Schitt Creek Library! We're excited to have you as a new patron.

With your library card, you can:
- Borrow books, audiobooks, and other materials
- Access our digital resources and e-books
- Attend library programs and events
- Use our computers and WiFi

Visit us to explore all that your library has to offer!

Thank you,
Little Schitt Creek Library""",
    },
}


# =============================================================================
# Note Endpoints
# =============================================================================


@router.get("/{patron_id}/notes", response_model=PatronNoteListResponse)
async def get_patron_notes(
    patron_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    category: Optional[NoteCategory] = None,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all notes for a patron.

    Staff only - notes are internal and not visible to patrons.
    """
    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    # Build query
    query = select(PatronNote).where(
        and_(PatronNote.patron_id == patron_id, PatronNote.is_deleted == False)
    )

    if category:
        query = query.where(PatronNote.category == category)

    # Get total count
    count_result = await db.execute(
        select(PatronNote.id).where(
            and_(PatronNote.patron_id == patron_id, PatronNote.is_deleted == False)
        )
    )
    total = len(count_result.all())

    # Get notes with pagination
    query = query.order_by(PatronNote.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    notes = result.scalars().all()

    # Fetch author names
    author_ids = [n.author_id for n in notes if n.author_id]
    authors = {}
    if author_ids:
        author_result = await db.execute(
            select(User).where(User.id.in_(author_ids))
        )
        for author in author_result.scalars().all():
            authors[author.id] = f"{author.first_name} {author.last_name}"

    return PatronNoteListResponse(
        notes=[
            PatronNoteResponse(
                id=note.id,
                patron_id=note.patron_id,
                author_id=note.author_id,
                author_name=authors.get(note.author_id) if note.author_id else None,
                category=note.category.value,
                content=note.content,
                created_at=note.created_at,
                updated_at=note.updated_at,
            )
            for note in notes
        ],
        total=total,
    )


@router.post("/{patron_id}/notes", response_model=PatronNoteResponse, status_code=201)
async def create_patron_note(
    patron_id: int,
    note_in: PatronNoteCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new note for a patron.

    Staff only - notes are internal and not visible to patrons.
    """
    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    # Create note
    note = PatronNote(
        patron_id=patron_id,
        author_id=staff_user.id,
        category=note_in.category,
        content=note_in.content,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)

    return PatronNoteResponse(
        id=note.id,
        patron_id=note.patron_id,
        author_id=note.author_id,
        author_name=f"{staff_user.first_name} {staff_user.last_name}",
        category=note.category.value,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.put("/{patron_id}/notes/{note_id}", response_model=PatronNoteResponse)
async def update_patron_note(
    patron_id: int,
    note_id: int,
    note_in: PatronNoteUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update an existing patron note.

    Staff only - only the author or admin can edit notes.
    """
    # Get note
    result = await db.execute(
        select(PatronNote).where(
            and_(
                PatronNote.id == note_id,
                PatronNote.patron_id == patron_id,
                PatronNote.is_deleted == False,
            )
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Check if user can edit (author or admin)
    if note.author_id != staff_user.id and staff_user.role not in [
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
    ]:
        raise HTTPException(
            status_code=403, detail="Only the author or an admin can edit this note"
        )

    # Update fields
    if note_in.content is not None:
        note.content = note_in.content
    if note_in.category is not None:
        note.category = note_in.category

    await db.commit()
    await db.refresh(note)

    # Get author name
    author_name = None
    if note.author_id:
        author_result = await db.execute(
            select(User).where(User.id == note.author_id)
        )
        author = author_result.scalar_one_or_none()
        if author:
            author_name = f"{author.first_name} {author.last_name}"

    return PatronNoteResponse(
        id=note.id,
        patron_id=note.patron_id,
        author_id=note.author_id,
        author_name=author_name,
        category=note.category.value,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.get("/{patron_id}/notes/{note_id}", status_code=204)
@router.delete("/{patron_id}/notes/{note_id}", status_code=204)
async def delete_patron_note(
    patron_id: int,
    note_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Delete a patron note (soft delete).

    Staff only - only the author or admin can delete notes.
    """
    # Get note
    result = await db.execute(
        select(PatronNote).where(
            and_(
                PatronNote.id == note_id,
                PatronNote.patron_id == patron_id,
                PatronNote.is_deleted == False,
            )
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Check if user can delete (author or admin)
    if note.author_id != staff_user.id and staff_user.role not in [
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
    ]:
        raise HTTPException(
            status_code=403, detail="Only the author or an admin can delete this note"
        )

    # Soft delete
    note.is_deleted = True
    note.deleted_at = datetime.now(timezone.utc)
    note.deleted_by_id = staff_user.id

    await db.commit()
    return None


# =============================================================================
# Message Endpoints
# =============================================================================


@router.get("/messages/templates", response_model=List[MessageTemplateResponse])
async def get_message_templates(
    staff_user: User = Depends(require_staff),
):
    """
    Get available message templates.

    Staff only.
    """
    return [
        MessageTemplateResponse(
            id=msg_type.value,
            name=template["name"],
            subject=template["subject"],
            body=template["body"],
        )
        for msg_type, template in MESSAGE_TEMPLATES.items()
    ]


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
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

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
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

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
