# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Demand signal capture + aggregation service.

Two responsibilities:

1. ``record_signal`` -- insert one row into ``catalog_demand_signals``.
   This is observability instrumentation; it MUST NEVER raise into the
   caller's path. All exceptions are caught and logged.

2. ``get_top_demand`` -- aggregate signals over a trailing window for
   the staff "selection assistant" report. Groups by
   ``normalized_isbn`` when present, otherwise by ``normalized_title``;
   ranks by recency-weighted count (recent signals weigh more).

Future PRs add ingest hooks for ILL / peak-hold-depth / agent-unfound
on top of this same service. PR7 only ships the failed-search hook.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.database import AsyncSessionLocal
from ..models.catalog_demand_signal import CatalogDemandSignal

logger = logging.getLogger(__name__)


def _normalize_isbn(raw: Optional[str]) -> Optional[str]:
    """Strip non-digit characters; keep trailing X for ISBN-10."""
    if not raw:
        return None
    cleaned = "".join(ch for ch in raw if ch.isdigit() or ch.upper() == "X")
    return cleaned.upper() or None


def _normalize_title(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    return " ".join(raw.strip().split())[:500] or None


async def record_signal(
    db: AsyncSession,
    *,
    signal_type: str,
    query_text: Optional[str] = None,
    normalized_title: Optional[str] = None,
    normalized_isbn: Optional[str] = None,
    normalized_subject: Optional[str] = None,
    patron_id: Optional[int] = None,
    metadata: Optional[dict[str, Any]] = None,
) -> None:
    """Insert one demand-signal row.

    Swallows all exceptions -- this is fire-and-forget observability
    and must never break the caller (e.g. the search endpoint).
    """
    try:
        row = CatalogDemandSignal(
            signal_type=signal_type,
            query_text=query_text[:8192] if query_text else None,
            normalized_title=_normalize_title(normalized_title),
            normalized_isbn=_normalize_isbn(normalized_isbn),
            normalized_subject=normalized_subject,
            patron_id=patron_id,
            metadata_=metadata or {},
        )
        db.add(row)
        await db.commit()
    except Exception:  # pragma: no cover -- defensive
        logger.warning("demand_signal.record_failed", exc_info=True)
        try:
            await db.rollback()
        except Exception:
            pass


async def record_signal_detached(
    *,
    signal_type: str,
    query_text: Optional[str] = None,
    normalized_title: Optional[str] = None,
    normalized_isbn: Optional[str] = None,
    normalized_subject: Optional[str] = None,
    patron_id: Optional[int] = None,
    metadata: Optional[dict[str, Any]] = None,
) -> None:
    """Same as ``record_signal`` but opens its own session.

    Use this from ``asyncio.create_task(...)`` since the request-scoped
    ``AsyncSession`` injected via ``Depends(get_db)`` is closed the
    moment FastAPI returns the response -- the task fires after that
    and would receive a closed session.
    """
    try:
        async with AsyncSessionLocal() as session:
            await record_signal(
                session,
                signal_type=signal_type,
                query_text=query_text,
                normalized_title=normalized_title,
                normalized_isbn=normalized_isbn,
                normalized_subject=normalized_subject,
                patron_id=patron_id,
                metadata=metadata,
            )
    except Exception:  # pragma: no cover -- defensive
        logger.warning("demand_signal.detached_record_failed", exc_info=True)


async def get_top_demand(
    db: AsyncSession,
    *,
    days: int = 30,
    limit: int = 50,
    signal_type: Optional[str] = None,
) -> list[dict[str, Any]]:
    """Aggregate recent demand signals.

    Groups by ``coalesce(normalized_isbn, normalized_title)`` so an
    ISBN-tagged signal is deduplicated against a title-only sibling
    only when they share the same ISBN. Recency weighting: a signal
    from the last 7 days counts double.

    Returns a list of dicts ordered by weighted count desc:
        {
            "key": <isbn or title>,
            "normalized_isbn": <str | None>,
            "normalized_title": <str | None>,
            "signal_type": <str>,
            "count": <int>,
            "weighted_count": <float>,
            "most_recent": <iso8601 str>,
        }
    """
    days = max(1, min(days, 365))
    limit = max(1, min(limit, 200))

    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    recent_cutoff = datetime.now(timezone.utc) - timedelta(days=7)

    group_key = func.coalesce(
        CatalogDemandSignal.normalized_isbn,
        CatalogDemandSignal.normalized_title,
    ).label("group_key")

    # Recency weighting: a signal inside the last 7 days counts double.
    weight = func.sum(
        case(
            (CatalogDemandSignal.recorded_at >= recent_cutoff, 2.0),
            else_=1.0,
        )
    ).label("weighted_count")

    stmt = (
        select(
            group_key,
            CatalogDemandSignal.signal_type,
            func.max(CatalogDemandSignal.normalized_isbn).label("normalized_isbn"),
            func.max(CatalogDemandSignal.normalized_title).label("normalized_title"),
            func.count().label("count"),
            weight,
            func.max(CatalogDemandSignal.recorded_at).label("most_recent"),
        )
        .where(CatalogDemandSignal.recorded_at >= cutoff)
        .where(group_key.isnot(None))
        .group_by(group_key, CatalogDemandSignal.signal_type)
        .order_by(weight.desc())
        .limit(limit)
    )
    if signal_type:
        stmt = stmt.where(CatalogDemandSignal.signal_type == signal_type)

    result = await db.execute(stmt)
    rows = result.all()
    return [
        {
            "key": r.group_key,
            "normalized_isbn": r.normalized_isbn,
            "normalized_title": r.normalized_title,
            "signal_type": r.signal_type,
            "count": int(r.count),
            "weighted_count": float(r.weighted_count),
            "most_recent": (
                r.most_recent.isoformat() if r.most_recent else None
            ),
        }
        for r in rows
    ]
