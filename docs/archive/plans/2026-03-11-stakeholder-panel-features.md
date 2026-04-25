# Stakeholder Panel Features — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement five features from stakeholder panel Round 5 feedback — Buy It Now trigger, user-type-aware CTAs, author analytics population, collectible cards, and residency auto-detection.

**Architecture:** These features layer onto existing models (Hold, DigitalAccessOrder, IndieEbook, AuthorMetrics, User). No new tables except CollectibleCard. Most logic lives in a new `buy_now_service.py` and a `patron_type_service.py`. The frontend ebook detail page gets a smart CTA component that switches behavior by user type. Analytics population is a background service that aggregates existing borrow/transaction data into the already-built analytics models.

**Tech Stack:** FastAPI, SQLAlchemy (async), React, TypeScript, TanStack Query, Jinja2 (card templates)

---

## Feature 1: Residency Auto-Detection

*This goes first because Feature 2 depends on it.*

---

### Task 1: Add `is_resident` field to User model

**Files:**
- Modify: `/opt/l30/backend/app/models/user.py:232-235`

**Step 1: Add the field**

After `household_id` (line 232), add:

```python
    # Residency
    is_resident = Column(Boolean, nullable=True, default=None, doc="Auto-detected from zip code. null=unknown, True=in-service-area, False=out-of-area")
    residency_override = Column(Boolean, nullable=True, default=None, doc="Admin manual override. When set, takes precedence over auto-detection")
    residency_verified_at = Column(DateTime(timezone=True), nullable=True)
```

**Step 2: Add service area config to organization_features**

This goes in `organization_features.configuration` JSONB. No model change needed — just document the expected shape:

```json
{
  "service_area": {
    "zip_codes": ["90210", "90211", "90212"],
    "states": ["CA"]
  }
}
```

**Step 3: Commit**

```bash
git add backend/app/models/user.py
git commit -m "feat: add is_resident and residency_override fields to User model"
```

---

### Task 2: Residency detection service

**Files:**
- Create: `/opt/l30/backend/app/services/patron_type_service.py`
- Create: `/opt/l30/backend/tests/services/test_patron_type_service.py`

**Step 1: Write the failing test**

```python
# /opt/l30/backend/tests/services/test_patron_type_service.py
"""Tests for patron type detection service."""
import pytest
from unittest.mock import AsyncMock, MagicMock

from app.services.patron_type_service import (
    detect_residency,
    get_patron_type,
    PatronType,
)


@pytest.mark.asyncio
async def test_detect_residency_matching_zip():
    """User with zip in service area is resident."""
    db = AsyncMock()
    # Mock org features with service area config
    features = MagicMock()
    features.configuration = {
        "service_area": {"zip_codes": ["90210", "90211"], "states": ["CA"]}
    }
    from unittest.mock import patch
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="90210", state="CA")
    assert result is True


@pytest.mark.asyncio
async def test_detect_residency_non_matching_zip():
    """User with zip outside service area is not resident."""
    db = AsyncMock()
    features = MagicMock()
    features.configuration = {
        "service_area": {"zip_codes": ["90210"], "states": ["CA"]}
    }
    from unittest.mock import patch
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="10001", state="NY")
    assert result is False


@pytest.mark.asyncio
async def test_detect_residency_no_config():
    """Without service area config, returns None (unknown)."""
    db = AsyncMock()
    features = MagicMock()
    features.configuration = {}
    from unittest.mock import patch
    with patch("app.services.patron_type_service._get_org_features", return_value=features):
        result = await detect_residency(db, zip_code="90210", state="CA")
    assert result is None


@pytest.mark.asyncio
async def test_get_patron_type_anonymous():
    """No user = anonymous."""
    result = await get_patron_type(db=AsyncMock(), user=None)
    assert result == PatronType.ANONYMOUS


@pytest.mark.asyncio
async def test_get_patron_type_resident():
    """User with is_resident=True and active card = resident cardholder."""
    user = MagicMock()
    user.is_resident = True
    user.residency_override = None
    user.patron_status.value = "ACTIVE"
    user.library_card = "12345"
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=False)
    assert result == PatronType.RESIDENT_CARDHOLDER


@pytest.mark.asyncio
async def test_get_patron_type_subscriber():
    """User with active ebook access card = out-of-county subscriber."""
    user = MagicMock()
    user.is_resident = False
    user.residency_override = None
    user.patron_status.value = "ACTIVE"
    user.library_card = None
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=True)
    assert result == PatronType.OUT_OF_COUNTY_SUBSCRIBER


@pytest.mark.asyncio
async def test_get_patron_type_override():
    """Admin override takes precedence."""
    user = MagicMock()
    user.is_resident = False
    user.residency_override = True
    user.patron_status.value = "ACTIVE"
    user.library_card = "12345"
    result = await get_patron_type(db=AsyncMock(), user=user, has_ebook_access_card=False)
    assert result == PatronType.RESIDENT_CARDHOLDER
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_patron_type_service.py -v`
Expected: FAIL with `ModuleNotFoundError`

**Step 3: Write minimal implementation**

```python
# /opt/l30/backend/app/services/patron_type_service.py
"""
Patron Type Detection Service
Determines user type for CTA logic: resident, subscriber, or anonymous.
"""
from enum import Enum
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class PatronType(str, Enum):
    RESIDENT_CARDHOLDER = "resident_cardholder"
    OUT_OF_COUNTY_SUBSCRIBER = "out_of_county_subscriber"
    AUTHENTICATED_VISITOR = "authenticated_visitor"
    ANONYMOUS = "anonymous"


async def _get_org_features(db: AsyncSession):
    """Fetch the singleton OrganizationFeatures row."""
    from ..models.organization_features import OrganizationFeatures
    result = await db.execute(select(OrganizationFeatures).limit(1))
    return result.scalar_one_or_none()


async def detect_residency(
    db: AsyncSession,
    zip_code: Optional[str] = None,
    state: Optional[str] = None,
) -> Optional[bool]:
    """
    Check if a zip code + state falls within the library's service area.
    Returns True (resident), False (non-resident), or None (can't determine).
    """
    features = await _get_org_features(db)
    if not features or not features.configuration:
        return None

    service_area = features.configuration.get("service_area")
    if not service_area:
        return None

    area_zips = set(service_area.get("zip_codes", []))
    area_states = set(service_area.get("states", []))

    if not area_zips and not area_states:
        return None

    # Zip code match is most specific
    if zip_code and area_zips:
        return zip_code in area_zips

    # Fall back to state match
    if state and area_states:
        return state in area_states

    return None


async def get_patron_type(
    db: AsyncSession,
    user=None,
    has_ebook_access_card: bool = False,
) -> PatronType:
    """
    Determine the patron type for CTA rendering logic.

    Priority:
    1. No user → ANONYMOUS
    2. residency_override if set, else is_resident
    3. Active library card + resident → RESIDENT_CARDHOLDER
    4. Active ebook access card → OUT_OF_COUNTY_SUBSCRIBER
    5. Authenticated but neither → AUTHENTICATED_VISITOR
    """
    if user is None:
        return PatronType.ANONYMOUS

    # Determine residency (override takes precedence)
    is_resident = user.residency_override if user.residency_override is not None else user.is_resident

    if is_resident and user.library_card:
        return PatronType.RESIDENT_CARDHOLDER

    if has_ebook_access_card:
        return PatronType.OUT_OF_COUNTY_SUBSCRIBER

    return PatronType.AUTHENTICATED_VISITOR
```

**Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_patron_type_service.py -v`
Expected: 7 PASSED

**Step 5: Commit**

```bash
git add backend/app/services/patron_type_service.py backend/tests/services/test_patron_type_service.py
git commit -m "feat: add patron type detection service with residency logic"
```

---

### Task 3: API endpoint — get patron type for current user

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie_stripe_connect.py`

**Step 1: Add endpoint**

```python
from ...services.patron_type_service import get_patron_type, PatronType

@router.get("/patron-type", response_model=dict)
async def get_current_patron_type(
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns the current user's patron type for CTA rendering.
    Works for both authenticated and anonymous users.
    """
    has_card = False
    if current_user:
        from ...models.ebook_access_card import EbookAccessCard, EbookCardStatus
        result = await db.execute(
            select(EbookAccessCard).where(
                EbookAccessCard.user_id == current_user.id,
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
            ).limit(1)
        )
        has_card = result.scalar_one_or_none() is not None

    patron_type = await get_patron_type(db, user=current_user, has_ebook_access_card=has_card)
    return {
        "patron_type": patron_type.value,
        "is_resident": getattr(current_user, "is_resident", None),
    }
```

Note: You'll need a `get_optional_current_user` dependency that returns `None` for unauthenticated requests instead of raising 401. Check if this already exists. If not, create a simple wrapper:

```python
async def get_optional_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Like get_current_user but returns None for unauthenticated requests."""
    try:
        return await get_current_user(request, db)
    except HTTPException:
        return None
```

**Step 2: Commit**

```bash
git add backend/app/api/v1/indie_stripe_connect.py
git commit -m "feat: add patron type endpoint for CTA rendering"
```

---

### Task 4: Auto-detect residency on signup/profile update

**Files:**
- Modify: The user registration endpoint (find it via `grep -r "def register" backend/app/api/`)

**Step 1: Wire residency detection**

In the user registration handler, after the user is created and their zip_code is set:

```python
from ...services.patron_type_service import detect_residency

# After user creation, if they provided address info:
if new_user.zip_code:
    is_resident = await detect_residency(db, zip_code=new_user.zip_code, state=new_user.state)
    if is_resident is not None:
        new_user.is_resident = is_resident
        await db.commit()
```

**Step 2: Commit**

```bash
git commit -m "feat: auto-detect residency on user signup"
```

---

## Feature 2: Buy It Now Trigger

---

### Task 5: Add buy_now config to organization_features

**Files:**
- No model changes needed — uses existing `configuration` JSONB
- Create: `/opt/l30/backend/app/services/buy_now_service.py`
- Create: `/opt/l30/backend/tests/services/test_buy_now_service.py`

**Step 1: Write the failing test**

```python
# /opt/l30/backend/tests/services/test_buy_now_service.py
"""Tests for Buy It Now trigger logic."""
import pytest
from unittest.mock import AsyncMock, MagicMock

from app.services.buy_now_service import (
    should_show_buy_now,
    get_buy_now_config,
    BuyNowConfig,
)


@pytest.mark.asyncio
async def test_buy_now_below_threshold():
    """Buy Now hidden when holds ratio below threshold."""
    db = AsyncMock()
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(
        db=db,
        ebook_id=1,
        active_holds=2,
        total_copies=1,
        config=config,
        force_override=None,
    )
    assert result is False


@pytest.mark.asyncio
async def test_buy_now_above_threshold():
    """Buy Now shown when both ratio AND absolute threshold met."""
    db = AsyncMock()
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(
        db=db,
        ebook_id=1,
        active_holds=4,
        total_copies=1,
        config=config,
        force_override=None,
    )
    assert result is True


@pytest.mark.asyncio
async def test_buy_now_ratio_met_but_absolute_not():
    """Buy Now hidden when ratio met but absolute holds below minimum."""
    db = AsyncMock()
    config = BuyNowConfig(min_holds_ratio=2, min_absolute_holds=5)
    result = await should_show_buy_now(
        db=db,
        ebook_id=1,
        active_holds=3,
        total_copies=1,
        config=config,
        force_override=None,
    )
    assert result is False


@pytest.mark.asyncio
async def test_buy_now_force_on():
    """Manual override forces Buy Now on regardless of holds."""
    db = AsyncMock()
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(
        db=db,
        ebook_id=1,
        active_holds=0,
        total_copies=1,
        config=config,
        force_override=True,
    )
    assert result is True


@pytest.mark.asyncio
async def test_buy_now_force_off():
    """Manual override forces Buy Now off regardless of holds."""
    db = AsyncMock()
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(
        db=db,
        ebook_id=1,
        active_holds=100,
        total_copies=1,
        config=config,
        force_override=False,
    )
    assert result is False


@pytest.mark.asyncio
async def test_default_config():
    """Default config has sensible values."""
    config = BuyNowConfig()
    assert config.min_holds_ratio == 3
    assert config.min_absolute_holds == 3
    assert config.enabled is True
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_buy_now_service.py -v`
Expected: FAIL with `ModuleNotFoundError`

**Step 3: Write minimal implementation**

```python
# /opt/l30/backend/app/services/buy_now_service.py
"""
Buy It Now Trigger Service
Determines when the Buy It Now button should appear on an ebook detail page.
"""
from dataclasses import dataclass, field
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class BuyNowConfig:
    """Configuration for Buy It Now trigger thresholds."""
    enabled: bool = True
    min_holds_ratio: int = 3        # holds:copies ratio threshold
    min_absolute_holds: int = 3     # minimum absolute hold count
    price: float = 20.00            # price per card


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
    """Count active holds for an indie ebook's catalog item."""
    from ..models.circulation import Hold
    from ..models.indie_author import IndieEbook

    # Get the ebook to find its catalog item (if linked)
    ebook_result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = ebook_result.scalar_one_or_none()
    if not ebook:
        return 0

    # Count active holds (pending or ready) for this item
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

    Logic:
    1. If force_override is set (per-title), use it directly
    2. If config.enabled is False, never show
    3. Show when BOTH conditions met:
       - holds:copies ratio >= min_holds_ratio
       - absolute holds >= min_absolute_holds

    Not sticky — when holds drop below threshold, button disappears.
    """
    # Manual override takes precedence
    if force_override is not None:
        return force_override

    if config is None:
        config = BuyNowConfig()

    if not config.enabled:
        return False

    # Avoid division by zero
    if total_copies <= 0:
        total_copies = 1

    ratio = active_holds / total_copies

    return (
        ratio >= config.min_holds_ratio
        and active_holds >= config.min_absolute_holds
    )
```

**Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_buy_now_service.py -v`
Expected: 7 PASSED

**Step 5: Commit**

```bash
git add backend/app/services/buy_now_service.py backend/tests/services/test_buy_now_service.py
git commit -m "feat: add Buy It Now trigger service with holds-ratio logic"
```

---

### Task 6: Add `buy_now_override` field to IndieEbook model

**Files:**
- Modify: `/opt/l30/backend/app/models/indie_author.py`

**Step 1: Add field to IndieEbook**

After `purchase_url` (line 249), add:

```python
    # Buy It Now trigger override (null = use org config, True = always show, False = never show)
    buy_now_override = Column(Boolean, nullable=True, default=None, doc="Per-title Buy It Now override. null=auto, True=force on, False=force off")
