# Fiscal Sponsor Configuration System — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let each library choose who handles indie author payments — the library itself, their Friends/Foundation, or a shared foundation provided by the platform operator — so libraries never have to be payment processors.

**Architecture:** Add a `fiscal_sponsor` config block to the existing `organization_features.configuration` JSONB column. The backend Stripe service reads this config to determine which Stripe Connect account to use as the platform account. The frontend payout settings page adapts its messaging based on the active sponsor mode. No new database tables needed.

**Tech Stack:** FastAPI, SQLAlchemy (async), Stripe Connect, React, TypeScript

---

## Context for the Implementer

### Current State
- Library is the Stripe Connect platform (`STRIPE_ACCOUNT_ID` env var)
- Authors connect personal Stripe accounts via OAuth
- Library transfers royalties directly: library Stripe account → author Stripe account
- All Stripe env vars loaded in `/opt/l30/backend/app/services/stripe_connect_service.py` lines 28-33 via `os.getenv()`
- Transfer happens at line ~244: `stripe_account=STRIPE_ACCOUNT_ID`
- OAuth URL uses `STRIPE_CLIENT_ID` at line ~47
- `organization_features.configuration` is an empty JSONB dict by default (model at `/opt/l30/backend/app/models/organization_features.py:63`)

### Target State
Three fiscal sponsor modes:

| Mode | Who holds Stripe Connect account | Who does 1099s | Use case |
|------|----------------------------------|----------------|----------|
| `library` | The library itself | Library | Large systems with finance staff |
| `friends` | Library's Friends/Foundation | Foundation | Most small-medium libraries |
| `shared` | Platform operator's foundation | Platform operator | Libraries with no Friends group |

### Key Principle
The `configuration` JSONB field will store:
```json
{
  "fiscal_sponsor": {
    "mode": "friends",
    "name": "Friends of Oakville Library",
    "stripe_account_id": "acct_xxx",
    "stripe_client_id": "ca_xxx",
    "contact_email": "treasurer@friendsofoakville.org",
    "ein": "12-3456789"
  }
}
```

For `shared` mode, the platform operator's Stripe credentials come from env vars:
- `SHARED_SPONSOR_STRIPE_ACCOUNT_ID`
- `SHARED_SPONSOR_STRIPE_CLIENT_ID`
- `SHARED_SPONSOR_NAME` (default: "Library Authors Foundation")
- `SHARED_SPONSOR_CONTACT_EMAIL`

For `library` mode (current behavior), the existing `STRIPE_ACCOUNT_ID` and `STRIPE_CLIENT_ID` env vars are used. No config needed.

---

## Task 1: Backend — Fiscal Sponsor Config Helper

**Files:**
- Create: `/opt/l30/backend/app/services/fiscal_sponsor.py`
- Test: `/opt/l30/backend/tests/services/test_fiscal_sponsor.py`

**What this does:** A single function that resolves which Stripe credentials to use based on the org's fiscal_sponsor config. Every Stripe operation calls this instead of reading env vars directly.

**Step 1: Write the failing test**

