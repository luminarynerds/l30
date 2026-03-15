import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.inventory import ItemCopy
from ....models.user import User
from ....schemas.analytics import *
from ....middleware.pii_filter import pii_filtered
from ....utils.report_export import make_export_response
from ..auth import get_current_user
from ..dependencies import check_staff_access

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/circulation/daily")
async def get_daily_stats(
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get today's circulation statistics. Add ?format=csv|excel|pdf to download."""
    check_staff_access(current_user)

    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())

    # Checkouts today
    checkouts_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= today_start, Checkout.checked_out_at <= today_end
        )
    )
    checkouts_today = checkouts_result.scalar() or 0

    # Returns today
    returns_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.returned_at >= today_start, Checkout.returned_at <= today_end
        )
    )
    returns_today = returns_result.scalar() or 0

    # Active checkouts
    active_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.status == CheckoutStatus.active)
    )
    active_checkouts = active_result.scalar() or 0

    # Overdue items
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.active,
            Checkout.due_date < datetime.now(timezone.utc),
        )
    )
    overdue_count = overdue_result.scalar() or 0

    # Build data quality warnings
    data_quality = []
    if overdue_count > 0:
        data_quality.append(f"{overdue_count} overdue items need attention.")

    # Get total collection size for ratio check
    collection_result = await db.execute(select(func.count(ItemCopy.id)))
    total_copies = collection_result.scalar() or 0
    if total_copies > 0 and active_checkouts > total_copies * 0.8:
        data_quality.append(
            f"Active checkouts ({active_checkouts}) exceed 80% of collection size ({total_copies}). Verify data accuracy."
        )

    data = {
        "date": date.today().isoformat(),
        "checkouts_today": checkouts_today,
        "returns_today": returns_today,
        "active_checkouts": active_checkouts,
        "overdue_count": overdue_count,
        "data_quality": data_quality,
    }

    if format:
        export = make_export_response(data, format, title="Daily Circulation Statistics", filename_prefix="daily_stats")
        if export:
            return export

    return data