```

**Step 2: Commit**

```bash
git add backend/app/models/indie_author.py
git commit -m "feat: add buy_now_override field to IndieEbook model"
```

---

### Task 7: API endpoint — check Buy It Now status for an ebook

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie_stripe_connect.py`

**Step 1: Add endpoint**

```python
from ...services.buy_now_service import should_show_buy_now, get_buy_now_config, get_active_holds_count

@router.get("/ebook/{ebook_id}/buy-now-status", response_model=dict)
async def check_buy_now_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Check if Buy It Now should be shown for an ebook.
    Public endpoint — no auth required.
    Returns show_buy_now boolean plus context.
    """
    from ...models.indie_author import IndieEbook

    ebook_result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = ebook_result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    config = await get_buy_now_config(db)
    active_holds = await get_active_holds_count(db, ebook_id)

    show = await should_show_buy_now(
        db=db,
        ebook_id=ebook_id,
        active_holds=active_holds,
        total_copies=ebook.total_copies or 1,
        config=config,
        force_override=ebook.buy_now_override,
    )

    return {
        "show_buy_now": show,
        "price": config.price,
        "active_holds": active_holds,
        "total_copies": ebook.total_copies or 1,
    }
```

**Step 2: Commit**

```bash
git add backend/app/api/v1/indie_stripe_connect.py
git commit -m "feat: add buy-now-status endpoint for conditional button rendering"
```

---

### Task 8: Digital Access Card purchase API endpoint

**Files:**
- Create: `/opt/l30/backend/app/api/v1/digital_access.py`

**What this does:** The `DigitalAccessService` exists but has NO API endpoint. Wire it up so the frontend can actually trigger purchases.

**Step 1: Create the endpoint file**

```python
# /opt/l30/backend/app/api/v1/digital_access.py
"""Digital Access Card (Indie Vault) purchase endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.auth import get_current_user
from ...models.user import User
from ...services.digital_access_service import DigitalAccessService

router = APIRouter(prefix="/indie/digital-access", tags=["digital-access"])
service = DigitalAccessService()


@router.post("/purchase", response_model=dict)
async def purchase_digital_access(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Purchase a digital access card for an ebook ($20)."""
    try:
        order = await service.create_order(db, user_id=current_user.id, ebook_id=ebook_id)
        # Auto-approve for now (Stripe integration comes later)
        order = await service.approve_order(db, order_id=order.id, approved_by_id=current_user.id)
        return {
            "order_number": order.order_number,
            "card_number": order.card.card_number if order.card else None,
            "amount": order.amount,
            "status": order.status.value,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/my-cards", response_model=dict)
async def get_my_digital_cards(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's digital access cards."""
    cards, total = await service.get_user_cards(db, user_id=current_user.id, page=page, page_size=page_size)
    return {
        "cards": [
            {
                "card_number": c.card_number,
                "ebook_id": c.ebook_id,
                "status": c.status.value,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
                "access_count": c.access_count,
            }
            for c in cards
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
```

**Step 2: Register the router**

Find the main router registration file (likely `/opt/l30/backend/app/api/v1/__init__.py` or wherever routers are included in the FastAPI app). Add:

```python
from .digital_access import router as digital_access_router
app.include_router(digital_access_router)
```

**Step 3: Commit**

```bash
git add backend/app/api/v1/digital_access.py
git commit -m "feat: add digital access card purchase and listing endpoints"
```

---

## Feature 3: User-Type-Aware CTAs

---

### Task 9: Frontend API client for patron type and buy-now status

**Files:**
- Modify: `/opt/l30/frontend/src/api/domains/content/indie-api.ts`

**Step 1: Add types and functions**

```typescript
// Patron type for CTA logic
export type PatronType = 'resident_cardholder' | 'out_of_county_subscriber' | 'authenticated_visitor' | 'anonymous'

export interface PatronTypeInfo {
  patron_type: PatronType
  is_resident: boolean | null
}

export interface BuyNowStatus {
  show_buy_now: boolean
  price: number
  active_holds: number
  total_copies: number
}

export async function getPatronType(): Promise<PatronTypeInfo> {
  return fetchApi<PatronTypeInfo>('/indie/patron-type')
}

export async function getBuyNowStatus(ebookId: number): Promise<BuyNowStatus> {
  return fetchApi<BuyNowStatus>(`/indie/ebook/${ebookId}/buy-now-status`)
}

export async function purchaseDigitalAccess(ebookId: number): Promise<{
  order_number: string
  card_number: string | null
  amount: number
  status: string
}> {
  return fetchApi(`/indie/digital-access/purchase?ebook_id=${ebookId}`, {
    method: 'POST',
  })
}
```

**Step 2: Commit**

```bash
git add frontend/src/api/domains/content/indie-api.ts
git commit -m "feat: add patron type and buy-now-status API client functions"
```

---

### Task 10: Smart CTA component for ebook detail page

**Files:**
- Create: `/opt/l30/frontend/src/components/indie/EbookActionPanel.tsx`

**Step 1: Create the component**

This replaces the current CTA section in `IndieBookDetailPage.tsx` (lines 279-341). It renders different buttons based on patron type and buy-now status.

