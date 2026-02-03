"""
OverDrive Staff/Admin Routes.

Provides staff and admin endpoints for:
- Collection management (if selection access)
- Circulation statistics and reports
- Sync management
- Integration health monitoring
"""
import logging
from datetime import date, datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.overdrive import (
    OverDriveCheckout,
    OverDriveCheckoutStatus,
    OverDriveCirculationStat,
    OverDriveCatalogLink,
    OverDriveHold,
    OverDriveHoldStatus,
)
from ...models.user import User, UserRole
from ...schemas.overdrive import (
    OverDriveCirculationReport,
    OverDriveCollectionStats,
    OverDriveIntegrationStatus,
    OverDriveSyncStatus,
)
from ...services.overdrive_service import (
    OverDriveError,
    get_overdrive_service,
)
from .auth import get_current_user

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/staff/overdrive", tags=["staff-overdrive"])


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Require staff or higher role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required",
        )
    return current_user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require admin or higher role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


async def require_overdrive_enabled():
    """Require OverDrive to be enabled."""
    if not settings.overdrive_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OverDrive integration is not enabled",
        )


# =============================================================================
# Integration Status & Health
# =============================================================================

@router.get("/status", response_model=OverDriveIntegrationStatus)
async def get_integration_status(
    current_user: User = Depends(require_staff),
):
    """Get detailed OverDrive integration status for staff."""
    service = get_overdrive_service()

    result = OverDriveIntegrationStatus(
        enabled=settings.overdrive_enabled,
        configured=service.is_configured,
    )

    if service.is_configured:
        try:
            library_info = await service.get_library_info()
            result.library_name = library_info.get("name")
            result.library_id = settings.overdrive_library_id
            result.supported_formats = [
                f.get("name") for f in library_info.get("formats", [])
            ]
            result.last_health_check = utc_now()
            result.health_status = "healthy"
        except OverDriveError as e:
            logger.warning(f"OverDrive health check failed: {e}")
            result.health_status = "unhealthy"

    return result


# =============================================================================
# Collection Management
# =============================================================================

