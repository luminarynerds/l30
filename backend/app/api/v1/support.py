"""
Support Tickets API
Handles creation and management of support tickets and escalations from guided walkthroughs
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.support_ticket import SupportTicket, SupportTicketStatus, SupportTicketContactMethod
from ...models.user import User
from .auth import get_current_user, get_optional_user
from .dependencies import require_admin

router = APIRouter(prefix="/support", tags=["support"])


# ============================================================================
# Schemas
# ============================================================================


class SupportTicketBase(BaseModel):
    """Base support ticket fields"""

    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=20)
    guide_title: Optional[str] = Field(default=None, max_length=255)
    step_number: Optional[int] = None
    total_steps: Optional[int] = None
    issue_description: str = Field(..., min_length=1)
    contact_method: str = Field(..., pattern="^(email|phone|visit)$")


class SupportTicketCreate(SupportTicketBase):
    """Create a new support ticket"""

    timestamp: str = Field(..., description="ISO format timestamp from client")


class SupportTicketUpdate(BaseModel):
    """Update support ticket (staff only)"""

    status: Optional[str] = Field(default=None, pattern="^(open|in_progress|resolved|closed)$")
    internal_notes: Optional[str] = None


class SupportTicketResponse(BaseModel):
    """Response when creating a support ticket"""

    ticket_id: str
    status: str
    reference_number: str
    message: str

    class Config:
        from_attributes = True


class SupportTicketDetail(BaseModel):
    """Detailed view of a support ticket"""

    id: int
    ticket_number: str
    name: str
    email: str
    phone: Optional[str]
    guide_title: Optional[str]
    step_number: Optional[int]
    total_steps: Optional[int]
    issue_description: str
    contact_method: str
    status: str
    submitted_at: datetime
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime]
    internal_notes: Optional[str]

    class Config:
        from_attributes = True


class SupportTicketListResponse(BaseModel):
    """List of support tickets"""

    tickets: List[SupportTicketDetail]
    total: int


# ============================================================================
# Helper Functions
# ============================================================================


def generate_ticket_number() -> str:
    """Generate a unique ticket number"""
    # Format: SUPPORT-YYYY-XXXXXX where X is random alphanumeric
    now = datetime.now(timezone.utc)
    year = now.year
    random_part = str(uuid.uuid4()).replace("-", "")[:8].upper()
    return f"SUPPORT-{year}-{random_part}"


# ============================================================================
# API Endpoints
# ============================================================================


@router.post("/tickets", response_model=SupportTicketResponse, status_code=status.HTTP_201_CREATED)
async def create_support_ticket(
    ticket_data: SupportTicketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
) -> SupportTicketResponse:
    """
    Create a new support ticket from escalation modal or support request

    - **name**: Patron's full name
    - **email**: Patron's email address
    - **phone**: Patron's phone number (optional)
    - **guide_title**: Title of the guide they were on
    - **step_number**: Current step number (optional)
    - **total_steps**: Total steps in guide (optional)
    - **issue_description**: Description of the issue
    - **contact_method**: Preferred contact method (email, phone, visit)
    - **timestamp**: ISO format timestamp from client
    """

    # Validate contact method
    try:
        SupportTicketContactMethod(ticket_data.contact_method)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid contact method. Must be one of: email, phone, visit",
        )

    # Generate unique ticket number
    ticket_number = generate_ticket_number()

    # Create support ticket
    new_ticket = SupportTicket(
        ticket_number=ticket_number,
        name=ticket_data.name.strip(),
        email=ticket_data.email.lower().strip(),
        phone=ticket_data.phone.strip() if ticket_data.phone else None,
        guide_title=ticket_data.guide_title,
        step_number=ticket_data.step_number,
        total_steps=ticket_data.total_steps,
        issue_description=ticket_data.issue_description.strip(),
        contact_method=SupportTicketContactMethod(ticket_data.contact_method),
        status=SupportTicketStatus.OPEN,
        submitted_at=datetime.fromisoformat(ticket_data.timestamp),
    )

    # If user is authenticated, we could optionally link the ticket
    # This is optional - support tickets should work for unauthenticated users too

    db.add(new_ticket)
    await db.flush()  # Ensure ID is generated
    await db.commit()

    return SupportTicketResponse(
        ticket_id=str(new_ticket.id),
        status=new_ticket.status.value,
        reference_number=new_ticket.ticket_number,
        message=f"Your support request has been received. Reference number: {new_ticket.ticket_number}. We'll contact you via {new_ticket.contact_method.value} soon.",
    )


@router.get("/tickets/user/me", response_model=SupportTicketListResponse)
async def get_user_support_tickets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> SupportTicketListResponse:
    """
    Get all support tickets for the current authenticated user by email

    Requires authentication. Returns tickets matching the user's email address.
    """

    # Query tickets by user's email
    query = select(SupportTicket).where(
        SupportTicket.email == current_user.email
    ).order_by(desc(SupportTicket.created_at))

    # Get total count
    count_query = select(func.count()).select_from(SupportTicket).where(
        SupportTicket.email == current_user.email
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    tickets = result.scalars().all()

    return SupportTicketListResponse(
        tickets=[SupportTicketDetail.from_orm(t) for t in tickets],
        total=total,
    )


@router.get("/tickets/{ticket_id}", response_model=SupportTicketDetail)
async def get_support_ticket(
    ticket_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SupportTicketDetail:
    """
    Get details of a specific support ticket

    Authenticated users can only view their own tickets (by email).
    Staff/admins can view any ticket.
    """

    # Get the ticket
    query = select(SupportTicket).where(SupportTicket.id == ticket_id)
    result = await db.execute(query)
    ticket = result.scalar_one_or_none()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support ticket not found",
        )

    # Check permissions - users can only view their own tickets
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"] and ticket.email != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view this ticket",
        )

    return SupportTicketDetail.from_orm(ticket)


@router.patch("/tickets/{ticket_id}", response_model=SupportTicketDetail)
async def update_support_ticket(
    ticket_id: int,
    update_data: SupportTicketUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> SupportTicketDetail:
    """
    Update a support ticket (staff/admin only)

    Can update:
    - status: open, in_progress, resolved, closed
    - internal_notes: Staff notes (not visible to patron)
    """

    # Get the ticket
    query = select(SupportTicket).where(SupportTicket.id == ticket_id)
    result = await db.execute(query)
    ticket = result.scalar_one_or_none()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support ticket not found",
        )

    # Update status if provided
    if update_data.status:
        try:
            ticket.status = SupportTicketStatus(update_data.status)
            # Set resolved_at timestamp when marking as resolved or closed
            if update_data.status in ["resolved", "closed"]:
                ticket.resolved_at = datetime.now(timezone.utc)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid status. Must be one of: open, in_progress, resolved, closed",
            )

    # Update internal notes if provided
    if update_data.internal_notes is not None:
        ticket.internal_notes = update_data.internal_notes.strip()

    ticket.updated_at = datetime.now(timezone.utc)
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    return SupportTicketDetail.from_orm(ticket)


@router.post("/tickets/{ticket_id}/notes", response_model=SupportTicketDetail)
async def add_support_ticket_note(
    ticket_id: int,
    note_data: BaseModel,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> SupportTicketDetail:
    """
    Add a note/comment to a support ticket (staff/admin only)
    """

    # Get the ticket
    query = select(SupportTicket).where(SupportTicket.id == ticket_id)
    result = await db.execute(query)
    ticket = result.scalar_one_or_none()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support ticket not found",
        )

    # Append note to internal notes
    note_text = getattr(note_data, "note", "")
    timestamp = datetime.now(timezone.utc).isoformat()
    new_note = f"[{timestamp}] {current_user.email}: {note_text}"

    if ticket.internal_notes:
        ticket.internal_notes += f"\n{new_note}"
    else:
        ticket.internal_notes = new_note

    ticket.updated_at = datetime.now(timezone.utc)
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    return SupportTicketDetail.from_orm(ticket)


@router.post("/tickets/{ticket_id}/close", response_model=SupportTicketDetail)
async def close_support_ticket(
    ticket_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> SupportTicketDetail:
    """
    Close a support ticket (staff/admin only)

    Marks the ticket as closed and sets the resolved_at timestamp.
    """

    # Get the ticket
    query = select(SupportTicket).where(SupportTicket.id == ticket_id)
    result = await db.execute(query)
    ticket = result.scalar_one_or_none()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support ticket not found",
        )

    ticket.status = SupportTicketStatus.CLOSED
    ticket.resolved_at = datetime.now(timezone.utc)
    ticket.updated_at = datetime.now(timezone.utc)

    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    return SupportTicketDetail.from_orm(ticket)


@router.get("/tickets", response_model=SupportTicketListResponse)
async def list_support_tickets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
    status_filter: Optional[str] = Query(
        default=None,
        description="Filter by status: open, in_progress, resolved, closed",
    ),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> SupportTicketListResponse:
    """
    List all support tickets (staff/admin only)

    Supports filtering by status and pagination.
    """

    query = select(SupportTicket)

    # Apply status filter if provided
    if status_filter:
        try:
            SupportTicketStatus(status_filter)
            query = query.where(SupportTicket.status == SupportTicketStatus(status_filter))
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid status filter. Must be one of: open, in_progress, resolved, closed",
            )

    # Order by most recent first
    query = query.order_by(desc(SupportTicket.created_at))

    # Get total count
    count_query = select(func.count()).select_from(SupportTicket)
    if status_filter:
        count_query = count_query.where(SupportTicket.status == SupportTicketStatus(status_filter))
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    tickets = result.scalars().all()

    return SupportTicketListResponse(
        tickets=[SupportTicketDetail.from_orm(t) for t in tickets],
        total=total,
    )