```tsx
/**
 * Smart CTA panel for indie ebook detail page.
 * Renders different actions based on patron type and buy-now status.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookMarked,
  CheckCircle,
  Clock,
  Heart,
  Loader2,
  ShoppingCart,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useAuth } from '@/contexts/AuthContext'
import {
  borrowEbook,
  joinWaitlist,
  getPatronType,
  getBuyNowStatus,
  purchaseDigitalAccess,
  type IndieEbookPublic,
} from '@/api/domains/content/indie-api'
import { toast } from 'sonner'

interface EbookActionPanelProps {
  book: IndieEbookPublic
}

export default function EbookActionPanel({ book }: EbookActionPanelProps) {
  const { t } = useTranslation()
  const { user } = useAuth()

  const isAvailable = (book.available_copies ?? 0) > 0

  const patronQuery = useQuery({
    queryKey: ['indie', 'patron-type'],
    queryFn: getPatronType,
  })

  const buyNowQuery = useQuery({
    queryKey: ['indie', 'buy-now-status', book.id],
    queryFn: () => getBuyNowStatus(book.id),
  })

  const borrowMutation = useMutation({
    mutationFn: borrowEbook,
    onSuccess: (data) => toast.success(`Successfully borrowed "${data.ebook_title}"!`),
    onError: (error: Error) => toast.error(error.message || 'Failed to borrow ebook'),
  })

  const waitlistMutation = useMutation({
    mutationFn: joinWaitlist,
    onSuccess: (data) => toast.success(`Added to waitlist (position ${data.position})`),
    onError: (error: Error) => toast.error(error.message || 'Failed to join waitlist'),
  })

  const purchaseMutation = useMutation({
    mutationFn: () => purchaseDigitalAccess(book.id),
    onSuccess: (data) => toast.success(`Purchase complete! Card: ${data.card_number}`),
    onError: (error: Error) => toast.error(error.message || 'Purchase failed'),
  })

  const patronType = patronQuery.data?.patron_type ?? 'anonymous'
  const showBuyNow = buyNowQuery.data?.show_buy_now ?? false
  const price = buyNowQuery.data?.price ?? 20

  return (
    <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
      {/* Availability status */}
      <div className="flex items-center justify-between mb-3">
        {isAvailable ? (
          <span className="flex items-center gap-2 text-green-600 dark:text-green-400 font-medium">
            <CheckCircle className="w-5 h-5" />
            {t('indieBookDetail.availableNow')}
          </span>
        ) : (
          <span className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium">
            <Clock className="w-5 h-5" />
            {t('indieBookDetail.allCopiesOut')}
          </span>
        )}
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {book.available_copies}/{book.total_copies} {t('indieBookDetail.copies')}
        </span>
      </div>

      {/* CTA buttons — vary by patron type */}
      {patronType === 'resident_cardholder' && (
        <>
          {/* Primary: Borrow or Hold */}
          {isAvailable ? (
            <button
              onClick={() => borrowMutation.mutate(book.id)}
              disabled={borrowMutation.isPending}
              className="w-full py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {borrowMutation.isPending ? (
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              ) : (
                <BookMarked className="w-5 h-5" />
              )}
              {t('indieBookDetail.borrowFor', { days: String(book.borrow_duration_days) })}
            </button>
          ) : (
            <button
              onClick={() => waitlistMutation.mutate(book.id)}
              disabled={waitlistMutation.isPending}
              className="w-full py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10 disabled:opacity-50"
            >
              {t('indieBookDetail.placeHold')}
            </button>
          )}

          {/* Secondary: Support the Author (only when Buy Now triggered and not available) */}
          {showBuyNow && !isAvailable && (
            <button
              onClick={() => purchaseMutation.mutate()}
              disabled={purchaseMutation.isPending}
              className="w-full mt-3 py-2.5 text-sm border border-green-600/30 text-green-700 dark:text-green-400 rounded-xl hover:bg-green-50 dark:hover:bg-green-900/10 flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4" />
              {t('indieBookDetail.supportTheAuthor', { price: String(price) })}
            </button>
          )}
        </>
      )}

      {patronType === 'out_of_county_subscriber' && (
        <>
          {isAvailable ? (
            <button
              onClick={() => borrowMutation.mutate(book.id)}
              disabled={borrowMutation.isPending}
              className="w-full py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {borrowMutation.isPending ? (
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              ) : (
                <BookMarked className="w-5 h-5" />
              )}
              {t('indieBookDetail.borrowFor', { days: String(book.borrow_duration_days) })}
            </button>
          ) : (
            <>
              <button
                onClick={() => waitlistMutation.mutate(book.id)}
                disabled={waitlistMutation.isPending}
                className="w-full py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10 disabled:opacity-50"
              >
                {t('indieBookDetail.placeHold')}
              </button>
              {showBuyNow && (
                <button
                  onClick={() => purchaseMutation.mutate()}
                  disabled={purchaseMutation.isPending}
                  className="w-full mt-3 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {t('indieBookDetail.buyNow', { price: String(price) })}
                </button>
              )}
            </>
          )}
        </>
      )}

      {(patronType === 'anonymous' || patronType === 'authenticated_visitor') && (
        <>
          {showBuyNow ? (
            <>
              {/* Primary for anonymous: Buy Now */}
              <button
                onClick={() => {
                  if (!user) {
                    toast.error('Please sign in to purchase')
                    return
                  }
                  purchaseMutation.mutate()
                }}
                disabled={purchaseMutation.isPending}
                className="w-full py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {purchaseMutation.isPending ? (
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                ) : (
                  <ShoppingCart className="w-5 h-5" />
                )}
                {t('indieBookDetail.buyNow', { price: String(price) })}
              </button>
              {/* Secondary: Subscribe for ongoing access */}
              <Link
                to="/indie/vault/subscribe"
                className="w-full mt-3 py-2.5 text-sm border border-lsc-orange text-lsc-orange rounded-xl font-medium text-center hover:bg-lsc-orange/10 block"
              >
                {t('indieBookDetail.subscribeForAccess')}
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className="block w-full py-3 bg-lsc-orange text-white rounded-xl font-medium text-center hover:bg-lsc-orange/90"
            >
              {t('indieBookDetail.signInToBorrow')}
            </Link>
          )}
        </>
      )}
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/indie/EbookActionPanel.tsx
git commit -m "feat: add smart CTA component with patron-type-aware actions"
```

---

### Task 11: Replace CTA section in IndieBookDetailPage

**Files:**
- Modify: `/opt/l30/frontend/src/pages/IndieBookDetailPage.tsx`

**Step 1: Import and use the new component**

Add import at top:
```tsx
import EbookActionPanel from '@/components/indie/EbookActionPanel'
```

Replace lines 279-341 (the entire `{/* Availability */}` section including the `{book.purchase_url && ...}` block) with:

```tsx
            {/* Action Panel */}
            <EbookActionPanel book={book} />
```

Remove now-unused imports: `borrowEbook`, `joinWaitlist`, `ShoppingCart`, `ExternalLink` (if not used elsewhere in the file). Remove `borrowMutation` and `waitlistMutation` declarations and `isAvailable` variable (these are now inside `EbookActionPanel`).

**Step 2: Commit**

```bash
git add frontend/src/pages/IndieBookDetailPage.tsx
git commit -m "refactor: replace ebook detail CTA section with smart EbookActionPanel"
```

---

### Task 12: Add i18n keys for CTA component (en + es)

**Files:**
- Modify: `/opt/l30/frontend/src/i18n/translations/en.json`
- Modify: `/opt/l30/frontend/src/i18n/translations/es.json`

**Step 1: Add keys to en.json**

Find or create the `indieBookDetail` section and add:

```json
"indieBookDetail": {
  "availableNow": "Available Now",
  "allCopiesOut": "All copies out",
  "copies": "copies",
  "borrowFor": "Borrow for {days} days",
  "placeHold": "Place Hold",
  "supportTheAuthor": "Support the Author — ${price}",
  "buyNow": "Buy Now — ${price}",
  "subscribeForAccess": "Subscribe for ongoing access",
  "signInToBorrow": "Sign in to Borrow"
}
```

**Step 2: Add keys to es.json**

```json
"indieBookDetail": {
  "availableNow": "Disponible ahora",
  "allCopiesOut": "Todas las copias prestadas",
  "copies": "copias",
  "borrowFor": "Pedir prestado por {days} días",
  "placeHold": "Reservar",
  "supportTheAuthor": "Apoyar al autor — ${price}",
  "buyNow": "Comprar ahora — ${price}",
  "subscribeForAccess": "Suscribirse para acceso continuo",
  "signInToBorrow": "Inicia sesión para pedir prestado"
}
```

**Step 3: Commit**

```bash
git add frontend/src/i18n/translations/en.json frontend/src/i18n/translations/es.json
git commit -m "feat: add i18n keys for ebook action panel CTAs (en + es)"
```

---

## Feature 4: Author Analytics Population

---

### Task 13: Analytics aggregation service

**Files:**
- Create: `/opt/l30/backend/app/services/analytics_aggregation_service.py`
- Create: `/opt/l30/backend/tests/services/test_analytics_aggregation.py`

**Step 1: Write the failing test**