@router.get("/circulation/overdue")
@pii_filtered
async def get_overdue_items(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    min_days_overdue: int | None = Query(None, ge=0, description="Minimum days overdue filter"),
    max_days_overdue: int | None = Query(None, ge=0, description="Maximum days overdue filter"),
    patron_type: str | None = Query(None, description="Filter by patron type (adult, teen, child)"),
    patron_id: int | None = Query(None, description="Filter by specific patron ID"),
    sort_by: str = Query("due_date", description="Sort field: days_overdue, patron_name, due_date, item_title"),
    sort_order: str = Query("asc", description="Sort order: asc or desc"),
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get list of overdue items with patron contact info, filter and sort options.

    PII fields in the response are automatically scoped by the requesting user's
    role.  Volunteers and patron-level users will see redacted contact details.
    """
    check_staff_access(current_user)

    now = datetime.now(timezone.utc)

    # Base query with eager loading of user and item
    query = (
        select(Checkout)
        .where(
            Checkout.status == CheckoutStatus.active,
            Checkout.due_date < now,
        )
        .options(selectinload(Checkout.user), selectinload(Checkout.item))
    )

    # Apply days overdue filters using date math
    if min_days_overdue is not None:
        max_due_date = now - timedelta(days=min_days_overdue)
        query = query.where(Checkout.due_date <= max_due_date)

    if max_days_overdue is not None:
        min_due_date = now - timedelta(days=max_days_overdue)
        query = query.where(Checkout.due_date >= min_due_date)

    # Apply patron type filter
    if patron_type is not None:
        query = query.join(User, Checkout.user_id == User.id).where(User.patron_type == patron_type)

    # Apply patron ID filter
    if patron_id is not None:
        query = query.where(Checkout.user_id == patron_id)

    # Build count query with same filters
    count_query = select(func.count(Checkout.id)).where(
        Checkout.status == CheckoutStatus.active, Checkout.due_date < now
    )
    if min_days_overdue is not None:
        max_due_date = now - timedelta(days=min_days_overdue)
        count_query = count_query.where(Checkout.due_date <= max_due_date)
    if max_days_overdue is not None:
        min_due_date = now - timedelta(days=max_days_overdue)
        count_query = count_query.where(Checkout.due_date >= min_due_date)
    if patron_type is not None:
        count_query = count_query.join(User, Checkout.user_id == User.id).where(User.patron_type == patron_type)
    if patron_id is not None:
        count_query = count_query.where(Checkout.user_id == patron_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply sorting
    # Note: days_overdue sort is equivalent to due_date sort (inversely)
    sort_ascending = sort_order.lower() != "desc"
    if sort_by == "days_overdue":
        # More days overdue = older due_date, so invert the sort
        order_col = Checkout.due_date.asc() if not sort_ascending else Checkout.due_date.desc()
        # Actually: days_overdue asc means least overdue first = newest due_date first = due_date desc
        # days_overdue desc means most overdue first = oldest due_date first = due_date asc
        order_col = Checkout.due_date.desc() if sort_ascending else Checkout.due_date.asc()
    elif sort_by == "due_date":
        order_col = Checkout.due_date.asc() if sort_ascending else Checkout.due_date.desc()
    elif sort_by == "patron_name":
        # Join User if not already joined for patron_type filter
        if patron_type is None:
            query = query.join(User, Checkout.user_id == User.id, isouter=True)
        order_col = User.last_name.asc() if sort_ascending else User.last_name.desc()
    elif sort_by == "item_title":
        query = query.join(CatalogItem, Checkout.item_id == CatalogItem.id, isouter=True)
        order_col = CatalogItem.title.asc() if sort_ascending else CatalogItem.title.desc()
    else:
        # Default to due_date
        order_col = Checkout.due_date.asc()

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(order_col)

    result = await db.execute(query)
    checkouts = result.scalars().all()

    items = []
    for c in checkouts:
        days_overdue = (now - c.due_date).days if c.due_date else 0
        user = c.user

        # Build full address string if available
        address_parts = []
        if user:
            if user.address_line1:
                address_parts.append(user.address_line1)
            if user.address_line2:
                address_parts.append(user.address_line2)
            city_state_zip = []
            if user.city:
                city_state_zip.append(user.city)
            if user.state:
                city_state_zip.append(user.state)
            if user.zip_code:
                city_state_zip.append(user.zip_code)
            if city_state_zip:
                address_parts.append(", ".join(city_state_zip))

        items.append(
            {
                "checkout_id": c.id,
                "patron_id": user.id if user else None,
                "patron_name": user.full_name if user else None,
                "patron_email": user.email if user else None,
                "patron_phone": user.phone if user else None,
                "patron_address": "\n".join(address_parts) if address_parts else None,
                "patron_library_card": user.library_card if user else None,
                "patron_type": user.patron_type if user else None,
                "notice_preference": user.notice_preference.value if user and user.notice_preference else None,
                "item_title": c.item.title if c.item else None,
                "item_author": c.item.author if c.item else None,
                "due_date": c.due_date.isoformat() if c.due_date else None,
                "days_overdue": days_overdue,
                "checked_out_at": c.checked_out_at.isoformat() if c.checked_out_at else None,
            }
        )

    data = {"items": items, "total": total, "page": page}

    if format:
        # Apply PII filtering before exporting to CSV/Excel/PDF so that
        # downloaded files respect the same role-based scoping as JSON.
        from ...core.pii_scope import filter_report_response as _filter
        filtered_for_export, _ = _filter(data, current_user.role)
        export = make_export_response(
            filtered_for_export, format,
            title="Overdue Items Report", filename_prefix="overdue_items",
        )
        if export:
            return export

    return data


@router.get("/circulation/popular")
async def get_popular_items(
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(10, ge=1, le=50),
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get most popular items by checkout count"""
    check_staff_access(current_user)

    since = datetime.now(timezone.utc) - timedelta(days=days)

    query = (
        select(Checkout.item_id, func.count(Checkout.id).label("checkout_count"))
        .where(Checkout.checked_out_at >= since)
        .group_by(Checkout.item_id)
        .order_by(func.count(Checkout.id).desc())
        .limit(limit)
    )

    result = await db.execute(query)
    popular = result.all()

    # Collect item IDs and counts
    item_ids = [item_id for item_id, _ in popular if item_id]
    counts = {item_id: count for item_id, count in popular if item_id}

    if not item_ids:
        return {"period_days": days, "items": []}

    # Fetch all catalog items in a single query (fixes N+1)
    cat_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id.in_(item_ids))
    )
    catalog_items = {item.id: item for item in cat_result.scalars().all()}

    # Build response preserving order from checkout counts
    items = []
    for item_id in item_ids:
        if item_id in catalog_items:
            cat_item = catalog_items[item_id]
            items.append(
                {
                    "catalog_item_id": item_id,
                    "title": cat_item.title,
                    "author": cat_item.author,
                    "checkout_count": counts[item_id],
                }
            )

    data = {"period_days": days, "items": items}

    if format:
        export = make_export_response(data, format, title="Popular Items Report", filename_prefix="popular_items")
        if export:
            return export

    return data


