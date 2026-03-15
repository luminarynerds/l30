import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import get_settings
from ....core.database import get_db
from ....models.overdrive import *
from ....models.user import User
from ....schemas.overdrive import *
from ....services.overdrive_service import *
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# =============================================================================

@router.get("/account/checkouts", response_model=List[UnifiedCheckout])
async def get_unified_checkouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all patron checkouts (physical + digital).

    Combines local circulation checkouts with OverDrive digital checkouts
    for a unified view of the patron's borrowed items.
    """
    from ...models.circulation import Checkout, CheckoutStatus
    from ...models.catalog import CatalogItem

    unified = []

    # Get physical checkouts
    physical_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )

    for checkout, item in physical_result.all():
        unified.append(UnifiedCheckout(
            id=checkout.id,
            source="local",
            title=item.title,
            author=item.author,
            cover_url=item.cover_url,
            item_type=item.item_type.value,
            status=checkout.status.value,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            can_renew=checkout.renewal_count < 3,  # Configurable
        ))

    # Get digital checkouts if OverDrive is enabled
    if settings.overdrive_enabled:
        digital_result = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.user_id == current_user.id,
                OverDriveCheckout.status == OverDriveCheckoutStatus.active,
            ).order_by(OverDriveCheckout.expires_at)
        )

        for checkout in digital_result.scalars().all():
            unified.append(UnifiedCheckout(
                id=checkout.id,
                source="overdrive",
                title=checkout.title,
                author=checkout.author,
                cover_url=checkout.cover_url,
                item_type="ebook" if "ebook" in str(checkout.format) else "audiobook",
                format=str(checkout.format.value) if checkout.format else None,
                status=checkout.status.value,
                checked_out_at=checkout.checked_out_at,
                due_date=checkout.expires_at,
                can_renew=False,  # OverDrive doesn't support renewals
                overdrive_id=checkout.overdrive_product_id,
                download_url=checkout.download_url,
            ))

    # Sort by due date
    unified.sort(key=lambda x: x.due_date)
    return unified


@router.get("/account/holds", response_model=List[UnifiedHold])
async def get_unified_holds(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all patron holds (physical + digital).

    Combines local circulation holds with OverDrive digital holds
    for a unified view of the patron's waitlist items.
    """
    from ...models.circulation import Hold, HoldStatus
    from ...models.catalog import CatalogItem

    unified = []

    # Get physical holds
    physical_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )

    for hold, item in physical_result.all():
        unified.append(UnifiedHold(
            id=hold.id,
            source="local",
            title=item.title,
            author=item.author,
            cover_url=item.cover_url,
            item_type=item.item_type.value,
            status=hold.status.value,
            position=hold.position,
            created_at=hold.created_at,
            expires_at=hold.expires_at,
            ready_at=hold.notified_at if hold.status == HoldStatus.ready else None,
        ))

    # Get digital holds if OverDrive is enabled
    if settings.overdrive_enabled:
        digital_result = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.user_id == current_user.id,
                OverDriveHold.status.in_([
                    OverDriveHoldStatus.pending,
                    OverDriveHoldStatus.ready,
                    OverDriveHoldStatus.suspended,
                ]),
            ).order_by(OverDriveHold.created_at)
        )

        for hold in digital_result.scalars().all():
            unified.append(UnifiedHold(
                id=hold.id,
                source="overdrive",
                title=hold.title,
                author=hold.author,
                cover_url=hold.cover_url,
                item_type="ebook" if hold.format and "ebook" in str(hold.format) else "digital",
                status=hold.status.value,
                position=hold.position,
                estimated_wait_days=hold.estimated_wait_days,
                created_at=hold.created_at,
                expires_at=hold.expires_at,
                ready_at=hold.ready_at,
                overdrive_id=hold.overdrive_product_id,
                is_suspended=hold.is_suspended,
            ))

    return unified