```python
# /opt/l30/backend/tests/services/test_analytics_aggregation.py
"""Tests for analytics aggregation service."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import date, datetime

from app.services.analytics_aggregation_service import (
    aggregate_author_metrics,
    aggregate_book_analytics,
)


@pytest.mark.asyncio
async def test_aggregate_author_metrics_creates_record():
    """Aggregation creates a metrics record for the period."""
    db = AsyncMock()
    # Mock queries to return borrow/transaction data
    db.execute = AsyncMock()

    # Mock scalar results for counts
    mock_result = MagicMock()
    mock_result.scalar.return_value = 5
    mock_result.scalar_one_or_none.return_value = None
    mock_result.all.return_value = []
    db.execute.return_value = mock_result

    result = await aggregate_author_metrics(
        db=db,
        author_id=1,
        start_date=date(2026, 3, 1),
        end_date=date(2026, 3, 31),
        period="monthly",
    )
    assert result is not None
    assert db.add.called


@pytest.mark.asyncio
async def test_aggregate_book_analytics_creates_record():
    """Aggregation creates a book analytics record."""
    db = AsyncMock()
    mock_result = MagicMock()
    mock_result.scalar.return_value = 10
    mock_result.scalar_one_or_none.return_value = None
    mock_result.all.return_value = []
    db.execute.return_value = mock_result

    result = await aggregate_book_analytics(
        db=db,
        ebook_id=1,
        author_id=1,
        start_date=date(2026, 3, 1),
        end_date=date(2026, 3, 31),
        period="monthly",
    )
    assert result is not None
    assert db.add.called
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_analytics_aggregation.py -v`
Expected: FAIL with `ModuleNotFoundError`

**Step 3: Write minimal implementation**

```python
# /opt/l30/backend/app/services/analytics_aggregation_service.py
"""
Analytics Aggregation Service
Populates AuthorMetrics and BookAnalytics from borrow/transaction data.
"""
from datetime import date
from typing import Optional

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_analytics import (
    AuthorMetrics,
    BookAnalytics,
    MetricPeriod,
    PerformanceTrend,
)
from ..models.indie_author import (
    IndieEbook,
    RoyaltyTransaction,
)


def _period_enum(period: str) -> MetricPeriod:
    return MetricPeriod(period.upper())


async def aggregate_author_metrics(
    db: AsyncSession,
    author_id: int,
    start_date: date,
    end_date: date,
    period: str = "monthly",
) -> AuthorMetrics:
    """
    Aggregate borrow and royalty data for an author in a date range.
    Creates or updates an AuthorMetrics record.
    """
    from ..models.indie_author import IndieEbook

    # Get author's ebook IDs
    ebook_result = await db.execute(
        select(IndieEbook.id).where(IndieEbook.author_id == author_id)
    )
    ebook_ids = [r[0] for r in ebook_result.all()]

    # Count borrows in period (using RoyaltyTransaction as proxy)
    total_borrows = 0
    total_royalties = 0.0
    if ebook_ids:
        borrow_result = await db.execute(
            select(func.count(RoyaltyTransaction.id)).where(
                RoyaltyTransaction.author_id == author_id,
                RoyaltyTransaction.transaction_date >= start_date,
                RoyaltyTransaction.transaction_date <= end_date,
            )
        )
        total_borrows = borrow_result.scalar() or 0

        royalty_result = await db.execute(
            select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0)).where(
                RoyaltyTransaction.author_id == author_id,
                RoyaltyTransaction.transaction_date >= start_date,
                RoyaltyTransaction.transaction_date <= end_date,
            )
        )
        total_royalties = float(royalty_result.scalar() or 0)

    # Check for existing record
    existing = await db.execute(
        select(AuthorMetrics).where(
            AuthorMetrics.author_id == author_id,
            AuthorMetrics.period == _period_enum(period),
            AuthorMetrics.start_date == start_date,
            AuthorMetrics.end_date == end_date,
        )
    )
    metrics = existing.scalar_one_or_none()

    if metrics:
        metrics.total_borrows = total_borrows
        metrics.total_royalties = total_royalties
    else:
        metrics = AuthorMetrics(
            author_id=author_id,
            period=_period_enum(period),
            start_date=start_date,
            end_date=end_date,
            total_borrows=total_borrows,
            total_royalties=total_royalties,
            unique_readers=total_borrows,  # Approximate for now
            avg_royalty_per_book=total_royalties / max(total_borrows, 1),
            trend=PerformanceTrend.STABLE,
        )
        db.add(metrics)

    await db.flush()
    return metrics


async def aggregate_book_analytics(
    db: AsyncSession,
    ebook_id: int,
    author_id: int,
    start_date: date,
    end_date: date,
    period: str = "monthly",
) -> BookAnalytics:
    """
    Aggregate analytics for a specific ebook in a date range.
    """
    # Count borrows
    borrow_result = await db.execute(
        select(func.count(RoyaltyTransaction.id)).where(
            RoyaltyTransaction.ebook_id == ebook_id,
            RoyaltyTransaction.transaction_date >= start_date,
            RoyaltyTransaction.transaction_date <= end_date,
        )
    )
    total_borrows = borrow_result.scalar() or 0

    # Check for existing
    existing = await db.execute(
        select(BookAnalytics).where(
            BookAnalytics.ebook_id == ebook_id,
            BookAnalytics.period == _period_enum(period),
            BookAnalytics.start_date == start_date,
            BookAnalytics.end_date == end_date,
        )
    )
    analytics = existing.scalar_one_or_none()

    if analytics:
        analytics.total_borrows = total_borrows
    else:
        analytics = BookAnalytics(
            ebook_id=ebook_id,
            author_id=author_id,
            period=_period_enum(period),
            start_date=start_date,
            end_date=end_date,
            total_borrows=total_borrows,
            unique_readers=total_borrows,
        )
        db.add(analytics)

    await db.flush()
    return analytics


async def aggregate_all_authors(db: AsyncSession, start_date: date, end_date: date, period: str = "monthly"):
    """Run aggregation for all authors with approved books."""
    from ..models.indie_author import IndieAuthor

    authors_result = await db.execute(
        select(IndieAuthor.id).where(IndieAuthor.approved_books > 0)
    )
    author_ids = [r[0] for r in authors_result.all()]

    for author_id in author_ids:
        await aggregate_author_metrics(db, author_id, start_date, end_date, period)

        # Also aggregate per-book
        ebook_result = await db.execute(
            select(IndieEbook.id).where(IndieEbook.author_id == author_id)
        )
        for (ebook_id,) in ebook_result.all():
            await aggregate_book_analytics(db, ebook_id, author_id, start_date, end_date, period)

    await db.commit()
    return len(author_ids)
```

**Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_analytics_aggregation.py -v`
Expected: 2 PASSED

**Step 5: Commit**

```bash
git add backend/app/services/analytics_aggregation_service.py backend/tests/services/test_analytics_aggregation.py
git commit -m "feat: add analytics aggregation service for author metrics"
```

---

### Task 14: Analytics API endpoints

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie_analytics.py`

**Step 1: Create endpoints**

