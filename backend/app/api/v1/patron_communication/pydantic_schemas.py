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



class PatronNoteCreate(BaseModel):
    """Schema for creating a new patron note"""

    content: str = Field(..., min_length=1, max_length=10000)
    category: NoteCategory = NoteCategory.GENERAL
    priority: NotePriority = NotePriority.NORMAL
    is_branch_shared: bool = False
    visible_to_branch_ids: Optional[str] = None
    template_id: Optional[int] = None  # If using a template


class PatronNoteUpdate(BaseModel):
    """Schema for updating a patron note"""

    content: Optional[str] = Field(None, min_length=1, max_length=10000)
    category: Optional[NoteCategory] = None
    priority: Optional[NotePriority] = None
    is_branch_shared: Optional[bool] = None
    visible_to_branch_ids: Optional[str] = None
    change_reason: Optional[str] = None  # Reason for the change (for audit)


class PatronNoteResponse(BaseModel):
    """Response schema for a patron note"""

    id: int
    patron_id: int
    author_id: Optional[int]
    author_name: Optional[str]
    category: str
    content: str
    priority: str
    is_branch_shared: bool
    visible_to_branch_ids: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class NoteAuditResponse(BaseModel):
    """Response schema for a note audit entry"""

    id: int
    note_id: int
    action: str
    changed_by_id: Optional[int]
    changed_by_name: Optional[str]
    previous_content: Optional[str]
    new_content: Optional[str]
    previous_priority: Optional[str]
    new_priority: Optional[str]
    previous_category: Optional[str]
    new_category: Optional[str]
    change_reason: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class NoteTemplateResponse(BaseModel):
    """Response schema for a note template"""

    id: int
    title: str
    description: Optional[str]
    content_template: str
    category: str
    priority: str
    usage_count: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class NoteTemplateCreate(BaseModel):
    """Schema for creating a note template"""

    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    content_template: str = Field(..., min_length=1, max_length=5000)
    category: NoteCategory = NoteCategory.GENERAL
    priority: NotePriority = NotePriority.NORMAL


class PatronPreferenceResponse(BaseModel):
    """Response schema for patron preferences"""

    id: int
    patron_id: int
    prefers_large_print: bool
    prefers_audio_format: bool
    prefers_braille: bool
    handle_fragile_items_with_care: bool
    limited_mobility_assistance_needed: bool
    needs_extra_time_checkout: bool
    preference_notes: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class PatronPreferenceUpdate(BaseModel):
    """Schema for updating patron preferences"""

    prefers_large_print: Optional[bool] = None
    prefers_audio_format: Optional[bool] = None
    prefers_braille: Optional[bool] = None
    handle_fragile_items_with_care: Optional[bool] = None
    limited_mobility_assistance_needed: Optional[bool] = None
    needs_extra_time_checkout: Optional[bool] = None
    preference_notes: Optional[str] = None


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