@router.get("/account/summary", response_model=PatronAccountSummary)
async def get_account_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get summary of patron's unified account."""
    from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
    from ...core.authorization import get_user_role_settings

    # Get role settings for limits
    settings_data = await get_user_role_settings(current_user, db)
    max_checkouts = settings_data.max_checkouts if settings_data else 10
    max_holds = settings_data.max_holds if settings_data else 5

    # Count physical checkouts
    physical_checkouts_result = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    physical_checkouts = len(physical_checkouts_result.scalars().all())

    # Count physical holds
    physical_holds_result = await db.execute(
        select(Hold).where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    physical_holds = len(physical_holds_result.scalars().all())

    digital_checkouts = 0
    digital_holds = 0

    if settings.overdrive_enabled:
        # Count digital checkouts
        digital_checkouts_result = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.user_id == current_user.id,
                OverDriveCheckout.status == OverDriveCheckoutStatus.active,
            )
        )
        digital_checkouts = len(digital_checkouts_result.scalars().all())

        # Count digital holds
        digital_holds_result = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.user_id == current_user.id,
                OverDriveHold.status.in_([
                    OverDriveHoldStatus.pending,
                    OverDriveHoldStatus.ready,
                ]),
            )
        )
        digital_holds = len(digital_holds_result.scalars().all())

    return PatronAccountSummary(
        physical_checkouts=physical_checkouts,
        physical_holds=physical_holds,
        digital_checkouts=digital_checkouts,
        digital_holds=digital_holds,
        max_checkouts=max_checkouts,
        max_holds=max_holds,
        max_digital_checkouts=10,  # OverDrive typically allows 10
        max_digital_holds=10,
    )


# =============================================================================
# Helper Functions
# =============================================================================

async def _sync_checkouts_to_local(
    user_id: int,
    od_checkouts: list[dict],
    db: AsyncSession,
) -> None:
    """Sync OverDrive checkouts to local database."""
    for od in od_checkouts:
        od_checkout_id = od.get("reserveId") or od.get("id")

        existing = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.overdrive_checkout_id == od_checkout_id
            )
        )
        checkout = existing.scalar_one_or_none()

        if checkout:
            # Update existing
            checkout.synced_at = utc_now()
        else:
            # Create new
            expires = od.get("expires", "")
            expires_at = (
                datetime.fromisoformat(expires.replace("Z", "+00:00"))
                if expires else utc_now() + timedelta(days=14)
            )

            checkout = OverDriveCheckout(
                user_id=user_id,
                overdrive_checkout_id=od_checkout_id,
                overdrive_product_id=od.get("reserveId", od.get("id")),
                title=od.get("title", "Unknown"),
                author=od.get("primaryCreator", {}).get("name"),
                cover_url=od.get("covers", {}).get("cover300Wide", {}).get("href"),
                format=od.get("formats", [{}])[0].get("id", "ebook-epub-adobe"),
                status=OverDriveCheckoutStatus.active,
                checked_out_at=datetime.fromisoformat(
                    od.get("checkoutDate", "").replace("Z", "+00:00")
                ) if od.get("checkoutDate") else utc_now(),
                expires_at=expires_at,
                synced_at=utc_now(),
            )
            db.add(checkout)


async def _sync_holds_to_local(
    user_id: int,
    od_holds: list[dict],
    db: AsyncSession,
) -> None:
    """Sync OverDrive holds to local database."""
    for od in od_holds:
        od_hold_id = od.get("reserveId") or od.get("id")

        existing = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.overdrive_hold_id == od_hold_id
            )
        )
        hold = existing.scalar_one_or_none()

        if hold:
            # Update existing
            hold.position = od.get("holdListPosition")
            hold.estimated_wait_days = od.get("estimatedWaitDays")
            hold.synced_at = utc_now()

            if od.get("holdSuspension"):
                hold.is_suspended = True
                hold.status = OverDriveHoldStatus.suspended
        else:
            # Create new
            status = OverDriveHoldStatus.pending
            if od.get("holdSuspension"):
                status = OverDriveHoldStatus.suspended
            elif od.get("isReady"):
                status = OverDriveHoldStatus.ready

            hold = OverDriveHold(
                user_id=user_id,
                overdrive_hold_id=od_hold_id,
                overdrive_product_id=od.get("reserveId", od.get("id")),
                title=od.get("title", "Unknown"),
                author=od.get("primaryCreator", {}).get("name"),
                cover_url=od.get("covers", {}).get("cover300Wide", {}).get("href"),
                status=status,
                position=od.get("holdListPosition"),
                estimated_wait_days=od.get("estimatedWaitDays"),
                notification_email=od.get("emailAddress"),
                is_suspended=bool(od.get("holdSuspension")),
                synced_at=utc_now(),
            )
            db.add(hold)




