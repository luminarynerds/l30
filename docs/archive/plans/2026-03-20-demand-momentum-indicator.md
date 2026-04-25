# Demand Momentum Indicator — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Show patrons when an indie ebook is building demand toward unlocking the digital access card purchase option, with staff-editable thresholds.

**Architecture:** Backend computes `demand_level` and `demand_progress` from hold:copy ratio against configurable thresholds stored in `organization_features.configuration["buy_now_trigger"]`. These fields are added to `IndieEbookPublicResponse` so catalog cards and detail pages render tiered badges and a progress bar. Staff edit thresholds via the existing `StaffIndiePlatformSettingsPage`.

**Tech Stack:** Python/FastAPI, Pydantic, SQLAlchemy, React/TypeScript, Tailwind CSS

---

## Task 1: Update BuyNowConfig and demand level computation

**Files:**
- Modify: `/opt/l30/backend/app/services/buy_now_service.py`

**Step 1: Update BuyNowConfig defaults and add tier thresholds**

Replace the entire `buy_now_service.py` with:

```python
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
    """Count active holds for an indie ebook."""
    from ..models.circulation import Hold
    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == ebook_id,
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
```

**Step 2: Verify the file is valid Python**

Run: `cd /opt/l30 && docker-compose exec -T backend python -c "from app.services.buy_now_service import compute_demand_level, DemandLevel, BuyNowConfig; print('OK')"`
Expected: `OK`

**Step 3: Commit**

```bash
cd /opt/l30
git add backend/app/services/buy_now_service.py
git commit -m "feat: add demand level computation with configurable tier thresholds"
```

---

## Task 2: Add demand fields to response schema

**Files:**
- Modify: `/opt/l30/backend/app/schemas/indie_author.py:665-699` (IndieEbookPublicResponse)

**Step 1: Add demand_level and demand_progress fields**

After the `hold_count` field (line 692), add:

```python
    # Demand momentum
    demand_level: str = "none"  # none | growing | high | card_available
    demand_progress: float = 0.0  # 0.0 to 1.0
```

**Step 2: Verify schema loads**

Run: `cd /opt/l30 && docker-compose exec -T backend python -c "from app.schemas.indie_author import IndieEbookPublicResponse; print('OK')"`
Expected: `OK`

**Step 3: Commit**

```bash
cd /opt/l30
git add backend/app/schemas/indie_author.py
git commit -m "feat: add demand_level and demand_progress to IndieEbookPublicResponse"
```

---

## Task 3: Populate demand fields in catalog endpoints

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie/catalog.py:108-138` (browse_indie_catalog response builder)
- Modify: `/opt/l30/backend/app/api/v1/indie/catalog.py:160-179` (get_catalog_ebook response builder)
- Modify: `/opt/l30/backend/app/api/v1/indie/catalog.py:338-362` (get_buy_now_status endpoint)

**Step 1: Add imports at top of catalog.py**

After the existing imports (around line 29), add:

```python
from ....services.buy_now_service import get_buy_now_config, get_active_holds_count, compute_demand_level
```

**Step 2: Update browse_indie_catalog to compute demand for each ebook**

Replace the items list comprehension (lines 108-130) with code that:
1. Loads `BuyNowConfig` once before the loop
2. For each ebook, gets the active holds count and computes demand level
3. Includes `demand_level` and `demand_progress` in the response

```python
    config = await get_buy_now_config(db)

    items = []
    for e in ebooks:
        holds = await get_active_holds_count(db, e.id)
        level, progress = compute_demand_level(
            holds, e.total_copies, config, e.buy_now_override
        )
        items.append(IndieEbookPublicResponse(
            id=e.id,
            title=e.title,
            description=e.description,
            cover_url=e.cover_url,
            genre=e.genre,
            subjects=e.subjects or [],
            language=e.language,
            word_count=e.word_count,
            content_rating=e.content_rating,
            content_warnings=e.content_warnings or [],
            author_id=e.author_id,
            author_pen_name=e.author.pen_name,
            available_copies=e.available_copies,
            total_copies=e.total_copies,
            borrow_duration_days=e.borrow_duration_days,
            average_rating=e.average_rating,
            rating_count=e.rating_count,
            total_borrows=e.total_borrows,
            demand_level=level.value,
            demand_progress=round(progress, 3),
        ))
```

**Step 3: Update get_catalog_ebook similarly**

Replace the return statement (lines 160-179) with:

```python
    config = await get_buy_now_config(db)
    holds = await get_active_holds_count(db, ebook.id)
    level, progress = compute_demand_level(
        holds, ebook.total_copies, config, ebook.buy_now_override
    )

    return IndieEbookPublicResponse(
        id=ebook.id,
        title=ebook.title,
        description=ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        subjects=ebook.subjects or [],
        language=ebook.language,
        word_count=ebook.word_count,
        content_rating=ebook.content_rating,
        content_warnings=ebook.content_warnings or [],
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name,
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows,
        demand_level=level.value,
        demand_progress=round(progress, 3),
    )