```python
# /opt/l30/backend/app/api/v1/indie_analytics.py
"""Author analytics API endpoints."""
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.auth import get_current_user
from ...models.user import User
from ...models.indie_author import IndieAuthor
from ...models.indie_analytics import AuthorMetrics, BookAnalytics, MetricPeriod
from ...services.analytics_aggregation_service import (
    aggregate_author_metrics,
    aggregate_all_authors,
)

router = APIRouter(prefix="/indie/analytics", tags=["indie-analytics"])


@router.get("/my-metrics", response_model=dict)
async def get_my_metrics(
    period: str = Query("monthly", regex="^(daily|weekly|monthly|quarterly|yearly)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current author's aggregated metrics."""
    author_result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = author_result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author profile not found")

    # Get latest metrics for period
    metrics_result = await db.execute(
        select(AuthorMetrics)
        .where(
            AuthorMetrics.author_id == author.id,
            AuthorMetrics.period == MetricPeriod(period.upper()),
        )
        .order_by(AuthorMetrics.end_date.desc())
        .limit(6)  # Last 6 periods for trend
    )
    metrics = metrics_result.scalars().all()

    return {
        "metrics": [
            {
                "period": m.period.value,
                "start_date": m.start_date.isoformat(),
                "end_date": m.end_date.isoformat(),
                "total_borrows": m.total_borrows,
                "unique_readers": m.unique_readers,
                "total_royalties": float(m.total_royalties) if m.total_royalties else 0,
                "trend": m.trend.value if m.trend else "stable",
            }
            for m in metrics
        ],
    }


@router.get("/book/{ebook_id}/metrics", response_model=dict)
async def get_book_metrics(
    ebook_id: int,
    period: str = Query("monthly", regex="^(daily|weekly|monthly|quarterly|yearly)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get metrics for a specific ebook."""
    analytics_result = await db.execute(
        select(BookAnalytics)
        .where(
            BookAnalytics.ebook_id == ebook_id,
            BookAnalytics.period == MetricPeriod(period.upper()),
        )
        .order_by(BookAnalytics.end_date.desc())
        .limit(6)
    )
    analytics = analytics_result.scalars().all()

    return {
        "metrics": [
            {
                "period": a.period.value,
                "start_date": a.start_date.isoformat(),
                "end_date": a.end_date.isoformat(),
                "total_borrows": a.total_borrows,
                "unique_readers": a.unique_readers,
            }
            for a in analytics
        ],
    }


@router.post("/admin/aggregate", response_model=dict)
async def trigger_aggregation(
    start_date: date = Query(default=None),
    end_date: date = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Admin: manually trigger analytics aggregation."""
    from ...models.user import UserRole
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")

    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date.replace(day=1)

    count = await aggregate_all_authors(db, start_date, end_date)
    return {"authors_processed": count, "start_date": start_date.isoformat(), "end_date": end_date.isoformat()}
```

**Step 2: Register the router (same location as Task 8)**

**Step 3: Commit**

```bash
git add backend/app/api/v1/indie_analytics.py
git commit -m "feat: add author analytics API endpoints with aggregation trigger"
```

---

### Task 15: UTM tracking for Buy It Now URLs

**Files:**
- Modify: `/opt/l30/frontend/src/components/indie/EbookActionPanel.tsx`

**Step 1: Add UTM parameters to purchase tracking**

When a Buy It Now purchase is made, track the referrer source. Add to the component:

```typescript
// Get UTM params from URL
const searchParams = new URLSearchParams(window.location.search)
const utmSource = searchParams.get('utm_source') || 'direct'
const utmMedium = searchParams.get('utm_medium') || 'web'
const utmCampaign = searchParams.get('utm_campaign') || ''
```

Update `purchaseDigitalAccess` to include UTM params (add as query params or body):

```typescript
export async function purchaseDigitalAccess(
  ebookId: number,
  utmSource?: string,
  utmMedium?: string,
  utmCampaign?: string,
): Promise<...> {
  const params = new URLSearchParams({ ebook_id: String(ebookId) })
  if (utmSource) params.set('utm_source', utmSource)
  if (utmMedium) params.set('utm_medium', utmMedium)
  if (utmCampaign) params.set('utm_campaign', utmCampaign)
  return fetchApi(`/indie/digital-access/purchase?${params}`, { method: 'POST' })
}
```

**Step 2: Commit**

```bash
git commit -m "feat: add UTM tracking to Buy It Now purchases"
```

---

## Feature 5: Collectible Cards

---

### Task 16: CollectibleCard model

**Files:**
- Create: `/opt/l30/backend/app/models/collectible_card.py`

**Step 1: Create the model**

```python
# /opt/l30/backend/app/models/collectible_card.py
"""Collectible card model — physical keepsake cards for digital purchases."""
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, ForeignKey,
    Text, Enum as SQLEnum,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum

from ..core.database import Base


class CardEdition(str, Enum):
    STANDARD = "standard"
    LIMITED = "limited"
    SIGNED = "signed"


class CollectibleCard(Base):
    __tablename__ = "collectible_cards"

    id = Column(Integer, primary_key=True, index=True)

    # Links
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    order_id = Column(Integer, ForeignKey("digital_access_orders.id", ondelete="SET NULL"), nullable=True)

    # Card identity
    serial_number = Column(String(50), unique=True, nullable=False, index=True)
    edition = Column(SQLEnum(CardEdition, name="card_edition"), default=CardEdition.STANDARD, nullable=False)

    # Metadata
    is_signed = Column(Boolean, default=False, nullable=False)
    signed_at = Column(DateTime(timezone=True), nullable=True)
    print_count = Column(Integer, default=0, nullable=False, doc="How many times this card has been printed")

    # Card content (cached from ebook at time of issue)
    cached_title = Column(String(500), nullable=False)
    cached_author_name = Column(String(255), nullable=False)
    cached_cover_url = Column(String(500), nullable=True)

    # QR code target
    qr_url = Column(String(500), nullable=True, doc="URL the QR code points to (author page or ebook detail)")

    # Timestamps
    issued_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    ebook = relationship("IndieEbook", backref="collectible_cards")
    owner = relationship("User", backref="collectible_cards")
```

**Step 2: Register model**

Add to `/opt/l30/backend/app/models/__init__.py`:
```python
from .collectible_card import CollectibleCard
```

**Step 3: Commit**

```bash
git add backend/app/models/collectible_card.py backend/app/models/__init__.py
git commit -m "feat: add CollectibleCard model for physical keepsake cards"
```

---

### Task 17: Collectible card service

**Files:**
- Create: `/opt/l30/backend/app/services/collectible_card_service.py`
- Create: `/opt/l30/backend/tests/services/test_collectible_card_service.py`

**Step 1: Write the failing test**

```python
# /opt/l30/backend/tests/services/test_collectible_card_service.py
"""Tests for collectible card service."""
import pytest
from unittest.mock import AsyncMock, MagicMock

from app.services.collectible_card_service import (
    issue_card,
    generate_serial_number,
)


def test_serial_number_format():
    """Serial numbers follow CC-YYYYMMDD-XXXX format."""
    serial = generate_serial_number()
    assert serial.startswith("CC-")
    assert len(serial) == 16  # CC-YYYYMMDD-XXXX


@pytest.mark.asyncio
async def test_issue_card_creates_record():
    """Issuing a card creates a CollectibleCard."""
    db = AsyncMock()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = None
    db.execute.return_value = mock_result

    ebook = MagicMock()
    ebook.id = 1
    ebook.title = "Test Book"
    ebook.cover_url = "http://example.com/cover.jpg"
    ebook.author = MagicMock()
    ebook.author.pen_name = "Test Author"
    ebook.author.id = 1

    card = await issue_card(db, ebook=ebook, owner_id=42, order_id=10)
    assert card is not None
    assert card.cached_title == "Test Book"
    assert card.cached_author_name == "Test Author"
    assert db.add.called
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_collectible_card_service.py -v`
Expected: FAIL with `ModuleNotFoundError`

