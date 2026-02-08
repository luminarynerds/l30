"""API endpoints for social sharing and share tracking."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models import (
    CatalogItem, Event, ReadingList, ShareEvent, ShareableResourceType,
    SharePlatform, ShareStatistics
)
from .dependencies import get_current_user
from ...models.user import User
from .auth import get_current_user

router = APIRouter(prefix="/v1/sharing", tags=["sharing"])


@router.get("/track")
@router.post("/track")
async def track_share(
    resource_type: ShareableResourceType = Query(..., description="Type of resource being shared"),
    resource_id: int = Query(..., description="ID of the resource being shared"),
    platform: SharePlatform = Query(..., description="Platform being shared to"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """
    Track a share event for analytics.

    - **resource_type**: Type of resource (book, event, reading_list, author_profile, staff_pick)
    - **resource_id**: ID of the resource being shared
    - **platform**: Platform shared to (facebook, twitter, linkedin, reddit, email, copy_link, etc.)
    """
    try:
        # Verify the resource exists and get public status
        is_public = True

        if resource_type == ShareableResourceType.book:
            item = (await db.execute(select(CatalogItem).where(CatalogItem.id == resource_id))).scalars().first()
            if not item:
                raise HTTPException(status_code=404, detail="Book not found")
            is_public = True  # Books are always public in library context

        elif resource_type == ShareableResourceType.event:
            event = (await db.execute(select(Event).where(Event.id == resource_id))).scalars().first()
            if not event:
                raise HTTPException(status_code=404, detail="Event not found")
            is_public = event.is_published

        elif resource_type == ShareableResourceType.reading_list:
            reading_list = (await db.execute(select(ReadingList).where(ReadingList.id == resource_id))).scalars().first()
            if not reading_list:
                raise HTTPException(status_code=404, detail="Reading list not found")
            is_public = reading_list.is_public

        else:
            # For other types, assume public
            is_public = True

        # Create share event record
        share_event = ShareEvent(
            user_id=current_user.id,
            resource_type=resource_type,
            resource_id=resource_id,
            platform=platform,
            is_public_resource=is_public,
        )
        db.add(share_event)

        # Update or create share statistics
        stats = (await db.execute(select(ShareStatistics).where(
            ShareStatistics.resource_type == resource_type,
            ShareStatistics.resource_id == resource_id
        ))).scalars().first()

        if not stats:
            stats = ShareStatistics(
                resource_type=resource_type,
                resource_id=resource_id,
                total_shares=1,
            )
            db.add(stats)
        else:
            stats.total_shares += 1

        # Increment platform-specific counter
        if platform == SharePlatform.facebook:
            stats.facebook_shares += 1
        elif platform == SharePlatform.twitter:
            stats.twitter_shares += 1
        elif platform == SharePlatform.linkedin:
            stats.linkedin_shares += 1
        elif platform == SharePlatform.reddit:
            stats.reddit_shares += 1
        elif platform == SharePlatform.email:
            stats.email_shares += 1
        elif platform == SharePlatform.copy_link:
            stats.copy_link_shares += 1
        elif platform == SharePlatform.whatsapp:
            stats.whatsapp_shares += 1
        elif platform == SharePlatform.telegram:
            stats.telegram_shares += 1

        stats.last_shared_at = func.now()

        # Update share_count on the resource itself
        if resource_type == ShareableResourceType.book:
            item = (await db.execute(select(CatalogItem).where(CatalogItem.id == resource_id))).scalars().first()
            if item:
                item.share_count += 1

        elif resource_type == ShareableResourceType.event:
            event = (await db.execute(select(Event).where(Event.id == resource_id))).scalars().first()
            if event:
                event.share_count += 1

        elif resource_type == ShareableResourceType.reading_list:
            reading_list = (await db.execute(select(ReadingList).where(ReadingList.id == resource_id))).scalars().first()
            if reading_list:
                reading_list.share_count += 1

        await db.flush()

        return {
            "success": True,
            "message": f"Share tracked on {platform}",
            "resource_type": resource_type,
            "resource_id": resource_id,
            "platform": platform,
        }

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/{resource_type}/{resource_id}")
async def get_share_stats(
    resource_type: ShareableResourceType,
    resource_id: int,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Get share statistics for a resource.

    - **resource_type**: Type of resource (book, event, reading_list, etc.)
    - **resource_id**: ID of the resource
    """
    stats = (await db.execute(select(ShareStatistics).where(
        ShareStatistics.resource_type == resource_type,
        ShareStatistics.resource_id == resource_id
    ))).scalars().first()

    if not stats:
        # Return default stats if none exist
        return {
            "resource_type": resource_type,
            "resource_id": resource_id,
            "total_shares": 0,
            "facebook_shares": 0,
            "twitter_shares": 0,
            "linkedin_shares": 0,
            "reddit_shares": 0,
            "email_shares": 0,
            "copy_link_shares": 0,
            "whatsapp_shares": 0,
            "telegram_shares": 0,
            "last_shared_at": None,
        }

    return {
        "resource_type": resource_type,
        "resource_id": resource_id,
        "total_shares": stats.total_shares,
        "facebook_shares": stats.facebook_shares,
        "twitter_shares": stats.twitter_shares,
        "linkedin_shares": stats.linkedin_shares,
        "reddit_shares": stats.reddit_shares,
        "email_shares": stats.email_shares,
        "copy_link_shares": stats.copy_link_shares,
        "whatsapp_shares": stats.whatsapp_shares,
        "telegram_shares": stats.telegram_shares,
        "last_shared_at": stats.last_shared_at.isoformat() if stats.last_shared_at else None,
    }


