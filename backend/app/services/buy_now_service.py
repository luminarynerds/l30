"""
Buy It Now Trigger Service
Determines when the Buy It Now button should appear on an ebook detail page,
and computes demand momentum level for catalog display.
"""
from dataclasses import dataclass
from enum import Enum
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession


class DemandLevel(str, Enum):
    NONE = "none"
    GROWING = "growing"
    HIGH = "high"
    CARD_AVAILABLE = "card_available"


@dataclass
class BuyNowConfig:
    enabled: bool = True
    min_holds_ratio: int = 15
    min_absolute_holds: int = 3
    growing_threshold: int = 5
    high_threshold: int = 10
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
        min_holds_ratio=config.get("min_holds_ratio", 15),
        min_absolute_holds=config.get("min_absolute_holds", 3),
        growing_threshold=config.get("growing_threshold", 5),
        high_threshold=config.get("high_threshold", 10),
        price=config.get("price", 20.00),
    )


async def get_active_holds_count(db: AsyncSession, ebook_id: int) -> int:
    """Count active holds for an indie ebook via its linked catalog item."""
    from ..models.circulation import Hold
    from ..models.indie_author import IndieEbook

    ebook_result = await db.execute(
        select(IndieEbook.catalog_item_id).where(IndieEbook.id == ebook_id)
    )
    catalog_item_id = ebook_result.scalar_one_or_none()
    if not catalog_item_id:
        return 0

    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == catalog_item_id,
            Hold.status.in_(["pending", "ready"]),
        )
    )
    return result.scalar() or 0


def compute_demand_level(
    active_holds: int,
    total_copies: int,
    config: BuyNowConfig,
    force_override: Optional[bool] = None,
) -> tuple[DemandLevel, float]:
    """
    Compute demand level and progress for an ebook.

    Returns:
        (demand_level, demand_progress) where progress is 0.0-1.0
    """
    if force_override is True:
        return DemandLevel.CARD_AVAILABLE, 1.0
    if force_override is False:
        return DemandLevel.NONE, 0.0

    if not config.enabled:
        return DemandLevel.NONE, 0.0

    if total_copies <= 0:
        total_copies = 1

    ratio = active_holds / total_copies
    progress = min(1.0, ratio / config.min_holds_ratio) if config.min_holds_ratio > 0 else 0.0

    if ratio >= config.min_holds_ratio and active_holds >= config.min_absolute_holds:
        return DemandLevel.CARD_AVAILABLE, 1.0
    elif ratio >= config.high_threshold:
        return DemandLevel.HIGH, progress
    elif ratio >= config.growing_threshold:
        return DemandLevel.GROWING, progress

    return DemandLevel.NONE, progress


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
    Convenience wrapper — returns True when demand_level == CARD_AVAILABLE.
    """
    if config is None:
        config = BuyNowConfig()

    level, _ = compute_demand_level(active_holds, total_copies, config, force_override)
    return level == DemandLevel.CARD_AVAILABLE