```

**Step 4: Update buy-now-status endpoint to use real logic**

Replace the `get_buy_now_status` endpoint body (lines 338-362) with:

```python
@router.get("/ebook/{ebook_id}/buy-now-status")
async def get_buy_now_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Return buy-now eligibility and demand level for a specific ebook."""
    result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()

    if not ebook:
        return {
            "show_buy_now": False, "price": 0,
            "active_holds": 0, "total_copies": 0,
            "demand_level": "none", "demand_progress": 0.0,
        }

    config = await get_buy_now_config(db)
    holds = await get_active_holds_count(db, ebook.id)
    level, progress = compute_demand_level(
        holds, ebook.total_copies, config, ebook.buy_now_override
    )

    return {
        "show_buy_now": level.value == "card_available",
        "price": config.price,
        "active_holds": holds,
        "total_copies": ebook.total_copies,
        "demand_level": level.value,
        "demand_progress": round(progress, 3),
    }
```

**Step 5: Verify endpoint works**

Run: `cd /opt/l30 && curl -s http://localhost:8081/api/v1/indie/catalog?per_page=1 | python3 -m json.tool | head -30`
Expected: Response includes `demand_level` and `demand_progress` fields

**Step 6: Commit**

```bash
cd /opt/l30
git add backend/app/api/v1/indie/catalog.py
git commit -m "feat: populate demand_level and demand_progress in catalog endpoints"
```

---

## Task 4: Add demand fields to frontend TypeScript types

**Files:**
- Modify: `/opt/l30/frontend/src/api/domains/content/indie-api.ts:88-110` (IndieEbookPublic interface)

**Step 1: Add demand fields to IndieEbookPublic**

After `hold_count` (line 109), add:

```typescript
  demand_level?: 'none' | 'growing' | 'high' | 'card_available'
  demand_progress?: number
```

**Step 2: Update BuyNowStatus type**

Find the `BuyNowStatus` interface and add:

```typescript
  demand_level: string
  demand_progress: number
```

**Step 3: Commit**

```bash
cd /opt/l30
git add frontend/src/api/domains/content/indie-api.ts
git commit -m "feat: add demand_level and demand_progress to frontend types"
```

---

## Task 5: Add demand badge to catalog card

**Files:**
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx:7-26` (imports)
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx:124-160` (badges section)

**Step 1: Add TrendingUp to imports**

Add `TrendingUp` to the lucide-react import list.

**Step 2: Replace the "X interested" badge with demand badge**

Replace lines 154-159 (the hold_count badge) with:

```tsx
            {ebook.demand_level && ebook.demand_level !== 'none' && (
              <span className={clsx(
                'text-xs px-2 py-1 rounded flex items-center gap-1',
                ebook.demand_level === 'card_available'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                  : ebook.demand_level === 'high'
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              )}>
                {ebook.demand_level === 'card_available' ? (
                  <ShoppingCart className="w-3 h-3" />
                ) : (
                  <TrendingUp className="w-3 h-3" />
                )}
                {ebook.demand_level === 'card_available'
                  ? 'Card available'
                  : ebook.demand_level === 'high'
                    ? 'High demand'
                    : 'Growing interest'}
              </span>
            )}
```

**Step 3: Verify the page builds**

Run: `cd /opt/l30 && docker-compose exec -T frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds

**Step 4: Commit**

```bash
cd /opt/l30
git add frontend/src/pages/IndieCatalogPage.tsx
git commit -m "feat: add demand momentum badge to indie catalog cards"
```

---

## Task 6: Add progress bar to EbookActionPanel

**Files:**
- Modify: `/opt/l30/frontend/src/components/indie/EbookActionPanel.tsx`

**Step 1: Add TrendingUp to imports**

Add `TrendingUp` to the lucide-react import list.

**Step 2: Extract demand data from buyNowQuery**

After the existing `const price = ...` line (line 77), add:

```typescript
  const demandLevel = buyNowQuery.data?.demand_level ?? 'none'
  const demandProgress = buyNowQuery.data?.demand_progress ?? 0
```

**Step 3: Add progress bar section**

After the availability status `</div>` (line 105) and before the CTA buttons comment (line 107), add:

```tsx
      {/* Demand momentum indicator */}
      {demandLevel !== 'none' && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className={clsx(
              'text-xs font-medium flex items-center gap-1',
              demandLevel === 'card_available'
                ? 'text-green-600 dark:text-green-400'
                : demandLevel === 'high'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
            )}>
              <TrendingUp className="w-3 h-3" />
              {demandLevel === 'card_available'
                ? 'Card available'
                : demandLevel === 'high'
                  ? 'High demand'
                  : 'Growing interest'}
            </span>
          </div>
          <div className="w-full h-1.5 bg-lsc-dark/10 dark:bg-lsc-cream/10 rounded-full overflow-hidden">
            <div
              className={clsx(
                'h-full rounded-full transition-all duration-500',
                demandLevel === 'card_available'
                  ? 'bg-green-500'
                  : demandLevel === 'high'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
              )}
              style={{ width: `${Math.round(demandProgress * 100)}%` }}
              role="progressbar"
              aria-valuenow={Math.round(demandProgress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Demand progress: ${Math.round(demandProgress * 100)}%`}
            />
          </div>
        </div>
      )}
```

**Step 4: Verify the component builds**

Run: `cd /opt/l30 && docker-compose exec -T frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds

**Step 5: Commit**

```bash
cd /opt/l30
git add frontend/src/components/indie/EbookActionPanel.tsx
git commit -m "feat: add demand progress bar to ebook detail action panel"
```

---

## Task 7: Add staff threshold controls to settings page

**Files:**
- Modify: `/opt/l30/frontend/src/pages/StaffIndiePlatformSettingsPage.tsx`

**Step 1: Add a "Demand & Card Thresholds" section**

After the existing settings sections in the page, add a new section with number inputs for:
- `buy_now_trigger.enabled` — toggle
- `buy_now_trigger.growing_threshold` — number input (default 5)
- `buy_now_trigger.high_threshold` — number input (default 10)
- `buy_now_trigger.min_holds_ratio` — number input (default 15)
- `buy_now_trigger.min_absolute_holds` — number input (default 3)

The section should use the existing `setSetting` pattern from the page to update `localSettings["buy_now_trigger"]` as a nested object.

```tsx
      {/* Demand & Card Thresholds */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6">
        <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lsc-orange" />
          Demand & Card Thresholds
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Configure when demand badges appear and when the digital access card purchase unlocks.
          Thresholds are holds-to-copies ratios (e.g., 5 means 5 holds per copy).
        </p>

        <div className="space-y-4">
          {/* Enable toggle */}
          <label className="flex items-center justify-between">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Enable demand indicators</span>
            <button
              type="button"
              role="switch"
              aria-checked={localSettings.buy_now_trigger?.enabled ?? true}
              onClick={() => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                enabled: !(localSettings.buy_now_trigger?.enabled ?? true),
              })}
              className={clsx(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                (localSettings.buy_now_trigger?.enabled ?? true)
                  ? 'bg-lsc-orange'
                  : 'bg-lsc-dark/20 dark:bg-lsc-cream/20'
              )}
            >
              <span className={clsx(
                'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                (localSettings.buy_now_trigger?.enabled ?? true) ? 'translate-x-6' : 'translate-x-1'
              )} />
            </button>
          </label>

          {/* Growing interest threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              &ldquo;Growing interest&rdquo; threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.growing_threshold ?? 5}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                growing_threshold: parseInt(e.target.value) || 5,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* High demand threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              &ldquo;High demand&rdquo; threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.high_threshold ?? 10}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                high_threshold: parseInt(e.target.value) || 10,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Card unlock threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Card unlock threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.min_holds_ratio ?? 15}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                min_holds_ratio: parseInt(e.target.value) || 15,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Min absolute holds */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Minimum absolute holds (regardless of ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.min_absolute_holds ?? 3}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                min_absolute_holds: parseInt(e.target.value) || 3,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
        </div>
      </section>
```

Add `TrendingUp` to the lucide-react imports at the top of the file.

**Step 2: Verify the page builds**

Run: `cd /opt/l30 && docker-compose exec -T frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds

**Step 3: Commit**

```bash
cd /opt/l30
git add frontend/src/pages/StaffIndiePlatformSettingsPage.tsx
git commit -m "feat: add demand threshold controls to indie platform settings"
```

---

## Task 8: Verify end-to-end

**Step 1: Rebuild and verify**

Run: `cd /opt/l30 && docker-compose up -d --build backend frontend`

**Step 2: Test catalog endpoint returns demand fields**

Run: `curl -s http://localhost:8081/api/v1/indie/catalog?per_page=2 | python3 -m json.tool | grep -E "demand_level|demand_progress"`

**Step 3: Test buy-now-status endpoint returns demand fields**

Run: `curl -s http://localhost:8081/api/v1/indie/ebook/1/buy-now-status | python3 -m json.tool`

**Step 4: Visually verify catalog page**

Open browser to `https://littleschitt.com/indie` and verify:
- Cards show demand badges when applicable
- Detail page shows progress bar

**Step 5: Verify staff settings page**

Open browser to `https://littleschitt.com/staff/indie-platform-settings` and verify:
- "Demand & Card Thresholds" section appears
- Threshold inputs are editable and save correctly
