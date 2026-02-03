"""
Example: Unified Circulation Router with RBAC

Shows how to consolidate patron and staff endpoints by:
1. Using a single router with role-based dependencies
2. Calling shared service methods with is_staff/allow_override flags
3. Eliminating duplicate endpoint logic

Pattern used here should replace both circulation.py and staff_circulation.py routers.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...schemas.circulation import CheckoutCreate, CheckoutResponse, HoldResponse
from ...services.unified_circulation_service import (
    checkout_item,
    checkin_item,
    checkin_by_barcode,
    renew_checkout,
)
from .auth import get_current_user


# =============================================================================
# RBAC DEPENDENCIES
# =============================================================================


def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return current_user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require admin role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# =============================================================================
# ROUTER SETUP
# =============================================================================

router = APIRouter(prefix="/circulation", tags=["circulation"])


# =============================================================================
# CHECKOUT ENDPOINTS (UNIFIED with RBAC)
# =============================================================================


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout_item_endpoint(
    checkout_in: CheckoutCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Checkout item - Patron self-checkout.
    Uses shared service with is_staff_operation=False.
    """
    response, item = await checkout_item(
        patron=current_user,
        item_id=checkout_in.item_id,
        db=db,
        is_staff_operation=False,  # Enforce fine checks
    )
    return response


@router.get("/staff/checkout", response_model=CheckoutResponse)
@router.post("/staff/checkout", response_model=CheckoutResponse)
async def staff_checkout_endpoint(
    patron_id: int = Query(...),
    item_id: int = Query(...),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff checkout for patron (no fine restrictions).
    Uses same service with is_staff_operation=True.
    """
    patron_result = await db.execute(
        select(User).where(User.id == patron_id)
    )
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    response, item = await checkout_item(
        patron=patron,
        item_id=item_id,
        db=db,
        is_staff_operation=True,  # Skip fine checks
    )
    return response


# =============================================================================
# CHECKIN ENDPOINTS (UNIFIED with RBAC)
# =============================================================================


@router.get("/return/{checkout_id}", response_model=CheckoutResponse)
@router.post("/return/{checkout_id}", response_model=CheckoutResponse)
async def checkin_endpoint(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Checkin item - Patron returns own checkout.
    Uses shared service, no notifications.
    """
    response, item = await checkin_item(
        checkout_id=checkout_id,
        patron_id=current_user.id,
        db=db,
        send_notifications=False,  # Patrons don't send notifications
    )
    return response


@router.get("/staff/checkin/{checkout_id}", response_model=CheckoutResponse)
@router.post("/staff/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin_endpoint(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff checkin any patron's item.
    Uses shared service with notifications enabled.
    """
    # Staff can checkin any checkout, so we need to fetch patron_id from checkout
    from sqlalchemy import select
    from ...models.circulation import Checkout

    checkout_result = await db.execute(
        select(Checkout).where(Checkout.id == checkout_id)
    )
    checkout = checkout_result.scalar_one_or_none()
    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    response, item = await checkin_item(
        checkout_id=checkout_id,
        patron_id=checkout.user_id,
        db=db,
        send_notifications=True,  # Staff sends notifications
    )
    return response


@router.get("/staff/checkin-barcode", response_model=CheckoutResponse)
@router.post("/staff/checkin-barcode", response_model=CheckoutResponse)
async def staff_checkin_barcode_endpoint(
    barcode: str = Query(...),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff checkin by barcode (no checkout ID needed).
    Uses barcode-specific handler with notifications.
    """
    response, item = await checkin_by_barcode(
        barcode=barcode,
        db=db,
        send_notifications=True,
    )
    return response


# =============================================================================
# RENEWAL ENDPOINTS (UNIFIED with RBAC)
# =============================================================================


@router.get("/renew/{checkout_id}", response_model=CheckoutResponse)
@router.post("/renew/{checkout_id}", response_model=CheckoutResponse)
async def renew_endpoint(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Patron renew checkout (enforces fine checks).
    Uses shared service with allow_override=False.
    """
    response, item = await renew_checkout(
        checkout_id=checkout_id,
        patron_id=current_user.id,
        db=db,
        allow_override=False,  # Enforce fine checks
    )
    return response


@router.get("/staff/override-renew/{checkout_id}", response_model=CheckoutResponse)
@router.post("/staff/override-renew/{checkout_id}", response_model=CheckoutResponse)
async def staff_override_renew_endpoint(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff renew checkout (skips fine checks).
    Uses shared service with allow_override=True.
    """
    from sqlalchemy import select
    from ...models.circulation import Checkout

    checkout_result = await db.execute(
        select(Checkout).where(Checkout.id == checkout_id)
    )
    checkout = checkout_result.scalar_one_or_none()
    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    response, item = await renew_checkout(
        checkout_id=checkout_id,
        patron_id=checkout.user_id,
        db=db,
        allow_override=True,  # Skip fine checks
    )
    return response


# =============================================================================
# NOTES FOR MIGRATION
# =============================================================================

"""
KEY PATTERNS DEMONSTRATED:

1. RBAC DEPENDENCY INJECTION
   - require_staff(), require_admin() are role gates
   - get_current_user() is base dependency
   - Routers use these to enforce permissions

2. SHARED SERVICE CALLS
   - Both patron and staff use checkout_item(), but with different flags
   - checkout_item(..., is_staff_operation=False/True)
   - renew_checkout(..., allow_override=False/True)

3. CONDITIONAL BEHAVIOR
   - Fine checks: only for patrons (is_staff_operation=False)
   - Notifications: only for staff (send_notifications=True in checkin)
   - Hold processing: same for both (internal helper)

4. ENDPOINT NAMING
   - Patron endpoints: /circulation/checkout, /return/{id}, /renew/{id}
   - Staff endpoints: /circulation/staff/checkout, /staff/checkin/{id}, etc.
   - This maintains clear separation in API docs while reusing service logic

NEXT STEPS FOR ACTUAL MIGRATION:
1. Move these endpoints into circulation.py
2. Remove staff_circulation.py entirely
3. Update imports in __init__.py to point to new service
4. Run tests to ensure backward compatibility
5. Update API documentation to reflect consolidated endpoints
"""


@router.get("/checkout")
async def check_checkout(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkout."""
    return {"status": "ok"}

