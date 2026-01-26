"""
Acquisition - Fund Management API Endpoints

This module provides endpoints for:
- Fund CRUD operations
- Budget management
- Fiscal year rollover

Related modules:
- acquisition_vendors.py: Vendor management
- acquisition_selection.py: Selection list (wishlist)
- acquisition_po.py: Purchase order workflow
- acquisition_external.py: External catalog search
"""
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.acquisition import Fund, FundStatus
from ...models.user import User, UserRole
from ...schemas.acquisition import (
    FundCreate, FundResponse, FundRolloverRequest, FundUpdate
)
from .auth import get_current_user

router = APIRouter(prefix="/acquisition", tags=["acquisition-funds"])


# ============ Authorization Helpers ============


def require_staff(user: User):
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")


def require_director(user: User):
    """Require user to be admin/director for approvals"""
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=403, detail="Director access required for approvals"
        )


# ============ Fund Routes ============


@router.get("/funds", response_model=dict)
async def list_funds(
    fiscal_year: int | None = Query(None),
    status: FundStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all funds with optional filters"""
    require_staff(current_user)

    query = select(Fund)
    count_query = select(func.count(Fund.id))

    if fiscal_year:
        query = query.where(Fund.fiscal_year == fiscal_year)
        count_query = count_query.where(Fund.fiscal_year == fiscal_year)

    if status:
        query = query.where(Fund.status == status)
        count_query = count_query.where(Fund.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(Fund.name)

    result = await db.execute(query)
    funds = result.scalars().all()

    return {
        "items": [FundResponse.model_validate(f) for f in funds],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/funds", response_model=FundResponse)
async def create_fund(
    fund_in: FundCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new fund"""
    require_director(current_user)

    # Check for duplicate code
    existing = await db.execute(select(Fund).where(Fund.code == fund_in.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Fund code already exists")

    fund = Fund(**fund_in.model_dump())
    db.add(fund)
    await db.commit()
    await db.refresh(fund)
    return fund


@router.get("/funds/{fund_id}", response_model=FundResponse)
async def get_fund(
    fund_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get fund details"""
    require_staff(current_user)

    result = await db.execute(select(Fund).where(Fund.id == fund_id))
    fund = result.scalar_one_or_none()
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")
    return fund


@router.patch("/funds/{fund_id}", response_model=FundResponse)
async def update_fund(
    fund_id: int,
    fund_in: FundUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a fund"""
    require_director(current_user)

    result = await db.execute(select(Fund).where(Fund.id == fund_id))
    fund = result.scalar_one_or_none()
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")

    for field, value in fund_in.model_dump(exclude_unset=True).items():
        setattr(fund, field, value)

    await db.commit()
    await db.refresh(fund)
    return fund


@router.post("/funds/rollover", response_model=dict)
async def rollover_funds(
    request: FundRolloverRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Rollover funds from one fiscal year to another"""
    require_director(current_user)

    # Get source funds
    result = await db.execute(
        select(Fund).where(
            Fund.fiscal_year == request.source_fiscal_year,
            Fund.status == FundStatus.ACTIVE,
        )
    )
    source_funds = result.scalars().all()

    if not source_funds:
        raise HTTPException(
            status_code=404, detail="No active funds found for source fiscal year"
        )

    try:
        created_funds = []
        for source in source_funds:
            # Calculate new allocation
            new_allocation = source.allocated_amount
            if request.carry_forward_unspent:
                unspent = source.available_amount
                new_allocation = new_allocation + unspent

            # Create new fund
            new_fund = Fund(
                code=f"{source.code}-FY{request.target_fiscal_year}",
                name=source.name,
                description=source.description,
                fiscal_year=request.target_fiscal_year,
                allocated_amount=new_allocation,
            )
            db.add(new_fund)
            created_funds.append(new_fund)

            # Close source fund
            source.status = FundStatus.CLOSED

        await db.commit()

        return {
            "message": f"Rolled over {len(created_funds)} funds to FY{request.target_fiscal_year}",
            "funds_created": len(created_funds),
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=500, detail=f"Failed to rollover funds: {str(e)}"
        )
