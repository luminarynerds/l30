from datetime import datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.circulation import Checkout, CheckoutStatus
from ....models.fine import Fine, FineStatus
from ....models.patron_segmentation import *
from ....models.user import User, UserRole
from ..dependencies import is_admin, require_admin, require_staff
from app.core.datetime_utils import utc_now



# =============================================================================
# Pydantic Schemas - Tags
# =============================================================================


class TagCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    color: str = Field(default=TagColor.BLUE.value)
    description: Optional[str] = Field(None, max_length=255)


class TagUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    color: Optional[str] = None
    description: Optional[str] = Field(None, max_length=255)
    is_active: Optional[bool] = None


class TagResponse(BaseModel):
    id: int
    name: str
    color: str
    description: Optional[str]
    is_custom: bool
    is_active: bool
    created_at: datetime
    patron_count: int = 0

    class Config:
        from_attributes = True


class TagListResponse(BaseModel):
    tags: list[TagResponse]
    total: int


class PatronTagAssignment(BaseModel):
    patron_id: int
    tag_id: int
    notes: Optional[str] = Field(None, max_length=255)


class BulkTagAssignment(BaseModel):
    patron_ids: list[int]
    tag_id: int
    notes: Optional[str] = Field(None, max_length=255)


class PatronTagResponse(BaseModel):
    id: int
    tag_id: int
    tag_name: str
    tag_color: str
    assigned_at: datetime
    notes: Optional[str]

    class Config:
        from_attributes = True


class BulkTagAssignmentResponse(BaseModel):
    """Response for bulk tag assignment operation."""
    assigned: int = Field(..., description="Number of patrons successfully assigned the tag")
    skipped: int = Field(..., description="Number of patrons skipped (not found or already tagged)")
    total_requested: int = Field(..., description="Total number of patron IDs in the request")


# =============================================================================
# Pydantic Schemas - Groups
# =============================================================================


class GroupCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    allow_self_join: bool = False
    max_members: Optional[int] = Field(None, ge=1)


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    allow_self_join: Optional[bool] = None
    max_members: Optional[int] = Field(None, ge=1)


class GroupMemberAdd(BaseModel):
    patron_id: int
    role: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = Field(None, max_length=255)


class BulkGroupMemberAdd(BaseModel):
    patron_ids: list[int]
    role: Optional[str] = Field(None, max_length=50)


class GroupMemberResponse(BaseModel):
    id: int
    patron_id: int
    patron_name: str
    patron_email: str
    joined_at: datetime
    role: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True


class GroupResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    is_active: bool
    allow_self_join: bool
    max_members: Optional[int]
    member_count: int = 0
    created_at: datetime
    created_by_name: Optional[str] = None

    class Config:
        from_attributes = True


class GroupListResponse(BaseModel):
    groups: list[GroupResponse]
    total: int


class GroupDetailResponse(GroupResponse):
    members: list[GroupMemberResponse] = []


class GroupStatsResponse(BaseModel):
    group_id: int
    group_name: str
    member_count: int
    total_checkouts: int
    active_checkouts: int
    total_fines: Decimal
    unpaid_fines: Decimal


class GroupMessageRequest(BaseModel):
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1)


class GroupExportResponse(BaseModel):
    group_name: str
    exported_at: datetime
    member_count: int
    members: list[dict]


class BulkMemberAddResponse(BaseModel):
    """Response for bulk member add operation."""
    added: int = Field(..., description="Number of patrons successfully added to the group")
    skipped: int = Field(..., description="Number of patrons skipped (not found, already member, or capacity reached)")
    total_requested: int = Field(..., description="Total number of patron IDs in the request")


class GroupMessageResponse(BaseModel):
    """Response for group message operation."""
    status: str = Field(..., description="Status of the message operation")
    group_id: int = Field(..., description="ID of the group")
    group_name: str = Field(..., description="Name of the group")
    recipient_count: int = Field(..., description="Number of recipients the message will be sent to")
    subject: str = Field(..., description="Subject of the message")
    message_preview: str = Field(..., description="Preview of the message content")