@router.get("/analytics/top-shared")
async def get_top_shared_resources(
    resource_type: Optional[ShareableResourceType] = Query(None),
    limit: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Get the most shared resources.

    - **resource_type**: Filter by resource type (optional)
    - **limit**: Maximum number of results (default: 10, max: 100)
    """
    stmt = select(ShareStatistics).order_by(ShareStatistics.total_shares.desc())

    if resource_type:
        stmt = stmt.where(ShareStatistics.resource_type == resource_type)

    stats = (await db.execute(stmt.limit(limit))).scalars().all()

    return {
        "count": len(stats),
        "resources": [
            {
                "resource_type": s.resource_type,
                "resource_id": s.resource_id,
                "total_shares": s.total_shares,
                "last_shared_at": s.last_shared_at.isoformat() if s.last_shared_at else None,
            }
            for s in stats
        ],
    }


@router.get("/analytics/platform-breakdown")
async def get_platform_breakdown(
    resource_type: Optional[ShareableResourceType] = Query(None),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Get breakdown of shares by platform.

    - **resource_type**: Filter by resource type (optional)
    """
    stmt = select(ShareStatistics)

    if resource_type:
        stmt = stmt.where(ShareStatistics.resource_type == resource_type)

    stats = (await db.execute(stmt)).scalars().all()

    breakdown = {
        "facebook": sum(s.facebook_shares for s in stats),
        "twitter": sum(s.twitter_shares for s in stats),
        "linkedin": sum(s.linkedin_shares for s in stats),
        "reddit": sum(s.reddit_shares for s in stats),
        "email": sum(s.email_shares for s in stats),
        "copy_link": sum(s.copy_link_shares for s in stats),
        "whatsapp": sum(s.whatsapp_shares for s in stats),
        "telegram": sum(s.telegram_shares for s in stats),
    }

    total = sum(breakdown.values())

    return {
        "total_shares": total,
        "by_platform": breakdown,
        "percentages": {
            k: round((v / total * 100) if total > 0 else 0, 2) for k, v in breakdown.items()
        },
    }


@router.get("/user/share-history")
async def get_user_share_history(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """
    Get the current user's share history.

    - **limit**: Number of records to return (default: 50)
    - **offset**: Number of records to skip for pagination (default: 0)
    """
    total_count = (await db.execute(
        select(func.count()).select_from(ShareEvent).where(ShareEvent.user_id == current_user.id)
    )).scalar()

    shares = (await db.execute(
        select(ShareEvent)
        .where(ShareEvent.user_id == current_user.id)
        .order_by(ShareEvent.created_at.desc())
        .offset(offset)
        .limit(limit)
    )).scalars().all()

    return {
        "total_count": total_count,
        "offset": offset,
        "limit": limit,
        "shares": [
            {
                "id": s.id,
                "resource_type": s.resource_type,
                "resource_id": s.resource_id,
                "platform": s.platform,
                "is_public_resource": s.is_public_resource,
                "created_at": s.created_at.isoformat(),
            }
            for s in shares
        ],
    }
