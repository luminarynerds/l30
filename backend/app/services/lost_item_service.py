# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Lost Item Detection Service

Provides functionality to automatically detect and process items that have been
overdue for an extended period (default 30+ days) and mark them as lost.

When an item is marked lost:
- The checkout status is updated to "lost"
- The catalog item status is updated to "lost"
- A "lost item" fine is created for the patron (replacement cost)
- Optionally, the patron is notified via email
"""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_email, COLORS
from ..core.frontend_routes import routes
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.user import User

settings = get_settings()


@dataclass
class LostItemResult:
    """Result of processing a single lost item."""
    checkout_id: int
    item_id: int
    item_title: str
    patron_id: int
    patron_name: str
    patron_email: Optional[str]
    days_overdue: int
    fine_amount: Decimal
    fine_id: int
    notification_sent: bool


@dataclass
class LostItemProcessingReport:
    """Summary report of lost item processing."""
    processed_count: int
    total_fines_amount: Decimal
    notifications_sent: int
    notifications_failed: int
    items: List[LostItemResult]
    errors: List[str]


async def get_overdue_items_for_lost_processing(
    db: AsyncSession,
    threshold_days: Optional[int] = None,
    lock_records: bool = False,
) -> List[tuple]:
    """
    Get all checkouts that are overdue beyond the threshold days.

    Args:
        db: Database session
        threshold_days: Number of days overdue before marking as lost.
                       If not provided, uses the configured default (30 days).
        lock_records: If True, use SELECT FOR UPDATE with skip_locked to prevent
                     concurrent processing of the same checkouts.

    Returns:
        List of tuples containing (Checkout, CatalogItem, User)
    """
    if threshold_days is None:
        threshold_days = settings.lost_item_threshold_days

    threshold_date = datetime.now(timezone.utc) - timedelta(days=threshold_days)

    # Find active/overdue checkouts where due_date is older than threshold
    # Use skip_locked to prevent duplicate processing by concurrent workers
    query = (
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
        .where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            Checkout.due_date < threshold_date,
        )
        .order_by(Checkout.due_date)
    )

    if lock_records:
        query = query.with_for_update(skip_locked=True)

    result = await db.execute(query)

    return result.all()


async def send_lost_item_notification(
    to_email: str,
    first_name: str,
    item_title: str,
    item_author: Optional[str],
    fine_amount: Decimal,
    days_overdue: int,
) -> bool:
    """
    Send notification to patron that their item has been marked as lost.

    Args:
        to_email: Patron's email address
        first_name: Patron's first name
        item_title: Title of the lost item
        item_author: Author of the item (optional)
        fine_amount: Replacement cost charged
        days_overdue: Number of days the item was overdue

    Returns:
        True if email was sent successfully, False otherwise
    """
    account_url = routes.url(settings.frontend_url, routes.account_fines)
    author_line = f"<p style=\"color: {COLORS['text_light']}; margin: 5px 0;\">by {item_author}</p>" if item_author else ""

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Item Marked as Lost</h2>
        <p>Hi {first_name},</p>
        <p>The following item was checked out to your account and is now <strong>{days_overdue} days overdue</strong>.
        As a result, it has been marked as lost and a replacement fee has been added to your account.</p>

        <div style="background-color: #FEF3E2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E89B44;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item_title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Days Overdue:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{days_overdue} days</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Replacement Fee:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">${fine_amount:.2f}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            <strong>Found the item?</strong> If you locate this item and return it in good condition,
            please bring it to the library. Staff may be able to waive or reduce the replacement fee.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{account_url}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Account
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            If you have questions about this fee, please contact the library staff.
        </p>
    </div>
    """

    return await send_email(to_email, f"Item Marked as Lost: {item_title}", html)


