"""
Buy It Now Trigger Service
Determines when the Buy It Now button should appear on an ebook detail page.
"""
from dataclasses import dataclass
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class BuyNowConfig:
    enabled: bool = True
    min_holds_ratio: int = 3
    min_absolute_holds: int = 3
    price: float = 20.00


async def get_buy_now_config(db: AsyncSession) -> BuyNowConfig:
    """Load Buy It Now config from organization_features."""
    from ..models.organization_features import OrganizationFeatures
    result = await db.execute(select(OrganizationFeatures).limit(1))
    features = result.scalar_one_or_none()

    if not features or not features.configuration:
        return BuyNowConfig()

    config = features.configuration.get("buy_now_trigger", {})
    return BuyNowConfig(
        enabled=config.get("enabled", True),
        min_holds_ratio=config.get("min_holds_ratio", 3),
        min_absolute_holds=config.get("min_absolute_holds", 3),
        price=config.get("price", 20.00),
    )


async def get_active_holds_count(db: AsyncSession, ebook_id: int) -> int:
    """Count active holds for an indie ebook."""
    from ..models.circulation import Hold
    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == ebook_id,
            Hold.status.in_(["pending", "ready"]),
        )
    )
    return result.scalar() or 0


async def should_show_buy_now(
    db: AsyncSession,
    ebook_id: int,
    active_holds: int,
    total_copies: int,
    config: Optional[BuyNowConfig] = None,
    force_override: Optional[bool] = None,
) -> bool:
    """
    Determine if Buy It Now button should appear for an ebook.

    Shows when BOTH conditions met:
    - holds:copies ratio >= min_holds_ratio
    - absolute holds >= min_absolute_holds

    Not sticky — when holds drop below threshold, button disappears.
    """
    if force_override is not None:
        return force_override

    if config is None:
        config = BuyNowConfig()

    if not config.enabled:
        return False

    if total_copies <= 0:
        total_copies = 1

    ratio = active_holds / total_copies

    return (
        ratio >= config.min_holds_ratio
        and active_holds >= config.min_absolute_holds
    )