**Step 3: Write minimal implementation**

```python
# /opt/l30/backend/app/services/collectible_card_service.py
"""
Collectible Card Service
Issues physical keepsake cards for digital purchases.
"""
import secrets
from datetime import datetime, timezone

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.collectible_card import CollectibleCard, CardEdition


def generate_serial_number() -> str:
    """Generate a unique serial: CC-YYYYMMDD-XXXX."""
    now = datetime.now(timezone.utc)
    date_part = now.strftime("%Y%m%d")
    random_part = secrets.token_hex(2).upper()
    return f"CC-{date_part}-{random_part}"


async def issue_card(
    db: AsyncSession,
    ebook,
    owner_id: int,
    order_id: int = None,
    edition: CardEdition = CardEdition.STANDARD,
) -> CollectibleCard:
    """
    Issue a collectible card for a purchase.
    Caches ebook metadata at time of issue.
    """
    card = CollectibleCard(
        ebook_id=ebook.id,
        owner_id=owner_id,
        order_id=order_id,
        serial_number=generate_serial_number(),
        edition=edition,
        cached_title=ebook.title,
        cached_author_name=ebook.author.pen_name if ebook.author else "Unknown",
        cached_cover_url=ebook.cover_url,
        qr_url=f"/indie/author/{ebook.author.id}" if ebook.author else None,
    )
    db.add(card)
    await db.flush()
    return card


async def get_user_cards(
    db: AsyncSession,
    user_id: int,
    page: int = 1,
    page_size: int = 20,
):
    """Get all collectible cards owned by a user."""
    offset = (page - 1) * page_size
    result = await db.execute(
        select(CollectibleCard)
        .where(CollectibleCard.owner_id == user_id)
        .order_by(CollectibleCard.issued_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    cards = result.scalars().all()

    count_result = await db.execute(
        select(func.count(CollectibleCard.id)).where(CollectibleCard.owner_id == user_id)
    )
    total = count_result.scalar() or 0

    return cards, total


async def mark_as_signed(db: AsyncSession, card_id: int) -> CollectibleCard:
    """Mark a card as signed by the author."""
    result = await db.execute(
        select(CollectibleCard).where(CollectibleCard.id == card_id)
    )
    card = result.scalar_one_or_none()
    if not card:
        raise ValueError("Card not found")

    card.is_signed = True
    card.signed_at = datetime.now(timezone.utc)
    card.edition = CardEdition.SIGNED
    await db.flush()
    return card


async def increment_print_count(db: AsyncSession, card_id: int) -> CollectibleCard:
    """Record that a card was printed."""
    result = await db.execute(
        select(CollectibleCard).where(CollectibleCard.id == card_id)
    )
    card = result.scalar_one_or_none()
    if not card:
        raise ValueError("Card not found")

    card.print_count += 1
    await db.flush()
    return card
```

**Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_collectible_card_service.py -v`
Expected: 2 PASSED

**Step 5: Commit**

```bash
git add backend/app/services/collectible_card_service.py backend/tests/services/test_collectible_card_service.py
git commit -m "feat: add collectible card service for issuing keepsake cards"
```

---

### Task 18: Collectible card API endpoints

**Files:**
- Create: `/opt/l30/backend/app/api/v1/collectible_cards.py`

**Step 1: Create endpoints**

```python
# /opt/l30/backend/app/api/v1/collectible_cards.py
"""Collectible card API endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.auth import get_current_user
from ...models.user import User
from ...services.collectible_card_service import (
    get_user_cards,
    increment_print_count,
)

router = APIRouter(prefix="/indie/collectible-cards", tags=["collectible-cards"])


@router.get("/my-cards", response_model=dict)
async def get_my_collectible_cards(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's collectible cards."""
    cards, total = await get_user_cards(db, user_id=current_user.id, page=page, page_size=page_size)
    return {
        "cards": [
            {
                "id": c.id,
                "serial_number": c.serial_number,
                "cached_title": c.cached_title,
                "cached_author_name": c.cached_author_name,
                "cached_cover_url": c.cached_cover_url,
                "edition": c.edition.value,
                "is_signed": c.is_signed,
                "qr_url": c.qr_url,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
                "print_count": c.print_count,
            }
            for c in cards
        ],
        "total": total,
        "page": page,
    }