async def process_single_lost_item(
    checkout: Checkout,
    item: CatalogItem,
    patron: User,
    db: AsyncSession,
    replacement_cost: Optional[Decimal] = None,
    send_notification: bool = True,
) -> LostItemResult:
    """
    Process a single overdue checkout as lost.

    Args:
        checkout: The overdue checkout
        item: The catalog item
        patron: The patron who has the item
        db: Database session
        replacement_cost: Override for the replacement cost. If not provided,
                         uses the configured default.
        send_notification: Whether to send email notification to patron

    Returns:
        LostItemResult with details of the processed item
    """
    if replacement_cost is None:
        replacement_cost = Decimal(str(settings.lost_item_default_replacement_cost))

    # Calculate days overdue
    now = datetime.now(timezone.utc)
    if checkout.due_date.tzinfo:
        now = datetime.now(checkout.due_date.tzinfo)
    days_overdue = (now - checkout.due_date).days

    # Update checkout status to lost
    checkout.status = CheckoutStatus.lost

    # Update item status to lost
    item.status = ItemStatus.lost

    # Check if a lost item fine already exists for this checkout
    # Use FOR UPDATE to prevent duplicate fines from concurrent processing
    existing_fine_result = await db.execute(
        select(Fine)
        .where(
            Fine.checkout_id == checkout.id,
            Fine.fine_type == FineType.lost_item,
        )
        .with_for_update()
    )
    existing_fine = existing_fine_result.scalar_one_or_none()

    if existing_fine:
        # Fine already exists, use it
        fine = existing_fine
    else:
        # Create lost item fine
        fine = Fine(
            user_id=patron.id,
            checkout_id=checkout.id,
            fine_type=FineType.lost_item,
            status=FineStatus.unpaid,
            amount=replacement_cost,
            description=f"Lost item replacement cost: {item.title}",
            notes=f"Item marked as lost after {days_overdue} days overdue",
        )
        db.add(fine)
        await db.flush()  # Get the fine ID

    # Send notification if requested
    notification_sent = False
    if send_notification and patron.email:
        notification_sent = await send_lost_item_notification(
            to_email=patron.email,
            first_name=patron.first_name,
            item_title=item.title,
            item_author=item.author,
            fine_amount=replacement_cost,
            days_overdue=days_overdue,
        )

    return LostItemResult(
        checkout_id=checkout.id,
        item_id=item.id,
        item_title=item.title,
        patron_id=patron.id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        patron_email=patron.email,
        days_overdue=days_overdue,
        fine_amount=replacement_cost,
        fine_id=fine.id,
        notification_sent=notification_sent,
    )


async def process_lost_items(
    db: AsyncSession,
    threshold_days: Optional[int] = None,
    replacement_cost: Optional[Decimal] = None,
    send_notifications: bool = True,
    dry_run: bool = False,
) -> LostItemProcessingReport:
    """
    Process all items that should be marked as lost.

    This function identifies all checkouts that are overdue beyond the threshold
    and processes them as lost items.

    Args:
        db: Database session
        threshold_days: Number of days overdue before marking as lost.
                       If not provided, uses the configured default (30 days).
        replacement_cost: Override for the replacement cost. If not provided,
                         uses the configured default.
        send_notifications: Whether to send email notifications to patrons
        dry_run: If True, don't actually make changes, just report what would happen

    Returns:
        LostItemProcessingReport with summary of all processed items
    """
    # Use locking when actually processing to prevent duplicate processing
    # by concurrent workers. Don't lock for dry_run (just previewing).
    overdue_items = await get_overdue_items_for_lost_processing(
        db, threshold_days, lock_records=not dry_run
    )

    results = []
    errors = []
    total_fines = Decimal("0.00")
    notifications_sent = 0
    notifications_failed = 0

    for checkout, item, patron in overdue_items:
        try:
            if dry_run:
                # In dry run mode, calculate what would happen
                cost = replacement_cost or Decimal(str(settings.lost_item_default_replacement_cost))
                now = datetime.now(timezone.utc)
                if checkout.due_date.tzinfo:
                    now = datetime.now(checkout.due_date.tzinfo)
                days_overdue = (now - checkout.due_date).days

                result = LostItemResult(
                    checkout_id=checkout.id,
                    item_id=item.id,
                    item_title=item.title,
                    patron_id=patron.id,
                    patron_name=f"{patron.first_name} {patron.last_name}",
                    patron_email=patron.email,
                    days_overdue=days_overdue,
                    fine_amount=cost,
                    fine_id=0,  # No fine created in dry run
                    notification_sent=False,
                )
            else:
                result = await process_single_lost_item(
                    checkout=checkout,
                    item=item,
                    patron=patron,
                    db=db,
                    replacement_cost=replacement_cost,
                    send_notification=send_notifications,
                )

            results.append(result)
            total_fines += result.fine_amount

            if result.notification_sent:
                notifications_sent += 1
            elif send_notifications and patron.email:
                notifications_failed += 1

        except Exception as e:
            errors.append(f"Error processing checkout {checkout.id}: {str(e)}")

    if not dry_run:
        await db.commit()

    return LostItemProcessingReport(
        processed_count=len(results),
        total_fines_amount=total_fines,
        notifications_sent=notifications_sent,
        notifications_failed=notifications_failed,
        items=results,
        errors=errors,
    )


async def get_lost_item_candidates_count(
    db: AsyncSession,
    threshold_days: Optional[int] = None,
) -> int:
    """
    Get the count of items that would be marked as lost.

    Useful for previewing before running the actual process.

    Args:
        db: Database session
        threshold_days: Number of days overdue before marking as lost.

    Returns:
        Number of items that would be marked as lost
    """
    items = await get_overdue_items_for_lost_processing(db, threshold_days)
    return len(items)
