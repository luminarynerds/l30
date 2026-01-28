"""
Staff - Patron Management API Endpoints

This module provides endpoints for:
- Patron listing and search
- Patron details view
- Patron profile updates
- Patron blocking/unblocking

Related modules:
- staff_circulation.py: Checkout/checkin operations
- staff_fines.py: Fines management
- staff_catalog.py: Catalog CRUD
- staff_reports.py: Reporting
- staff_dashboard.py: Dashboard statistics
"""
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.user import User, UserRole
from ...schemas.circulation import CheckoutResponse, HoldResponse
from ...schemas.fine import FineResponse
from ...schemas.user import UserResponse, UserUpdate
from .dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-patrons"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class PatronBlock(BaseModel):
    blocked: bool
    reason: str | None = None


class PatronDetailResponse(UserResponse):
    checkouts: list[CheckoutResponse] = []
    holds: list[HoldResponse] = []
    fines: list[FineResponse] = []
    total_fines_owed: Decimal = Decimal("0.00")


class PatronListResponse(BaseModel):
    patrons: list[UserResponse]
    total_count: int


# =============================================================================
# Patron Management Endpoints
# =============================================================================


@router.get("/patrons", response_model=PatronListResponse)
async def list_patrons(
    search: Optional[str] = Query(
        None, description="Search by name, email, or card number"
    ),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Search and list all patrons."""
    query = select(User).where(User.role == UserRole.PATRON)
    count_query = select(func.count(User.id)).where(User.role == UserRole.PATRON)

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.email.ilike(f"%{search}%"),
            User.library_card.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if is_active is not None:
        query = query.where(User.is_active == is_active)
        count_query = count_query.where(User.is_active == is_active)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(User.last_name, User.first_name).offset(offset).limit(limit)
    )
    patrons = result.scalars().all()

    return PatronListResponse(
        patrons=[UserResponse.model_validate(p) for p in patrons],
        total_count=total_count,
    )


@router.get("/patrons/{patron_id}", response_model=PatronDetailResponse)
async def get_patron_detail(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed patron info including checkouts, holds, and fines."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    checkouts = [
        CheckoutResponse(
            id=c.id,
            user_id=c.user_id,
            item_id=c.item_id,
            status=c.status,
            checked_out_at=c.checked_out_at,
            due_date=c.due_date,
            returned_at=c.returned_at,
            renewal_count=c.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for c, item in checkouts_result.all()
    ]

    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )
    holds = [
        HoldResponse(
            id=h.id,
            user_id=h.user_id,
            item_id=h.item_id,
            status=h.status,
            position=h.position,
            created_at=h.created_at,
            notified_at=h.notified_at,
            expires_at=h.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for h, item in holds_result.all()
    ]

    fines_result = await db.execute(
        select(Fine)
        .where(
            Fine.user_id == patron_id,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
        .order_by(Fine.created_at.desc())
    )
    fines_list = fines_result.scalars().all()
    fines = [
        FineResponse(
            id=f.id,
            user_id=f.user_id,
            checkout_id=f.checkout_id,
            fine_type=f.fine_type,
            status=f.status,
            amount=f.amount,
            amount_paid=f.amount_paid,
            balance=f.amount - f.amount_paid,
            description=f.description,
            notes=f.notes,
            created_at=f.created_at,
            paid_at=f.paid_at,
            waived_at=f.waived_at,
            waived_by_id=f.waived_by_id,
        )
        for f in fines_list
    ]

    total_owed = sum(f.balance for f in fines)

    return PatronDetailResponse(
        id=patron.id,
        email=patron.email,
        first_name=patron.first_name,
        last_name=patron.last_name,
        role=patron.role,
        is_active=patron.is_active,
        library_card=patron.library_card,
        phone=patron.phone,
        address=patron.address,
        created_at=patron.created_at,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        total_fines_owed=total_owed,
    )


@router.put("/patrons/{patron_id}", response_model=UserResponse)
@limiter.limit("30/minute")
async def update_patron(
    request: Request,
    patron_id: int,
    patron_update: UserUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update patron information."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    update_data = patron_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patron, field, value)

    await db.commit()
    await db.refresh(patron)
    return patron


@router.post("/patrons/{patron_id}/block", response_model=UserResponse)
@limiter.limit("10/minute")
async def block_unblock_patron(
    request: Request,
    patron_id: int,
    block_data: PatronBlock,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Block or unblock a patron account."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    patron.is_active = not block_data.blocked

    await db.commit()
    await db.refresh(patron)
    return patron


# =============================================================================
# Staff User Management Endpoints
# =============================================================================


class StaffListResponse(BaseModel):
    staff: list[UserResponse]
    total_count: int


@router.get("", response_model=StaffListResponse)
async def list_staff(
    search: Optional[str] = Query(None, description="Search by name or email"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all staff members (STAFF, ADMIN, SUPER_ADMIN roles)."""
    query = select(User).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))
    count_query = select(func.count(User.id)).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.email.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(User.last_name, User.first_name).offset(offset).limit(limit)
    )
    staff = result.scalars().all()

    return StaffListResponse(
        staff=[UserResponse.model_validate(s) for s in staff],
        total_count=total_count,
    )


@router.get("/{staff_id}", response_model=UserResponse)
async def get_staff_member(
    staff_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get specific staff member information."""
    result = await db.execute(
        select(User).where(
            User.id == staff_id,
            User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN])
        )
    )
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")

    return staff
