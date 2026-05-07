# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Public Catalog Recommendations Endpoint

Returns curated + algorithmic recommendations for a catalog item.
Pins appear first, suppressed items are filtered, then semantic similar items fill remaining slots.
"""
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.curated_recommendations import CuratedRecommendation

router = APIRouter(prefix="/catalog", tags=["catalog-recommendations"])


class RecommendationItem(BaseModel):
    id: int
    title: str
    author: Optional[str] = None
    is_pinned: bool = False
    cover_image: Optional[str] = None
    available: bool = False


class RecommendationsResponse(BaseModel):
    items: list[RecommendationItem]
    total_pinned: int
    algorithm_used: str


@router.get("/{item_id}/recommendations", response_model=RecommendationsResponse)
async def get_recommendations(
    item_id: int,
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    """Get curated and algorithmic recommendations for a catalog item."""

    # 1. Pinned recommendations (visible curated items ordered by display_order)
    pins_stmt = (
        select(CuratedRecommendation)
        .where(
            CuratedRecommendation.source_item_id == item_id,
            CuratedRecommendation.is_hidden == False,
        )
        .order_by(CuratedRecommendation.display_order)
    )
    pins_result = await db.execute(pins_stmt)
    pins = pins_result.scalars().all()

    # 2. Suppressed item IDs (to exclude from algorithmic results)
    hides_stmt = (
        select(CuratedRecommendation.target_item_id)
        .where(
            CuratedRecommendation.source_item_id == item_id,
            CuratedRecommendation.is_hidden == True,
        )
    )
    hides_result = await db.execute(hides_stmt)
    suppressed_ids = set(hides_result.scalars().all())

    # Enrich pinned items with catalog data
    pinned_items: list[RecommendationItem] = []
    pinned_ids: set[int] = set()
    for pin in pins:
        item_stmt = select(CatalogItem).where(CatalogItem.id == pin.target_item_id)
        item_result = await db.execute(item_stmt)
        catalog_item = item_result.scalar_one_or_none()
        if catalog_item:
            pinned_items.append(RecommendationItem(
                id=catalog_item.id,
                title=catalog_item.title,
                author=catalog_item.author,
                is_pinned=True,
                cover_image=catalog_item.cover_url,
                available=str(catalog_item.status) == "available" if catalog_item.status else False,
            ))
            pinned_ids.add(catalog_item.id)

    # 3. Fill remaining slots with semantic similar items
    skip_ids = suppressed_ids | pinned_ids | {item_id}
    remaining_slots = limit - len(pinned_items)
    algorithm_used = "fallback"
    algorithmic_items: list[RecommendationItem] = []

    if remaining_slots > 0:
        try:
            from ...services.semantic_search_service import SemanticSearchService
            svc = SemanticSearchService(db)
            result = await svc.find_similar_items(item_id, limit=remaining_slots + len(skip_ids))
            algorithm_used = "semantic"

            for sim in result.get("similar_items", []):
                if len(algorithmic_items) >= remaining_slots:
                    break
                sim_id = int(sim.get("source_id", 0)) if sim.get("source") == "local" else 0
                if sim_id and sim_id not in skip_ids:
                    algorithmic_items.append(RecommendationItem(
                        id=sim_id,
                        title=sim.get("title", ""),
                        author=sim.get("author"),
                        is_pinned=False,
                        cover_image=sim.get("cover_url"),
                        available=sim.get("is_available", False),
                    ))
        except Exception:
            algorithm_used = "fallback"

    # 4. Merge: pins first, then algorithmic
    all_items = pinned_items + algorithmic_items
    return RecommendationsResponse(
        items=all_items[:limit],
        total_pinned=len(pinned_items),
        algorithm_used=algorithm_used,
    )