```python
# /opt/l30/backend/tests/services/test_fiscal_sponsor.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock

from app.services.fiscal_sponsor import get_fiscal_sponsor_config, FiscalSponsorConfig


@pytest.mark.asyncio
async def test_library_mode_uses_env_vars():
    """When mode is 'library' or no config, use STRIPE_ACCOUNT_ID/STRIPE_CLIENT_ID env vars."""
    mock_db = AsyncMock()
    # Mock org features with no fiscal_sponsor config
    mock_features = MagicMock()
    mock_features.configuration = {}

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        with patch.dict("os.environ", {
            "STRIPE_ACCOUNT_ID": "acct_library_123",
            "STRIPE_CLIENT_ID": "ca_library_456",
        }):
            config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "library"
    assert config.stripe_account_id == "acct_library_123"
    assert config.stripe_client_id == "ca_library_456"
    assert config.sponsor_name is None


@pytest.mark.asyncio
async def test_friends_mode_uses_config_values():
    """When mode is 'friends', use Stripe creds from configuration JSONB."""
    mock_db = AsyncMock()
    mock_features = MagicMock()
    mock_features.configuration = {
        "fiscal_sponsor": {
            "mode": "friends",
            "name": "Friends of Oakville Library",
            "stripe_account_id": "acct_friends_789",
            "stripe_client_id": "ca_friends_012",
            "contact_email": "treasurer@friends.org",
        }
    }

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "friends"
    assert config.stripe_account_id == "acct_friends_789"
    assert config.stripe_client_id == "ca_friends_012"
    assert config.sponsor_name == "Friends of Oakville Library"
    assert config.contact_email == "treasurer@friends.org"


@pytest.mark.asyncio
async def test_shared_mode_uses_shared_env_vars():
    """When mode is 'shared', use SHARED_SPONSOR_* env vars."""
    mock_db = AsyncMock()
    mock_features = MagicMock()
    mock_features.configuration = {
        "fiscal_sponsor": {
            "mode": "shared",
        }
    }

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        with patch.dict("os.environ", {
            "SHARED_SPONSOR_STRIPE_ACCOUNT_ID": "acct_shared_abc",
            "SHARED_SPONSOR_STRIPE_CLIENT_ID": "ca_shared_def",
            "SHARED_SPONSOR_NAME": "Library Authors Foundation",
            "SHARED_SPONSOR_CONTACT_EMAIL": "hello@laf.org",
        }):
            config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "shared"
    assert config.stripe_account_id == "acct_shared_abc"
    assert config.stripe_client_id == "ca_shared_def"
    assert config.sponsor_name == "Library Authors Foundation"
    assert config.contact_email == "hello@laf.org"
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_fiscal_sponsor.py -v`
Expected: FAIL with `ModuleNotFoundError`

**Step 3: Write minimal implementation**

```python
# /opt/l30/backend/app/services/fiscal_sponsor.py
"""
Fiscal Sponsor Configuration
Resolves which Stripe Connect credentials to use based on org config.
"""
import os
from dataclasses import dataclass
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class FiscalSponsorConfig:
    mode: str  # "library" | "friends" | "shared"
    stripe_account_id: Optional[str]
    stripe_client_id: Optional[str]
    sponsor_name: Optional[str] = None
    contact_email: Optional[str] = None
    ein: Optional[str] = None


async def _get_org_features(db: AsyncSession):
    """Fetch the singleton OrganizationFeatures row."""
    from ..models.organization_features import OrganizationFeatures
    result = await db.execute(select(OrganizationFeatures).limit(1))
    return result.scalar_one_or_none()


async def get_fiscal_sponsor_config(db: AsyncSession) -> FiscalSponsorConfig:
    """
    Determine fiscal sponsor credentials based on org configuration.

    Priority:
    1. If configuration.fiscal_sponsor.mode == "friends" -> use config values
    2. If configuration.fiscal_sponsor.mode == "shared" -> use SHARED_SPONSOR_* env vars
    3. Otherwise ("library" or missing) -> use STRIPE_ACCOUNT_ID/STRIPE_CLIENT_ID env vars
    """
    features = await _get_org_features(db)
    sponsor_config = {}
    if features and features.configuration:
        sponsor_config = features.configuration.get("fiscal_sponsor", {})

    mode = sponsor_config.get("mode", "library")

    if mode == "friends":
        return FiscalSponsorConfig(
            mode="friends",
            stripe_account_id=sponsor_config.get("stripe_account_id"),
            stripe_client_id=sponsor_config.get("stripe_client_id"),
            sponsor_name=sponsor_config.get("name"),
            contact_email=sponsor_config.get("contact_email"),
            ein=sponsor_config.get("ein"),
        )
    elif mode == "shared":
        return FiscalSponsorConfig(
            mode="shared",
            stripe_account_id=os.getenv("SHARED_SPONSOR_STRIPE_ACCOUNT_ID"),
            stripe_client_id=os.getenv("SHARED_SPONSOR_STRIPE_CLIENT_ID"),
            sponsor_name=os.getenv("SHARED_SPONSOR_NAME", "Library Authors Foundation"),
            contact_email=os.getenv("SHARED_SPONSOR_CONTACT_EMAIL"),
        )
    else:
        return FiscalSponsorConfig(
            mode="library",
            stripe_account_id=os.getenv("STRIPE_ACCOUNT_ID"),
            stripe_client_id=os.getenv("STRIPE_CLIENT_ID"),
        )
```

**Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/services/test_fiscal_sponsor.py -v`
Expected: 3 PASSED

**Step 5: Commit**

```bash
git add app/services/fiscal_sponsor.py tests/services/test_fiscal_sponsor.py
git commit -m "feat: add fiscal sponsor config resolver for indie author payouts"
```

---

## Task 2: Backend — Wire Fiscal Sponsor into Stripe Connect Service

**Files:**
- Modify: `/opt/l30/backend/app/services/stripe_connect_service.py` (lines 28-33, ~47, ~244, ~467)

**What this does:** Replace all direct reads of `STRIPE_ACCOUNT_ID` and `STRIPE_CLIENT_ID` with calls to `get_fiscal_sponsor_config()`. Every function that touches Stripe now routes through the fiscal sponsor.

**Step 1: Modify env var loading section (lines 28-33)**

Replace the module-level constants:

```python
# OLD (lines 28-33):
if stripe:
    stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
STRIPE_CLIENT_ID = os.getenv("STRIPE_CLIENT_ID")
STRIPE_ACCOUNT_ID = os.getenv("STRIPE_ACCOUNT_ID")
REDIRECT_URI = os.getenv("STRIPE_REDIRECT_URI", "http://localhost:8000/api/v1/indie/stripe/callback")

# NEW:
if stripe:
    stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
# STRIPE_CLIENT_ID and STRIPE_ACCOUNT_ID are no longer loaded here.
# They are resolved per-request via get_fiscal_sponsor_config() which
# checks the org's fiscal sponsor mode (library/friends/shared).
REDIRECT_URI = os.getenv("STRIPE_REDIRECT_URI", "http://localhost:8000/api/v1/indie/stripe/callback")
```

Add import at top of file:
```python
from .fiscal_sponsor import get_fiscal_sponsor_config
```

**Step 2: Update generate_oauth_url() to accept client_id parameter**

The function currently reads module-level `STRIPE_CLIENT_ID`. Make it accept the value:

```python
# OLD:
@staticmethod
def generate_oauth_url(state: str) -> str:
    ...
    f"client_id={STRIPE_CLIENT_ID}"
    ...

# NEW:
@staticmethod
def generate_oauth_url(state: str, client_id: str) -> str:
    ...
    f"client_id={client_id}"
    ...
```

**Step 3: Update transfer_royalties() to accept stripe_account parameter**

```python
# OLD (line ~244):
stripe_account=STRIPE_ACCOUNT_ID,

# NEW:
stripe_account=stripe_account_id,  # passed in from caller
```

Add `stripe_account_id: str` parameter to the function signature.

**Step 4: Update batch_transfer_royalties() to resolve fiscal sponsor**

```python
# At the start of batch_transfer_royalties(), add:
sponsor = await get_fiscal_sponsor_config(db)

# Then pass sponsor.stripe_account_id to each transfer_royalties() call
```

**Step 5: Update disconnect_stripe_account() to use fiscal sponsor config**

The `stripe.OAuth.deauthorize()` call at line ~467 uses `STRIPE_CLIENT_ID`. Update:

```python
sponsor = await get_fiscal_sponsor_config(db)
stripe.OAuth.deauthorize(
    client_id=sponsor.stripe_client_id,
    stripe_user_id=author.stripe_account_id,
)
```

**Step 6: Update the API endpoint that calls generate_oauth_url()**

In `/opt/l30/backend/app/api/v1/indie_stripe_connect.py`, the `initiate_stripe_connect` endpoint (line 36-62) calls `StripeConnectService.generate_oauth_url(state)`. Update:

```python
sponsor = await get_fiscal_sponsor_config(db)
oauth_url = StripeConnectService.generate_oauth_url(state, sponsor.stripe_client_id)
```

Add import: `from ...services.fiscal_sponsor import get_fiscal_sponsor_config`

**Step 7: Commit**

```bash
git add app/services/stripe_connect_service.py app/api/v1/indie_stripe_connect.py
git commit -m "feat: wire fiscal sponsor config into all Stripe Connect operations"
```

---

## Task 3: Backend — API Endpoint to Expose Fiscal Sponsor Info

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie_stripe_connect.py`