@router.post("/{card_id}/printed", response_model=dict)
async def record_card_printed(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record that a card was printed (for tracking)."""
    try:
        card = await increment_print_count(db, card_id)
        await db.commit()
        return {"print_count": card.print_count}
    except ValueError:
        raise HTTPException(status_code=404, detail="Card not found")
```

**Step 2: Register the router**

**Step 3: Commit**

```bash
git add backend/app/api/v1/collectible_cards.py
git commit -m "feat: add collectible card API endpoints"
```

---

### Task 19: Collectible card print template (frontend)

**Files:**
- Create: `/opt/l30/frontend/src/components/indie/CollectibleCardTemplate.tsx`

**Step 1: Create the print-ready card component**

```tsx
/**
 * Collectible Card Template
 * Renders a print-ready card at 2.5" × 3.5" (standard trading card size).
 * Uses print-friendly CSS for cardstock printing.
 */

interface CollectibleCardData {
  serial_number: string
  cached_title: string
  cached_author_name: string
  cached_cover_url: string | null
  edition: string
  is_signed: boolean
  qr_url: string | null
}

interface CollectibleCardTemplateProps {
  card: CollectibleCardData
  showPrintButton?: boolean
  onPrint?: () => void
}

export default function CollectibleCardTemplate({
  card,
  showPrintButton = true,
  onPrint,
}: CollectibleCardTemplateProps) {
  const handlePrint = () => {
    onPrint?.()
    window.print()
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Card preview */}
      <div
        className="relative bg-white rounded-lg shadow-lg overflow-hidden print:shadow-none"
        style={{
          width: '2.5in',
          height: '3.5in',
        }}
      >
        {/* Cover art — top 60% */}
        <div className="relative h-[60%] bg-gradient-to-b from-earth-200 to-earth-100 overflow-hidden">
          {card.cached_cover_url ? (
            <img
              src={card.cached_cover_url}
              alt={card.cached_title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-earth-400">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
          )}

          {/* Edition badge */}
          {card.edition !== 'standard' && (
            <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
              card.edition === 'signed'
                ? 'bg-amber-400 text-amber-900'
                : 'bg-purple-500 text-white'
            }`}>
              {card.edition}
            </div>
          )}
        </div>

        {/* Info — bottom 40% */}
        <div className="h-[40%] px-3 py-2 flex flex-col justify-between">
          <div>
            <h3 className="text-[11px] font-bold text-gray-900 leading-tight line-clamp-2">
              {card.cached_title}
            </h3>
            <p className="text-[9px] text-gray-600 mt-0.5">
              by {card.cached_author_name}
            </p>
          </div>

          <div className="flex items-end justify-between">
            <span className="text-[7px] text-gray-400 font-mono">
              {card.serial_number}
            </span>
            {card.is_signed && (
              <span className="text-[8px] text-amber-600 font-medium italic">
                ✍ Signed
              </span>
            )}
          </div>
        </div>

        {/* Border */}
        <div className="absolute inset-0 rounded-lg border-2 border-lsc-orange/20 pointer-events-none" />
      </div>

      {/* Print button (hidden in print) */}
      {showPrintButton && (
        <button
          onClick={handlePrint}
          className="print:hidden px-4 py-2 bg-lsc-orange text-white rounded-lg text-sm font-medium hover:bg-lsc-orange/90"
        >
          Print Card
        </button>
      )}
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/indie/CollectibleCardTemplate.tsx
git commit -m "feat: add collectible card print template component"
```

---

### Task 20: My Cards collection page (frontend)

**Files:**
- Create: `/opt/l30/frontend/src/pages/IndieMyCardsPage.tsx`

**Step 1: Create the page**

```tsx
/**
 * My Collectible Cards Page
 * Shows a user's collection of keepsake cards from indie ebook purchases.
 */
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { fetchApi } from '@/lib/api-client'
import CollectibleCardTemplate from '@/components/indie/CollectibleCardTemplate'

interface CollectibleCardData {
  id: number
  serial_number: string
  cached_title: string
  cached_author_name: string
  cached_cover_url: string | null
  edition: string
  is_signed: boolean
  qr_url: string | null
  issued_at: string | null
  print_count: number
}

async function getMyCards(page = 1): Promise<{ cards: CollectibleCardData[]; total: number }> {
  return fetchApi(`/indie/collectible-cards/my-cards?page=${page}`)
}

async function recordPrint(cardId: number): Promise<void> {
  await fetchApi(`/indie/collectible-cards/${cardId}/printed`, { method: 'POST' })
}

export default function IndieMyCardsPage() {
  const { t } = useTranslation()

  const cardsQuery = useQuery({
    queryKey: ['indie', 'my-cards'],
    queryFn: () => getMyCards(),
  })

  if (cardsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  const cards = cardsQuery.data?.cards ?? []

  if (cards.length === 0) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CreditCard className="w-16 h-16 mx-auto mb-4 text-lsc-orange/40" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieMyCards.noCards')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('indieMyCards.noCardsDesc')}
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieMyCards.title')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('indieMyCards.subtitle', { count: String(cards.length) })}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 justify-items-center">
        {cards.map((card) => (
          <CollectibleCardTemplate
            key={card.id}
            card={card}
            onPrint={() => recordPrint(card.id)}
          />
        ))}
      </div>
    </div>
  )
}
```

**Step 2: Add route**

In the appropriate routes file (e.g., `/opt/l30/frontend/src/routes/public.tsx` or indie routes), add:

```tsx
<Route path="indie/my-cards" element={<IndieMyCardsPage />} />
```

**Step 3: Add i18n keys to en.json and es.json**

```json
// en.json
"indieMyCards": {
  "title": "My Card Collection",
  "subtitle": "{count} cards in your collection",
  "noCards": "No Cards Yet",
  "noCardsDesc": "When you purchase an indie ebook, you'll receive a collectible card as a keepsake."
}
```

```json
// es.json
"indieMyCards": {
  "title": "Mi colección de tarjetas",
  "subtitle": "{count} tarjetas en tu colección",
  "noCards": "Aún no tienes tarjetas",
  "noCardsDesc": "Cuando compres un libro electrónico independiente, recibirás una tarjeta coleccionable como recuerdo."
}
```

**Step 4: Commit**

```bash
git add frontend/src/pages/IndieMyCardsPage.tsx frontend/src/i18n/translations/en.json frontend/src/i18n/translations/es.json
git commit -m "feat: add My Cards collection page with print support"
```

---

### Task 21: Auto-issue card on digital access purchase

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/digital_access.py`

**Step 1: Wire card issuance into purchase flow**

In the `purchase_digital_access` endpoint (Task 8), after the order is approved, issue a collectible card:

```python
from ...services.collectible_card_service import issue_card
from ...models.indie_author import IndieEbook

# After order = await service.approve_order(...)
# Fetch the ebook with author relationship for card issuance
ebook_result = await db.execute(
    select(IndieEbook).where(IndieEbook.id == ebook_id)
)
ebook = ebook_result.scalar_one_or_none()
if ebook:
    collectible = await issue_card(
        db,
        ebook=ebook,
        owner_id=current_user.id,
        order_id=order.id,
    )
    await db.commit()

return {
    "order_number": order.order_number,
    "card_number": order.card.card_number if order.card else None,
    "collectible_card_serial": collectible.serial_number if collectible else None,
    "amount": order.amount,
    "status": order.status.value,
}
```

**Step 2: Commit**

```bash
git add backend/app/api/v1/digital_access.py
git commit -m "feat: auto-issue collectible card on digital access purchase"
```

---

## Summary

| Task | Feature | What | Files |
|------|---------|------|-------|
| 1 | Residency | `is_resident` field on User | `user.py` |
| 2 | Residency | Patron type service + tests | `patron_type_service.py`, test |
| 3 | Residency | Patron type API endpoint | `indie_stripe_connect.py` |
| 4 | Residency | Auto-detect on signup | registration endpoint |
| 5 | Buy Now | Buy Now trigger service + tests | `buy_now_service.py`, test |
| 6 | Buy Now | `buy_now_override` on IndieEbook | `indie_author.py` |
| 7 | Buy Now | Buy Now status endpoint | `indie_stripe_connect.py` |
| 8 | Buy Now | Digital access purchase endpoint | `digital_access.py` (new) |
| 9 | CTAs | Frontend API client | `indie-api.ts` |
| 10 | CTAs | Smart EbookActionPanel component | `EbookActionPanel.tsx` (new) |
| 11 | CTAs | Replace CTA in book detail page | `IndieBookDetailPage.tsx` |
| 12 | CTAs | i18n keys for CTAs | `en.json`, `es.json` |
| 13 | Analytics | Aggregation service + tests | `analytics_aggregation_service.py`, test |
| 14 | Analytics | Analytics API endpoints | `indie_analytics.py` (new) |
| 15 | Analytics | UTM tracking for purchases | `EbookActionPanel.tsx`, `indie-api.ts` |
| 16 | Cards | CollectibleCard model | `collectible_card.py` (new) |
| 17 | Cards | Card service + tests | `collectible_card_service.py`, test |
| 18 | Cards | Card API endpoints | `collectible_cards.py` (new) |
| 19 | Cards | Print template component | `CollectibleCardTemplate.tsx` (new) |
| 20 | Cards | My Cards page + route + i18n | `IndieMyCardsPage.tsx` (new) |
| 21 | Cards | Auto-issue on purchase | `digital_access.py` |

### Dependency order:
- Tasks 1-4 (Residency) → Task 3 needed by Task 10
- Tasks 5-8 (Buy Now) → Task 7 needed by Task 10
- Tasks 9-12 (CTAs) → depends on Tasks 3, 7
- Tasks 13-15 (Analytics) → independent
- Tasks 16-21 (Cards) → Task 8 needed by Task 21

### What this achieves:
- **Holds-ratio trigger** activates Buy It Now only when organic demand justifies it (default 3:1 + min 3 holds)
- **Patron-type CTAs** ensure cardholders never feel upsold — Buy It Now is secondary/hidden for them
- **Analytics population** gives authors visibility into their impact — drives continued promotion
- **Collectible cards** create physical keepsakes that generate word-of-mouth
- **Residency detection** cleanly separates local patrons from visitors for the right experience
