# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Resolver for email safeguard knobs that live in both env and DB.

The admin UI (EmailMarketingSection.tsx) writes three values into
``organization_features.configuration.email_marketing``:

- ``email_daily_send_cap``
- ``email_alert_threshold``
- ``email_dedup_window_hours``

The runtime in :mod:`app.core.email_safeguards` historically only read them
from env-backed :class:`Settings`, so the UI inputs were decorative. This
module bridges the two: env wins if explicitly set (proxied by "differs
from hardcoded default"), otherwise DB wins, otherwise the env default
applies. Spec: ``docs/superpowers/specs/2026-05-14-l30-email-safeguard-db-config-spec.md``.

No caching: safeguard call sites run ~once per email send, and the
single-row lookup over ``organization_features`` is cheap.
"""
from typing import Optional

from sqlalchemy import select

from .config import get_settings
from .database import get_async_session
from ..models.organization_features import OrganizationFeatures


DEFAULTS = {
    "email_daily_send_cap": 500,
    "email_alert_threshold": 100,
    "email_dedup_window_hours": 24,
}


async def _get_db_value(field: str) -> Optional[int]:
    """Read ``field`` from ``organization_features.configuration.email_marketing``.

    Returns ``None`` if no row exists, the sub-object is missing, or the
    field is null / zero / non-coercible. Callers fall back to env.
    """
    async with get_async_session() as db:
        result = await db.execute(select(OrganizationFeatures).limit(1))
        row = result.scalar_one_or_none()
        if row is None or not isinstance(row.configuration, dict):
            return None
        em = row.configuration.get("email_marketing")
        if not isinstance(em, dict):
            return None
        val = em.get(field)
        if val is None or val == 0:
            return None
        try:
            return int(val)
        except (TypeError, ValueError):
            return None


async def _resolve(field: str, env_value: int) -> int:
    """Apply env-wins-if-non-default, else DB, else env-default."""
    if env_value and env_value != DEFAULTS[field]:
        return env_value
    db_val = await _get_db_value(field)
    return db_val if db_val is not None else env_value


async def get_daily_send_cap() -> int:
    return await _resolve("email_daily_send_cap", get_settings().email_daily_send_cap)


async def get_alert_threshold() -> int:
    return await _resolve("email_alert_threshold", get_settings().email_alert_threshold)


async def get_dedup_window_hours() -> int:
    return await _resolve("email_dedup_window_hours", get_settings().email_dedup_window_hours)
