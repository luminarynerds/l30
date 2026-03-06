"""Indie Vault - Digital Access Card System Admin Routes

Provides admin endpoints for:
- Managing digital access orders
- Viewing revenue summaries
- Monitoring card distribution

NOTE: Digital Access Card system is a planned feature and these endpoints
provide placeholder admin functionality for future implementation.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/orders", tags=["indie-vault-admin"])


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require admin role for vault management."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required for vault management"
        )
    return current_user


@router.get("", response_model=dict)
async def list_all_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """List all digital access orders (admin view).

    Returns empty list for now - Digital Access Card system is a planned feature.
    """
    return {
        "items": [],
        "page": page,
        "page_size": page_size,
        "total": 0,
        "total_pages": 0,
        "message": "Digital Access Card system is under development"
    }


@router.get("/revenue", response_model=dict)
async def get_revenue_summary(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get revenue summary for digital access orders.

    Returns zero revenue for now - Digital Access Card system is a planned feature.
    """
    return {
        "total_revenue": 0.0,
        "stripe_fees": 0.0,
        "net_revenue": 0.0,
        "completed_orders": 0,
        "currency": "USD",
        "message": "Digital Access Card system is under development"
    }