@router.get("/collection/stats", response_model=OverDriveCollectionStats)
async def get_collection_stats(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """Get statistics about the OverDrive collection."""
    service = get_overdrive_service()

    # Get collection info from OverDrive
    try:
        collection = await service.get_collection_products(limit=1)
        total_titles = collection.get("totalItems", 0)
    except OverDriveError:
        total_titles = 0

    # Get local stats
    active_checkouts_result = await db.execute(
        select(func.count(OverDriveCheckout.id)).where(
            OverDriveCheckout.status == OverDriveCheckoutStatus.active
        )
    )
    active_checkouts = active_checkouts_result.scalar() or 0

    active_holds_result = await db.execute(
        select(func.count(OverDriveHold.id)).where(
            OverDriveHold.status.in_([
                OverDriveHoldStatus.pending,
                OverDriveHoldStatus.ready,
            ])
        )
    )
    active_holds = active_holds_result.scalar() or 0

    # Get format breakdown from local catalog links
    format_result = await db.execute(
        select(
            func.unnest(OverDriveCatalogLink.formats).label("format"),
            func.count().label("count"),
        ).group_by("format")
    )

    formats_breakdown = {}
    for row in format_result.all():
        if row.format:
            formats_breakdown[str(row.format)] = row.count

    return OverDriveCollectionStats(
        total_titles=total_titles,
        total_copies=0,  # Would need additional API call
        available_copies=0,
        active_checkouts=active_checkouts,
        active_holds=active_holds,
        formats_breakdown=formats_breakdown,
    )


@router.get("/collection/browse")
async def browse_collection(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    sort: str = Query("dateAdded", description="Sort by: dateAdded, title, popularity"),
    order: str = Query("desc", description="Order: asc, desc"),
    current_user: User = Depends(require_staff),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Browse the OverDrive collection.

    Staff can see all titles in the collection with metadata.
    """
    service = get_overdrive_service()

    try:
        collection = await service.get_collection_products(
            limit=limit,
            offset=offset,
            sort=sort,
            order=order,
        )

        return {
            "total_items": collection.get("totalItems", 0),
            "offset": offset,
            "limit": limit,
            "products": [
                {
                    "overdrive_id": p.get("id"),
                    "title": p.get("title"),
                    "author": p.get("primaryCreator", {}).get("name"),
                    "formats": [f.get("name") for f in p.get("formats", [])],
                    "subjects": [s.get("value") for s in p.get("subjects", [])],
                    "date_added": p.get("dateAdded"),
                }
                for p in collection.get("products", [])
            ],
        }

    except OverDriveError as e:
        logger.error(f"Failed to browse collection: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch collection",
        )


@router.get("/collection/advantage")
async def get_advantage_info(
    current_user: User = Depends(require_staff),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get Advantage account information.

    Shows consortium sharing configuration if applicable.
    """
    service = get_overdrive_service()

    try:
        accounts = await service.get_advantage_accounts()
        return {"advantage_accounts": accounts}
    except OverDriveError as e:
        logger.error(f"Failed to get Advantage info: {e}")
        return {"advantage_accounts": []}


# =============================================================================
# Circulation Reports
# =============================================================================

@router.get("/reports/circulation", response_model=OverDriveCirculationReport)
async def get_circulation_report(
    report_date: date = Query(default=None, description="Date for report (defaults to today)"),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get circulation report for a specific date.

    Returns checkout and hold statistics from local tracking.
    """
    if report_date is None:
        report_date = date.today()

    # Check for cached stats
    result = await db.execute(
        select(OverDriveCirculationStat).where(
            OverDriveCirculationStat.stat_date == report_date
        )
    )
    cached_stat = result.scalar_one_or_none()

    if cached_stat:
        return OverDriveCirculationReport(
            report_date=report_date,
            total_checkouts=cached_stat.total_checkouts,
            unique_users=cached_stat.unique_users,
            total_holds_placed=cached_stat.total_holds_placed,
            total_holds_filled=cached_stat.total_holds_filled,
            checkouts_by_format=cached_stat.checkouts_by_format or {},
            top_titles=cached_stat.top_checkouts or [],
        )

    # Calculate from local data
    day_start = datetime.combine(report_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    day_end = day_start + timedelta(days=1)

    # Count checkouts for the day
    checkouts_result = await db.execute(
        select(func.count(OverDriveCheckout.id)).where(
            OverDriveCheckout.checked_out_at >= day_start,
            OverDriveCheckout.checked_out_at < day_end,
        )
    )
    total_checkouts = checkouts_result.scalar() or 0

    # Count unique users
    unique_users_result = await db.execute(
        select(func.count(func.distinct(OverDriveCheckout.user_id))).where(
            OverDriveCheckout.checked_out_at >= day_start,
            OverDriveCheckout.checked_out_at < day_end,
        )
    )
    unique_users = unique_users_result.scalar() or 0

    # Count holds placed
    holds_placed_result = await db.execute(
        select(func.count(OverDriveHold.id)).where(
            OverDriveHold.created_at >= day_start,
            OverDriveHold.created_at < day_end,
        )
    )
    total_holds_placed = holds_placed_result.scalar() or 0

    # Count holds filled (converted to checkouts)
    holds_filled_result = await db.execute(
        select(func.count(OverDriveHold.id)).where(
            OverDriveHold.status == OverDriveHoldStatus.fulfilled,
            OverDriveHold.updated_at >= day_start,
            OverDriveHold.updated_at < day_end,
        )
    )
    total_holds_filled = holds_filled_result.scalar() or 0

    # Get format breakdown
    format_result = await db.execute(
        select(
            OverDriveCheckout.format,
            func.count(OverDriveCheckout.id).label("count"),
        ).where(
            OverDriveCheckout.checked_out_at >= day_start,
            OverDriveCheckout.checked_out_at < day_end,
        ).group_by(OverDriveCheckout.format)
    )

    checkouts_by_format = {}
    for row in format_result.all():
        if row.format:
            checkouts_by_format[str(row.format.value)] = row.count

    # Get top titles
    top_titles_result = await db.execute(
        select(
            OverDriveCheckout.title,
            OverDriveCheckout.author,
            func.count(OverDriveCheckout.id).label("count"),
        ).where(
            OverDriveCheckout.checked_out_at >= day_start,
            OverDriveCheckout.checked_out_at < day_end,
        ).group_by(
            OverDriveCheckout.title,
            OverDriveCheckout.author,
        ).order_by(func.count(OverDriveCheckout.id).desc()).limit(10)
    )

    top_titles = [
        {"title": row.title, "author": row.author, "checkouts": row.count}
        for row in top_titles_result.all()
    ]

    return OverDriveCirculationReport(
        report_date=report_date,
        total_checkouts=total_checkouts,
        unique_users=unique_users,
        total_holds_placed=total_holds_placed,
        total_holds_filled=total_holds_filled,
        checkouts_by_format=checkouts_by_format,
        top_titles=top_titles,
    )


@router.get("/reports/circulation/range")
async def get_circulation_report_range(
    start_date: date = Query(..., description="Start date"),
    end_date: date = Query(..., description="End date"),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get circulation report for a date range.

    Returns aggregated statistics for the specified period.
    """
    start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

    # Total checkouts
    checkouts_result = await db.execute(
        select(func.count(OverDriveCheckout.id)).where(
            OverDriveCheckout.checked_out_at >= start_dt,
            OverDriveCheckout.checked_out_at <= end_dt,
        )
    )
    total_checkouts = checkouts_result.scalar() or 0

    # Unique users
    unique_users_result = await db.execute(
        select(func.count(func.distinct(OverDriveCheckout.user_id))).where(
            OverDriveCheckout.checked_out_at >= start_dt,
            OverDriveCheckout.checked_out_at <= end_dt,
        )
    )
    unique_users = unique_users_result.scalar() or 0

    # Daily breakdown
    daily_result = await db.execute(
        select(
            func.date(OverDriveCheckout.checked_out_at).label("day"),
            func.count(OverDriveCheckout.id).label("count"),
        ).where(
            OverDriveCheckout.checked_out_at >= start_dt,
            OverDriveCheckout.checked_out_at <= end_dt,
        ).group_by(func.date(OverDriveCheckout.checked_out_at))
        .order_by(func.date(OverDriveCheckout.checked_out_at))
    )

    daily_breakdown = [
        {"date": str(row.day), "checkouts": row.count}
        for row in daily_result.all()
    ]

    return {
        "start_date": str(start_date),
        "end_date": str(end_date),
        "total_checkouts": total_checkouts,
        "unique_users": unique_users,
        "average_daily_checkouts": round(total_checkouts / max(1, (end_date - start_date).days + 1), 1),
        "daily_breakdown": daily_breakdown,
    }


@router.get("/reports/sync-from-overdrive")
@router.post("/reports/sync-from-overdrive")
async def sync_circulation_stats_from_overdrive(
    start_date: date = Query(..., description="Start date"),
    end_date: date = Query(..., description="End date"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Sync circulation statistics from OverDrive API.

    Admin-only endpoint to fetch official stats from OverDrive.
    """
    service = get_overdrive_service()

    try:
        start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)

        stats = await service.get_circulation_activity(start_dt, end_dt)

        return {
            "ok": True,
            "message": "Circulation stats synced",
            "data": stats,
        }

    except OverDriveError as e:
        logger.error(f"Failed to sync circulation stats: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch circulation stats from OverDrive",
        )


# =============================================================================
# Sync Management
# =============================================================================

@router.get("/sync/status", response_model=OverDriveSyncStatus)
async def get_sync_status(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get status of OverDrive data synchronization."""

    # Get counts of synced records
    checkouts_result = await db.execute(
        select(func.count(OverDriveCheckout.id))
    )
    checkouts_synced = checkouts_result.scalar() or 0

    holds_result = await db.execute(
        select(func.count(OverDriveHold.id))
    )
    holds_synced = holds_result.scalar() or 0

    catalog_result = await db.execute(
        select(func.count(OverDriveCatalogLink.id))
    )
    catalog_synced = catalog_result.scalar() or 0

    # Get last sync time
    last_sync_result = await db.execute(
        select(func.max(OverDriveCheckout.synced_at))
    )
    last_sync = last_sync_result.scalar()

    return OverDriveSyncStatus(
        enabled=settings.overdrive_enabled,
        last_sync=last_sync,
        checkouts_synced=checkouts_synced,
        holds_synced=holds_synced,
        catalog_items_synced=catalog_synced,
    )


@router.get("/sync/catalog")
@router.post("/sync/catalog")
async def sync_catalog_from_overdrive(
    limit: int = Query(100, ge=1, le=1000, description="Number of items to sync"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Sync catalog items from OverDrive.

    Creates local catalog links for OverDrive products to enable
    unified search and availability display.
    """
    service = get_overdrive_service()

    try:
        collection = await service.get_collection_products(limit=limit)
        synced_count = 0
        errors = []

        for product in collection.get("products", []):
            try:
                od_id = product.get("id")

                # Check if already exists
                existing = await db.execute(
                    select(OverDriveCatalogLink).where(
                        OverDriveCatalogLink.overdrive_product_id == od_id
                    )
                )

                if existing.scalar_one_or_none():
                    continue

                # Create new link
                formats = [f.get("id") for f in product.get("formats", [])]
                subjects = [s.get("value") for s in product.get("subjects", [])]

                # Extract ISBN
                isbn = None
                for identifier in product.get("identifiers", []):
                    if identifier.get("type") in ["ISBN", "ISBN-13"]:
                        isbn = identifier.get("value")
                        break

                link = OverDriveCatalogLink(
                    overdrive_product_id=od_id,
                    isbn=isbn,
                    title=product.get("title", ""),
                    author=product.get("primaryCreator", {}).get("name"),
                    cover_url=product.get("images", {}).get("cover300Wide", {}).get("href"),
                    description=product.get("shortDescription"),
                    formats=formats,
                    publisher=product.get("publisher", {}).get("name"),
                    subjects=subjects,
                    synced_at=utc_now(),
                )
                db.add(link)
                synced_count += 1

            except Exception as e:
                errors.append(f"Failed to sync {product.get('id')}: {e}")

        await db.commit()

        return {
            "ok": True,
            "message": f"Synced {synced_count} catalog items",
            "synced_count": synced_count,
            "errors": errors[:10] if errors else [],
        }

    except OverDriveError as e:
        logger.error(f"Catalog sync failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to sync catalog from OverDrive",
        )


@router.get("/sync/link-to-local")
@router.post("/sync/link-to-local")
async def link_overdrive_to_local_catalog(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Link OverDrive products to local catalog items by ISBN.

    Matches OverDrive products with local catalog items that share
    the same ISBN, enabling unified availability display.
    """
    from ...models.catalog import CatalogItem

    # Find unlinked OverDrive items with ISBNs
    unlinked_result = await db.execute(
        select(OverDriveCatalogLink).where(
            OverDriveCatalogLink.catalog_item_id.is_(None),
            OverDriveCatalogLink.isbn.isnot(None),
        )
    )
    unlinked = unlinked_result.scalars().all()

    linked_count = 0

    for link in unlinked:
        # Find matching local catalog item
        match_result = await db.execute(
            select(CatalogItem).where(CatalogItem.isbn == link.isbn)
        )
        local_item = match_result.scalar_one_or_none()

        if local_item:
            link.catalog_item_id = local_item.id
            linked_count += 1

    await db.commit()

    return {
        "ok": True,
        "message": f"Linked {linked_count} items to local catalog",
        "linked_count": linked_count,
        "unlinked_remaining": len(unlinked) - linked_count,
    }


# =============================================================================
# Patron Lookup (Staff)
# =============================================================================

@router.get("/patrons/{patron_id}/checkouts")
async def get_patron_checkouts(
    patron_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a patron's OverDrive checkouts (staff view)."""
    result = await db.execute(
        select(OverDriveCheckout).where(
            OverDriveCheckout.user_id == patron_id,
        ).order_by(OverDriveCheckout.checked_out_at.desc())
    )
    checkouts = result.scalars().all()

    return [
        {
            "id": c.id,
            "title": c.title,
            "author": c.author,
            "format": c.format.value if c.format else None,
            "status": c.status.value,
            "checked_out_at": c.checked_out_at.isoformat() if c.checked_out_at else None,
            "expires_at": c.expires_at.isoformat() if c.expires_at else None,
            "returned_at": c.returned_at.isoformat() if c.returned_at else None,
        }
        for c in checkouts
    ]


@router.get("/patrons/{patron_id}/holds")
async def get_patron_holds(
    patron_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a patron's OverDrive holds (staff view)."""
    result = await db.execute(
        select(OverDriveHold).where(
            OverDriveHold.user_id == patron_id,
        ).order_by(OverDriveHold.created_at.desc())
    )
    holds = result.scalars().all()

    return [
        {
            "id": h.id,
            "title": h.title,
            "author": h.author,
            "status": h.status.value,
            "position": h.position,
            "estimated_wait_days": h.estimated_wait_days,
            "created_at": h.created_at.isoformat() if h.created_at else None,
            "is_suspended": h.is_suspended,
        }
        for h in holds
    ]