**What this does:** Add an endpoint so the frontend knows which fiscal sponsor mode is active and can display the right messaging. No auth required — this is public org config.

**Step 1: Add the endpoint**

```python
@router.get("/fiscal-sponsor/info", response_model=dict)
async def get_fiscal_sponsor_info(
    db: AsyncSession = Depends(get_db)
):
    """
    Public endpoint: returns fiscal sponsor mode and display info.
    Does NOT expose Stripe credentials — only name, mode, and contact.
    """
    sponsor = await get_fiscal_sponsor_config(db)
    return {
        "mode": sponsor.mode,
        "sponsor_name": sponsor.sponsor_name,
        "contact_email": sponsor.contact_email,
    }
```

**Step 2: Commit**

```bash
git add app/api/v1/indie_stripe_connect.py
git commit -m "feat: add public fiscal sponsor info endpoint"
```

---

## Task 4: Backend — Admin Endpoint to Set Fiscal Sponsor Config

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie_stripe_connect.py`

**What this does:** Let admins configure the fiscal sponsor mode via API. This writes to `organization_features.configuration`.

**Step 1: Add the endpoint**

```python
from pydantic import BaseModel, EmailStr
from typing import Optional, Literal


class FiscalSponsorUpdate(BaseModel):
    mode: Literal["library", "friends", "shared"]
    name: Optional[str] = None
    stripe_account_id: Optional[str] = None
    stripe_client_id: Optional[str] = None
    contact_email: Optional[str] = None
    ein: Optional[str] = None