@router.get("/circulation/holds")
async def get_hold_stats(
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get hold queue statistics. Add ?format=csv|excel|pdf to download."""
    check_staff_access(current_user)

    # Pending holds
    pending_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.pending)
    )
    pending = pending_result.scalar() or 0

    # Ready holds
    ready_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.ready)
    )
    ready = ready_result.scalar() or 0

    # Average wait time - Note: fulfilled_at and placed_at columns don't exist in Hold model
    # Using created_at as a placeholder for now, this needs proper migration to add these fields
    # thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    # Commenting out until fulfilled_at and placed_at columns are added to Hold model
    # avg_wait_result = await db.execute(
    #     select(func.avg(
    #         func.extract('epoch', Hold.fulfilled_at - Hold.created_at) / 86400
    #     )).where(
    #         Hold.status == HoldStatus.fulfilled,
    #         Hold.fulfilled_at >= thirty_days_ago
    #     )
    # )
    # avg_wait_days = avg_wait_result.scalar()
    avg_wait_days = None  # Temporarily disabled until migration adds fulfilled_at field

    data = {
        "pending_holds": pending,
        "ready_for_pickup": ready,
        "avg_wait_days": round(float(avg_wait_days), 1) if avg_wait_days else None,
    }

    if format:
        export = make_export_response(data, format, title="Hold Queue Statistics", filename_prefix="hold_stats")
        if export:
            return export

    return data


@router.get("/circulation/fines")
async def get_fine_stats(
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get fine collection statistics. Add ?format=csv|excel|pdf to download."""
    check_staff_access(current_user)

    # Outstanding fines
    outstanding_result = await db.execute(
        select(func.sum(Fine.amount)).where(Fine.status == FineStatus.unpaid)
    )
    outstanding = outstanding_result.scalar() or Decimal("0.00")

    # Paid this month
    first_of_month = date.today().replace(day=1)
    paid_result = await db.execute(
        select(func.sum(Fine.amount)).where(
            Fine.status == FineStatus.paid,
            Fine.paid_at >= datetime.combine(first_of_month, datetime.min.time()),
        )
    )
    paid_this_month = paid_result.scalar() or Decimal("0.00")

    # Waived this month
    waived_result = await db.execute(
        select(func.sum(Fine.amount)).where(
            Fine.status == FineStatus.waived,
            Fine.waived_at >= datetime.combine(first_of_month, datetime.min.time()),
        )
    )
    waived_this_month = waived_result.scalar() or Decimal("0.00")

    # Count of patrons with fines
    patrons_with_fines_result = await db.execute(
        select(func.count(func.distinct(Fine.user_id))).where(
            Fine.status == FineStatus.unpaid
        )
    )
    patrons_with_fines = patrons_with_fines_result.scalar() or 0

    data = {
        "outstanding_total": float(outstanding),
        "paid_this_month": float(paid_this_month),
        "waived_this_month": float(waived_this_month),
        "patrons_with_fines": patrons_with_fines,
    }

    if format:
        export = make_export_response(data, format, title="Fine Collection Statistics", filename_prefix="fine_stats")
        if export:
            return export

    return data


@router.get("/circulation/trends")
async def get_circulation_trends(
    days: int = Query(30, ge=7, le=365),
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get daily checkout trends. Add ?format=csv|excel|pdf to download."""
    check_staff_access(current_user)

    since = date.today() - timedelta(days=days)

    # Get checkouts by day
    query = (
        select(
            func.date(Checkout.checked_out_at).label("day"),
            func.count(Checkout.id).label("count"),
        )
        .where(func.date(Checkout.checked_out_at) >= since)
        .group_by(func.date(Checkout.checked_out_at))
        .order_by(func.date(Checkout.checked_out_at))
    )

    result = await db.execute(query)
    daily_data = result.all()

    data_points = []
    for day, count in daily_data:
        data_points.append(
            {
                "date": day.isoformat() if hasattr(day, "isoformat") else str(day),
                "checkouts": count,
            }
        )

    data = {"period_days": days, "data": data_points}

    if format:
        export = make_export_response(data, format, title="Circulation Trends", filename_prefix="circulation_trends")
        if export:
            return export

    return data


@router.get("/inventory/summary")
async def get_inventory_summary(
    format: str | None = Query(None, description="Export format: csv, excel, pdf (omit for JSON)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get inventory summary statistics. Add ?format=csv|excel|pdf to download."""
    check_staff_access(current_user)

    # Total copies
    total_result = await db.execute(select(func.count(ItemCopy.id)))
    total_copies = total_result.scalar() or 0

    # By condition
    condition_result = await db.execute(
        select(ItemCopy.condition, func.count(ItemCopy.id)).group_by(ItemCopy.condition)
    )
    by_condition = {row[0]: row[1] for row in condition_result.all()}

    # Total catalog items
    catalog_result = await db.execute(select(func.count(CatalogItem.id)))
    total_titles = catalog_result.scalar() or 0

    data = {
        "total_copies": total_copies,
        "total_titles": total_titles,
        "by_condition": by_condition,
    }

    if format:
        export = make_export_response(data, format, title="Inventory Summary", filename_prefix="inventory_summary")
        if export:
            return export

    return data


