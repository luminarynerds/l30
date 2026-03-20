"""
Service for managing indie platform settings stored in indie_platform_settings table.
All behavioral configuration lives here — nothing hardcoded in route handlers.
"""
import logging
from typing import Any, Optional

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_engagement import IndiePlatformSetting

logger = logging.getLogger(__name__)

# Default values — used when a key doesn't exist in the DB yet
SETTING_DEFAULTS: dict[str, Any] = {
    "trust_level_auto_approve_updates": {"0": False, "1": True, "2": True},
    "trust_level_create_events": {"0": False, "1": "staff_approval", "2": True},
    "reactions_enabled": True,
    "reaction_types": [{"slug": "heart", "label": "Love"}],
    "follower_counts_public": True,
    "favorite_counts_public": True,
    "happening_now_enabled": True,
    "for_you_feed_enabled": True,
    "update_max_body_length": 500,
    "editorial_hero_enabled": True,
}

# Keys that are safe to expose to the frontend (no secrets)
PUBLIC_KEYS = {
    "reactions_enabled",
    "reaction_types",
    "follower_counts_public",
    "favorite_counts_public",
    "happening_now_enabled",
    "for_you_feed_enabled",
    "update_max_body_length",
    "editorial_hero_enabled",
}


async def get_setting(db: AsyncSession, key: str) -> Any:
    """Get a single setting value. Returns default if not in DB."""
    result = await db.execute(
        select(IndiePlatformSetting.value).where(IndiePlatformSetting.key == key)
    )
    row = result.scalar_one_or_none()
    if row is not None:
        return row
    return SETTING_DEFAULTS.get(key)


async def get_all_settings(db: AsyncSession) -> dict[str, Any]:
    """Get all settings, merged with defaults."""
    result = await db.execute(select(IndiePlatformSetting))
    db_settings = {row.key: row.value for row in result.scalars().all()}
    merged = {**SETTING_DEFAULTS, **db_settings}
    return merged


async def get_public_settings(db: AsyncSession) -> dict[str, Any]:
    """Get only public-safe settings for frontend consumption."""
    all_settings = await get_all_settings(db)
    return {k: v for k, v in all_settings.items() if k in PUBLIC_KEYS}


async def set_setting(
    db: AsyncSession, key: str, value: Any, user_id: Optional[int] = None
) -> None:
    """Upsert a setting."""
    stmt = (
        pg_insert(IndiePlatformSetting)
        .values(key=key, value=value, updated_by_id=user_id)
        .on_conflict_do_update(
            index_elements=["key"],
            set_={"value": value, "updated_by_id": user_id},
        )
    )
    await db.execute(stmt)