@router.put("/admin/fiscal-sponsor", response_model=dict)
async def update_fiscal_sponsor(
    data: FiscalSponsorUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Admin-only: Configure fiscal sponsor for indie author payouts.
    Writes to organization_features.configuration.fiscal_sponsor.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.organization_features import OrganizationFeatures

    result = await db.execute(select(OrganizationFeatures).limit(1))
    features = result.scalar_one_or_none()
    if not features:
        raise HTTPException(status_code=404, detail="Organization features not found")

    config = dict(features.configuration or {})
    config["fiscal_sponsor"] = {
        "mode": data.mode,
        **({"name": data.name} if data.name else {}),
        **({"stripe_account_id": data.stripe_account_id} if data.stripe_account_id else {}),
        **({"stripe_client_id": data.stripe_client_id} if data.stripe_client_id else {}),
        **({"contact_email": data.contact_email} if data.contact_email else {}),
        **({"ein": data.ein} if data.ein else {}),
    }

    # Mark JSONB as modified for SQLAlchemy change detection
    from sqlalchemy.orm.attributes import flag_modified
    features.configuration = config
    flag_modified(features, "configuration")
    features.updated_by_id = current_user.id

    await db.commit()

    return {"success": True, "mode": data.mode}
```

**Step 2: Commit**

```bash
git add app/api/v1/indie_stripe_connect.py
git commit -m "feat: add admin endpoint to configure fiscal sponsor"
```

---

## Task 5: Frontend — API Client for Fiscal Sponsor

**Files:**
- Modify: `/opt/l30/frontend/src/api/domains/content/indie-api.ts` (or wherever `initiateStripeConnect` lives)

**What this does:** Add a function to fetch fiscal sponsor info from the new endpoint.

**Step 1: Find the correct API file and add**

Check the import in `IndiePayoutSettingsPage.tsx` line 31 — it imports from `@/api/indie-api`. Find that file:

```typescript
// Add to the existing indie API file

export interface FiscalSponsorInfo {
  mode: 'library' | 'friends' | 'shared'
  sponsor_name: string | null
  contact_email: string | null
}

export async function getFiscalSponsorInfo(): Promise<FiscalSponsorInfo> {
  return fetchApi<FiscalSponsorInfo>('/indie/fiscal-sponsor/info')
}
```

**Step 2: Commit**

```bash
git add frontend/src/api/indie-api.ts  # or wherever the file actually is
git commit -m "feat: add fiscal sponsor info API client"
```

---

## Task 6: Frontend — Update Payout Settings Page

**Files:**
- Modify: `/opt/l30/frontend/src/pages/IndiePayoutSettingsPage.tsx`

**What this does:** Show authors WHO is handling their payments. When mode is `friends` or `shared`, explain that payments are processed by the foundation, not the library. When mode is `library`, keep current behavior.

**Step 1: Add fiscal sponsor query**

After the existing `stripeQuery` (line 56-60), add:

```typescript
import { getFiscalSponsorInfo, type FiscalSponsorInfo } from '@/api/indie-api'
import { Building2 } from 'lucide-react'

// Inside the component, after stripeQuery:
const sponsorQuery = useQuery({
  queryKey: ['indie', 'fiscal-sponsor'],
  queryFn: getFiscalSponsorInfo,
})
```

**Step 2: Add fiscal sponsor info banner before the Stripe Connect section**

Insert before the "Payment Method" card (line 166). This goes inside the `<div className="space-y-6">` at line 164:

```tsx
{/* Fiscal Sponsor Info */}
{sponsorQuery.data && sponsorQuery.data.mode !== 'library' && (
  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-5 flex items-start gap-4">
    <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
    <div>
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
        Payments handled by {sponsorQuery.data.sponsor_name || 'our fiscal sponsor'}
      </h3>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        Your royalties are processed through{' '}
        <strong>{sponsorQuery.data.sponsor_name || 'our fiscal sponsor'}</strong>,
        a 501(c)(3) nonprofit. They handle payment processing, tax reporting (1099s),
        and fund transfers so the library doesn't have to.
        {sponsorQuery.data.contact_email && (
          <> Questions? Contact{' '}
            <a
              href={`mailto:${sponsorQuery.data.contact_email}`}
              className="text-lsc-orange dark:text-lsc-orange-light hover:underline"
            >
              {sponsorQuery.data.contact_email}
            </a>.
          </>
        )}
      </p>
    </div>
  </div>
)}
```

**Step 3: Update the "Payment Method" description text**

Change line 171-173 from:

```tsx
<p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
  Connect your Stripe account to receive payouts directly to your bank
</p>
```

To:

```tsx
<p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
  {sponsorQuery.data?.mode === 'library'
    ? 'Connect your Stripe account to receive payouts directly to your bank'
    : `Connect your Stripe account to receive payouts from ${sponsorQuery.data?.sponsor_name || 'our fiscal sponsor'}`
  }
</p>
```

**Step 4: Update the Tax Information section**

Change line 379-381 from:

```tsx
<p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
  Manage your tax ID, W-9 form, and view your 1099-NEC status
</p>
```

To:

```tsx
<p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
  {sponsorQuery.data?.mode === 'library'
    ? 'Manage your tax ID, W-9 form, and view your 1099-NEC status'
    : `Tax reporting (1099-NEC) is handled by ${sponsorQuery.data?.sponsor_name || 'our fiscal sponsor'}. You may still need to provide a W-9.`
  }
</p>
```

**Step 5: Commit**

```bash
git add frontend/src/pages/IndiePayoutSettingsPage.tsx
git commit -m "feat: show fiscal sponsor info on payout settings page"
```

---

## Task 7: Frontend — Update Author Registration Page Messaging

**Files:**
- Modify: `/opt/l30/frontend/src/pages/IndieAuthorRegisterPage.tsx`

**What this does:** Update the "You Get Paid" benefit card to mention who processes payments, so authors know upfront.

**Step 1: Add fiscal sponsor query to the component**

After the existing state hooks, add:

```typescript
import { useQuery } from '@tanstack/react-query'
import { getFiscalSponsorInfo } from '@/api/domains/content/indie-api'

// Inside component:
const sponsorQuery = useQuery({
  queryKey: ['indie', 'fiscal-sponsor'],
  queryFn: getFiscalSponsorInfo,
})
```

**Step 2: Update the "You Get Paid" card**

Replace the description text to be sponsor-aware:

```tsx
<p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
  Per-borrow royalties, plus 50% of every Indie Vault card sold.
  {sponsorQuery.data?.sponsor_name
    ? ` Processed by ${sponsorQuery.data.sponsor_name} via Stripe.`
    : ' Paid via Stripe on your schedule.'}
</p>
```

**Step 3: Commit**

```bash
git add frontend/src/pages/IndieAuthorRegisterPage.tsx
git commit -m "feat: show fiscal sponsor name on author registration page"
```

---

## Task 8: Seed Script — Set Default Fiscal Sponsor Config for LSCRL

**Files:**
- Create or modify: A seed script to set the default config for the LSCRL instance

**What this does:** For the live LSCRL instance, set the fiscal sponsor to `shared` mode pointing to your foundation. This is also the default for new library deployments.

**Step 1: Write a one-off migration/seed**

```python
# /opt/l30/backend/scripts/seeds/set_fiscal_sponsor.py
"""Set default fiscal sponsor configuration."""
import asyncio
from sqlalchemy import select
from sqlalchemy.orm.attributes import flag_modified

from app.core.database import async_session_factory
from app.models.organization_features import OrganizationFeatures


async def seed():
    async with async_session_factory() as db:
        result = await db.execute(select(OrganizationFeatures).limit(1))
        features = result.scalar_one_or_none()
        if not features:
            print("No organization features found")
            return

        config = dict(features.configuration or {})
        if "fiscal_sponsor" not in config:
            config["fiscal_sponsor"] = {
                "mode": "shared",
            }
            features.configuration = config
            flag_modified(features, "configuration")
            await db.commit()
            print("Set fiscal sponsor mode to 'shared' (platform foundation)")
        else:
            print(f"Fiscal sponsor already configured: mode={config['fiscal_sponsor'].get('mode')}")


if __name__ == "__main__":
    asyncio.run(seed())
```

**Step 2: Add env vars to docker-compose.yml or .env**

```env
SHARED_SPONSOR_STRIPE_ACCOUNT_ID=acct_xxx
SHARED_SPONSOR_STRIPE_CLIENT_ID=ca_xxx
SHARED_SPONSOR_NAME=Library Authors Foundation
SHARED_SPONSOR_CONTACT_EMAIL=hello@libraryauthors.org
```

**Step 3: Commit**

```bash
git add scripts/seeds/set_fiscal_sponsor.py
git commit -m "feat: add seed script for default fiscal sponsor config"
```

---

## Summary

| Task | What | Files | Est. |
|------|------|-------|------|
| 1 | Fiscal sponsor config resolver + tests | `fiscal_sponsor.py`, test | 5 min |
| 2 | Wire into Stripe service (replace all env var reads) | `stripe_connect_service.py`, `indie_stripe_connect.py` | 10 min |
| 3 | Public API endpoint for sponsor info | `indie_stripe_connect.py` | 3 min |
| 4 | Admin API endpoint to set sponsor config | `indie_stripe_connect.py` | 5 min |
| 5 | Frontend API client | `indie-api.ts` | 2 min |
| 6 | Payout settings page messaging | `IndiePayoutSettingsPage.tsx` | 5 min |
| 7 | Author registration page messaging | `IndieAuthorRegisterPage.tsx` | 3 min |
| 8 | Seed script + env vars | seed script, `.env` | 3 min |

**Total: ~36 minutes of implementation**

### What this achieves:
- Libraries never touch Stripe directly (unless they choose "library" mode)
- Friends/Foundation groups handle the money (their Stripe account, their 1099s)
- Libraries without a Friends group use your shared foundation
- Authors see clear messaging about who processes their payments
- Zero new database tables — just a JSONB config block
- Fully backward compatible — existing `library` mode is the default
