"""
OverDrive Background Sync Service.

Provides scheduled background tasks for synchronizing OverDrive data:
- Sync patron checkouts and holds
- Update availability cache
- Expire local checkout/hold records
- Collect circulation statistics
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal
from ..models.overdrive import (
    OverDriveAvailabilityCache,
    OverDriveCheckout,
    OverDriveCheckoutStatus,
    OverDriveCirculationStat,
    OverDriveHold,
    OverDriveHoldStatus,
    OverDrivePatronToken,
)
from ..models.user import User
from ..core.encryption import decrypt_token
from .overdrive_service import OverDriveError, get_overdrive_service
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()


async def sync_patron_overdrive_data(user_id: int, db: AsyncSession) -> dict[str, int]:
    """
    Sync a single patron's OverDrive checkouts and holds.

    Args:
        user_id: User ID to sync
        db: Database session

    Returns:
        Dict with counts of synced checkouts and holds
    """
    result = {"checkouts_synced": 0, "holds_synced": 0, "errors": 0}

    if not settings.overdrive_enabled:
        return result

    # Get patron token
    token_result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == user_id,
            OverDrivePatronToken.expires_at > utc_now(),
        )
    )
    token_record = token_result.scalar_one_or_none()

    if not token_record:
        return result

    service = get_overdrive_service()

    try:
        # Sync checkouts
        od_checkouts = await service.get_patron_checkouts(decrypt_token(token_record.access_token))
        for od in od_checkouts:
            try:
                od_checkout_id = od.get("reserveId") or od.get("id")
                existing = await db.execute(
                    select(OverDriveCheckout).where(
                        OverDriveCheckout.overdrive_checkout_id == od_checkout_id
                    )
                )
                checkout = existing.scalar_one_or_none()

                if checkout:
                    checkout.synced_at = utc_now()
                else:
                    expires = od.get("expires", "")
                    expires_at = (
                        datetime.fromisoformat(expires.replace("Z", "+00:00"))
                        if expires
                        else utc_now() + timedelta(days=14)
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
                        )
                        if od.get("checkoutDate")
                        else utc_now(),
                        expires_at=expires_at,
                        synced_at=utc_now(),
                    )
                    db.add(checkout)
                result["checkouts_synced"] += 1
            except Exception as e:
                logger.warning(f"Error syncing checkout: {e}")
                result["errors"] += 1

        # Sync holds
        od_holds = await service.get_patron_holds(decrypt_token(token_record.access_token))
        for od in od_holds:
            try:
                od_hold_id = od.get("reserveId") or od.get("id")
                existing = await db.execute(
                    select(OverDriveHold).where(
                        OverDriveHold.overdrive_hold_id == od_hold_id
                    )
                )
                hold = existing.scalar_one_or_none()

                if hold:
                    hold.position = od.get("holdListPosition")
                    hold.estimated_wait_days = od.get("estimatedWaitDays")
                    hold.synced_at = utc_now()
                    if od.get("holdSuspension"):
                        hold.is_suspended = True
                        hold.status = OverDriveHoldStatus.suspended
                else:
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
                result["holds_synced"] += 1
            except Exception as e:
                logger.warning(f"Error syncing hold: {e}")
                result["errors"] += 1

    except OverDriveError as e:
        logger.error(f"OverDrive API error during sync for user {user_id}: {e}")
        result["errors"] += 1

    return result


async def sync_all_patron_overdrive_data() -> dict[str, Any]:
    """
    Background job to sync all patron OverDrive data.

    Syncs checkouts and holds for all patrons with valid tokens.
    Should run every 15-30 minutes.
    """
    logger.info("Starting OverDrive patron data sync")
    totals = {
        "patrons_synced": 0,
        "checkouts_synced": 0,
        "holds_synced": 0,
        "errors": 0,
    }

    if not settings.overdrive_enabled:
        logger.info("OverDrive is disabled, skipping sync")
        return totals

    try:
        async with AsyncSessionLocal() as db:
            # Get all valid patron tokens
            result = await db.execute(
                select(OverDrivePatronToken.user_id).where(
                    OverDrivePatronToken.expires_at > utc_now()
                )
            )
            user_ids = [row[0] for row in result.all()]

            logger.info(f"Found {len(user_ids)} patrons with valid OverDrive tokens")

            for user_id in user_ids:
                try:
                    sync_result = await sync_patron_overdrive_data(user_id, db)
                    totals["patrons_synced"] += 1
                    totals["checkouts_synced"] += sync_result["checkouts_synced"]
                    totals["holds_synced"] += sync_result["holds_synced"]
                    totals["errors"] += sync_result["errors"]
                except Exception as e:
                    logger.error(f"Error syncing patron {user_id}: {e}")
                    totals["errors"] += 1

            await db.commit()

        logger.info(
            "OverDrive patron data sync completed",
            extra=totals,
        )

    except Exception as e:
        logger.error(f"Fatal error in OverDrive patron sync: {e}", exc_info=True)
        totals["errors"] += 1

    return totals


async def expire_overdrive_checkouts() -> dict[str, int]:
    """
    Mark expired OverDrive checkouts.

    Runs hourly to update status of checkouts that have passed their expiry.
    Also logs reading activity entries so patrons see expiry in their feed.
    """
    logger.info("Starting OverDrive checkout expiration check")
    expired_count = 0

    if not settings.overdrive_enabled:
        return {"expired": 0}

    try:
        async with AsyncSessionLocal() as db:
            # Fetch expired checkouts before updating so we have user_id/title
            fetch_result = await db.execute(
                select(
                    OverDriveCheckout.id,
                    OverDriveCheckout.user_id,
                    OverDriveCheckout.title,
                ).where(
                    and_(
                        OverDriveCheckout.status == OverDriveCheckoutStatus.active,
                        OverDriveCheckout.expires_at < utc_now(),
                    )
                )
            )
            expiring_rows = fetch_result.all()

            if expiring_rows:
                expired_ids = [row.id for row in expiring_rows]
                await db.execute(
                    update(OverDriveCheckout)
                    .where(OverDriveCheckout.id.in_(expired_ids))
                    .values(status=OverDriveCheckoutStatus.expired)
                )

                # Log activity for each expired checkout
                from .reading_activity_service import ReadingActivityService
                for row in expiring_rows:
                    try:
                        await ReadingActivityService.log_ebook_expired(
                            db,
                            user_id=row.user_id,
                            title=row.title,
                        )
                    except Exception:
                        logger.warning(
                            "Failed to log ebook_expired activity for user %s",
                            row.user_id,
                        )

            expired_count = len(expiring_rows)

            await db.commit()

        logger.info("Marked %s OverDrive checkouts as expired", expired_count)

    except Exception as e:
        logger.error("Error expiring OverDrive checkouts: %s", e, exc_info=True)

    return {"expired": expired_count}


async def expire_overdrive_holds() -> dict[str, int]:
    """
    Mark expired OverDrive holds.

    Runs hourly to update status of ready holds that have passed their expiry.
    """
    logger.info("Starting OverDrive hold expiration check")
    expired_count = 0

    if not settings.overdrive_enabled:
        return {"expired": 0}

    try:
        async with AsyncSessionLocal() as db:
            # Find expired ready holds
            result = await db.execute(
                update(OverDriveHold)
                .where(
                    and_(
                        OverDriveHold.status == OverDriveHoldStatus.ready,
                        OverDriveHold.expires_at.isnot(None),
                        OverDriveHold.expires_at < utc_now(),
                    )
                )
                .values(status=OverDriveHoldStatus.expired)
                .returning(OverDriveHold.id)
            )
            expired_ids = result.scalars().all()
            expired_count = len(expired_ids)

            await db.commit()

        logger.info(f"Marked {expired_count} OverDrive holds as expired")

    except Exception as e:
        logger.error(f"Error expiring OverDrive holds: {e}", exc_info=True)

    return {"expired": expired_count}


async def cleanup_availability_cache() -> dict[str, int]:
    """
    Clean up expired availability cache entries.

    Runs hourly to remove stale cache data.
    """
    logger.info("Starting OverDrive availability cache cleanup")
    deleted_count = 0

    if not settings.overdrive_enabled:
        return {"deleted": 0}

    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(OverDriveAvailabilityCache).where(
                    OverDriveAvailabilityCache.expires_at < utc_now()
                )
            )
            expired_entries = result.scalars().all()
            deleted_count = len(expired_entries)

            for entry in expired_entries:
                await db.delete(entry)

            await db.commit()

        logger.info(f"Cleaned up {deleted_count} expired availability cache entries")

    except Exception as e:
        logger.error(f"Error cleaning availability cache: {e}", exc_info=True)

    return {"deleted": deleted_count}


async def collect_daily_circulation_stats() -> dict[str, Any]:
    """
    Collect daily circulation statistics for OverDrive.

    Runs once daily to aggregate checkout/hold data for reporting.
    """
    logger.info("Starting OverDrive daily statistics collection")

    if not settings.overdrive_enabled:
        return {"collected": False}

    try:
        async with AsyncSessionLocal() as db:
            yesterday = (utc_now() - timedelta(days=1)).date()
            day_start = datetime.combine(yesterday, datetime.min.time()).replace(
                tzinfo=timezone.utc
            )
            day_end = day_start + timedelta(days=1)

            # Check if we already have stats for this date
            existing = await db.execute(
                select(OverDriveCirculationStat).where(
                    OverDriveCirculationStat.stat_date == yesterday
                )
            )
            if existing.scalar_one_or_none():
                logger.info(f"Stats already exist for {yesterday}, skipping")
                return {"collected": False, "reason": "already_exists"}

            # Count checkouts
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

            # Count holds fulfilled
            holds_filled_result = await db.execute(
                select(func.count(OverDriveHold.id)).where(
                    OverDriveHold.status == OverDriveHoldStatus.fulfilled,
                    OverDriveHold.updated_at >= day_start,
                    OverDriveHold.updated_at < day_end,
                )
            )
            total_holds_filled = holds_filled_result.scalar() or 0

            # Format breakdown
            format_result = await db.execute(
                select(
                    OverDriveCheckout.format,
                    func.count(OverDriveCheckout.id).label("count"),
                )
                .where(
                    OverDriveCheckout.checked_out_at >= day_start,
                    OverDriveCheckout.checked_out_at < day_end,
                )
                .group_by(OverDriveCheckout.format)
            )
            checkouts_by_format = {}
            for row in format_result.all():
                if row.format:
                    checkouts_by_format[str(row.format.value)] = row.count

            # Top titles
            top_titles_result = await db.execute(
                select(
                    OverDriveCheckout.title,
                    OverDriveCheckout.author,
                    func.count(OverDriveCheckout.id).label("count"),
                )
                .where(
                    OverDriveCheckout.checked_out_at >= day_start,
                    OverDriveCheckout.checked_out_at < day_end,
                )
                .group_by(OverDriveCheckout.title, OverDriveCheckout.author)
                .order_by(func.count(OverDriveCheckout.id).desc())
                .limit(10)
            )
            top_checkouts = [
                {"title": row.title, "author": row.author, "checkouts": row.count}
                for row in top_titles_result.all()
            ]

            # Create stats record
            stat = OverDriveCirculationStat(
                stat_date=yesterday,
                total_checkouts=total_checkouts,
                unique_users=unique_users,
                total_holds_placed=total_holds_placed,
                total_holds_filled=total_holds_filled,
                checkouts_by_format=checkouts_by_format,
                top_checkouts=top_checkouts,
            )
            db.add(stat)
            await db.commit()

            logger.info(
                f"Collected OverDrive stats for {yesterday}",
                extra={
                    "total_checkouts": total_checkouts,
                    "unique_users": unique_users,
                    "total_holds_placed": total_holds_placed,
                },
            )

            return {
                "collected": True,
                "date": str(yesterday),
                "total_checkouts": total_checkouts,
                "unique_users": unique_users,
            }

    except Exception as e:
        logger.error(f"Error collecting OverDrive stats: {e}", exc_info=True)
        return {"collected": False, "error": str(e)}


async def reconcile_patron_checkouts(user_id: int, db: AsyncSession) -> dict[str, int]:
    """
    Reconcile a patron's local checkout state with OverDrive.

    Compares locally-stored active checkouts against the OverDrive API
    and fixes any drift caused by missed webhooks.

    Args:
        user_id: User ID to reconcile
        db: Database session

    Returns:
        Dict with counts of corrections made
    """
    result = {"expired_locally": 0, "new_checkouts": 0, "errors": 0}

    if not settings.overdrive_enabled:
        return result

    token_result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == user_id,
            OverDrivePatronToken.expires_at > utc_now(),
        )
    )
    token_record = token_result.scalar_one_or_none()
    if not token_record:
        return result

    service = get_overdrive_service()

    try:
        od_checkouts = await service.get_patron_checkouts(decrypt_token(token_record.access_token))
        od_checkout_ids = {
            c.get("reserveId") or c.get("id") for c in od_checkouts
        }

        # Find local active checkouts not in OverDrive → expired
        local_result = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.user_id == user_id,
                OverDriveCheckout.status == OverDriveCheckoutStatus.active,
            )
        )
        local_checkouts = local_result.scalars().all()

        for checkout in local_checkouts:
            if checkout.overdrive_checkout_id not in od_checkout_ids:
                checkout.status = OverDriveCheckoutStatus.expired
                result["expired_locally"] += 1
                logger.info(
                    f"Reconciliation: expired stale checkout {checkout.id} "
                    f"for user {user_id}"
                )

    except OverDriveError as e:
        logger.error(f"OverDrive API error during checkout reconciliation for user {user_id}: {e}")
        result["errors"] += 1

    return result


async def reconcile_patron_holds(user_id: int, db: AsyncSession) -> dict[str, int]:
    """
    Reconcile a patron's local hold state with OverDrive.

    Compares locally-stored holds against the OverDrive API and fixes
    any drift caused by missed webhooks (e.g., hold became ready but
    webhook was lost).

    Args:
        user_id: User ID to reconcile
        db: Database session

    Returns:
        Dict with counts of corrections made
    """
    result = {"status_updated": 0, "expired_locally": 0, "errors": 0}

    if not settings.overdrive_enabled:
        return result

    token_result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == user_id,
            OverDrivePatronToken.expires_at > utc_now(),
        )
    )
    token_record = token_result.scalar_one_or_none()
    if not token_record:
        return result

    service = get_overdrive_service()

    try:
        od_holds = await service.get_patron_holds(decrypt_token(token_record.access_token))
        od_hold_map = {
            (h.get("reserveId") or h.get("id")): h for h in od_holds
        }
        set(od_hold_map.keys())

        # Check local holds
        local_result = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.user_id == user_id,
                OverDriveHold.status.in_([
                    OverDriveHoldStatus.pending,
                    OverDriveHoldStatus.ready,
                    OverDriveHoldStatus.suspended,
                ]),
            )
        )
        local_holds = local_result.scalars().all()

        for hold in local_holds:
            od_data = od_hold_map.get(hold.overdrive_product_id)
            if od_data is None:
                # Hold no longer in OverDrive → mark expired
                hold.status = OverDriveHoldStatus.expired
                result["expired_locally"] += 1
                logger.info(
                    f"Reconciliation: expired missing hold {hold.id} "
                    f"for user {user_id}"
                )
            elif od_data.get("isReady") and hold.status != OverDriveHoldStatus.ready:
                # Hold became ready but we missed the webhook
                hold.status = OverDriveHoldStatus.ready
                hold.ready_at = utc_now()
                result["status_updated"] += 1
                logger.info(
                    f"Reconciliation: hold {hold.id} now ready "
                    f"for user {user_id} (missed webhook)"
                )

    except OverDriveError as e:
        logger.error(f"OverDrive API error during hold reconciliation for user {user_id}: {e}")
        result["errors"] += 1

    return result


async def cleanup_expired_patron_tokens() -> dict[str, int]:
    """
    Clean up expired patron tokens.

    Runs daily to remove old tokens.
    """
    logger.info("Starting OverDrive patron token cleanup")
    deleted_count = 0

    try:
        async with AsyncSessionLocal() as db:
            # Delete tokens expired more than 7 days ago
            cutoff = utc_now() - timedelta(days=7)

            result = await db.execute(
                select(OverDrivePatronToken).where(
                    OverDrivePatronToken.expires_at < cutoff
                )
            )
            expired_tokens = result.scalars().all()
            deleted_count = len(expired_tokens)

            for token in expired_tokens:
                await db.delete(token)

            await db.commit()

        logger.info(f"Cleaned up {deleted_count} expired patron tokens")

    except Exception as e:
        logger.error(f"Error cleaning patron tokens: {e}", exc_info=True)

    return {"deleted": deleted_count}
