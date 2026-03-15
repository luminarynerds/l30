"""Fine listing and summary endpoints."""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.pagination_config import PaginationDefaults
from ....core.pagination import PaginationParams, calculate_total_pages
from ....schemas.common import PaginatedResponse, PaginationInfo
from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout
from ....models.fine import Fine, FineStatus, FineType
from ....models.user import User
from ....schemas.fine import FineResponse, FineSummary
from ....services.fine_service import get_user_fines_summary
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/fines", response_model=PaginatedResponse[FineResponse])
@handle_service_errors("Failed to retrieve fines")
async def get_user_fines(
    include_paid: bool = True,
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's fines (unpaid and optionally paid) with pagination."""
    # First check active checkouts for overdue fines
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    for checkout in active_checkouts.scalars().all():
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    # Build count query
    count_query = select(func.count(Fine.id)).where(Fine.user_id == current_user.id)
    if not include_paid:
        count_query = count_query.where(Fine.status == FineStatus.unpaid)

    count_result = await db.execute(count_query)
    total = count_result.scalar() or 0

    # Build data query
    query = (
        select(Fine, Checkout, CatalogItem)
        .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Fine.user_id == current_user.id)
    )

    if not include_paid:
        query = query.where(Fine.status == FineStatus.unpaid)

    query = query.order_by(Fine.created_at.desc()).offset(pagination.offset).limit(pagination.limit)

    result = await db.execute(query)
    rows = result.all()

    items = [
        FineResponse(
            id=fine.id,
            user_id=fine.user_id,
            checkout_id=fine.checkout_id,
            fine_type=fine.fine_type,
            status=fine.status,
            amount=fine.amount,
            amount_paid=fine.amount_paid,
            description=fine.description,
            notes=fine.notes,
            created_at=fine.created_at,
            updated_at=fine.updated_at,
            paid_at=fine.paid_at,
            waived_at=fine.waived_at,
            waived_by_id=fine.waived_by_id,
            balance=fine.balance,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
        )
        for fine, checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/fines/summary", response_model=FineSummary)
async def get_fines_summary(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get summary of user's fines."""
    # Delegate to service layer
    summary_data = await get_user_fines_summary(current_user.id, db)

    return FineSummary(
        total_outstanding=summary_data["total_outstanding"],
        total_paid=summary_data["total_paid"],
        outstanding_count=summary_data["outstanding_count"],
        paid_count=summary_data["paid_count"],
    )


