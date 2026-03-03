# Settings Area Improvements Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix the 6 critical issues in the LSC settings area: wire up notification preferences persistence, expose PatronPreference via API, create admin settings hub, break up AccountPage, standardize save patterns, and complete home delivery UI.

**Architecture:** Backend-first approach -- fix data persistence gaps (Tasks 1-2), then improve frontend organization (Tasks 3-6). Each task is independently deployable. The notification preferences service gets a real database model + migration. PatronPreference gets CRUD endpoints. Frontend refactoring uses React.lazy for code splitting.

**Tech Stack:** Python/FastAPI/SQLAlchemy (backend), React/TypeScript/Tailwind (frontend), Alembic (migrations), pytest (testing)

---

### Task 1: Wire Up Notification Preferences Persistence

The notification preferences service is currently a stub that returns hardcoded defaults and never persists anything. This task creates a real database model and rewrites the service to use it.

**Files:**
- Create: `backend/app/models/notification_preference.py`
- Create: `backend/alembic/versions/xxxx_add_notification_preferences.py`
- Modify: `backend/app/services/notification_preferences_service.py`
- Modify: `backend/app/models/__init__.py` (register new model)
- Test: `backend/tests/test_notification_preferences_service.py`

**Step 1: Write the failing test**

```python
# backend/tests/test_notification_preferences_service.py
import pytest
from app.services.notification_preferences_service import NotificationPreferencesService


@pytest.mark.asyncio
async def test_get_preferences_returns_defaults_for_new_user(test_db, test_patron):
    """New users should get default preferences (all email on, SMS off)."""
    result = await NotificationPreferencesService.get_preferences(
        user_id=test_patron.id, db=test_db
    )
    assert len(result.preferences) == 12
    assert all(p.channel_email is True for p in result.preferences)
    assert all(p.channel_sms is False for p in result.preferences)


@pytest.mark.asyncio
async def test_update_preferences_persists(test_db, test_patron):
    """Updated preferences should persist and be retrievable."""
    from app.schemas.notification_preferences import NotificationChannelPreference

    prefs = [
        NotificationChannelPreference(
            notification_type="checkout_receipt",
            label="Checkout Receipt",
            channel_email=False,
            channel_in_app=True,
            channel_sms=True,
        )
    ]
    await NotificationPreferencesService.update_preferences(
        user_id=test_patron.id, preferences=prefs, db=test_db
    )
    result = await NotificationPreferencesService.get_preferences(
        user_id=test_patron.id, db=test_db
    )
    checkout_pref = next(
        p for p in result.preferences if p.notification_type == "checkout_receipt"
    )
    assert checkout_pref.channel_email is False
    assert checkout_pref.channel_sms is True


@pytest.mark.asyncio
async def test_update_digest_config_persists(test_db, test_patron):
    """Digest config changes should persist."""
    from app.schemas.notification_preferences import DigestConfig

    config = DigestConfig(enabled=True, frequency="weekly", preferred_day=4)
    await NotificationPreferencesService.update_digest_config(
        user_id=test_patron.id, config=config, db=test_db
    )
    result = await NotificationPreferencesService.get_digest_config(
        user_id=test_patron.id, db=test_db
    )
    assert result.enabled is True
    assert result.frequency == "weekly"
    assert result.preferred_day == 4


@pytest.mark.asyncio
async def test_update_quiet_hours_persists(test_db, test_patron):
    """Quiet hours changes should persist."""
    from app.schemas.notification_preferences import QuietHoursConfig

    config = QuietHoursConfig(enabled=True, start_time="21:00", end_time="07:00", days=[0, 1, 2, 3, 4])
    await NotificationPreferencesService.update_quiet_hours(
        user_id=test_patron.id, config=config, db=test_db
    )
    result = await NotificationPreferencesService.get_quiet_hours(
        user_id=test_patron.id, db=test_db
    )
    assert result.enabled is True
    assert result.start_time == "21:00"
    assert result.days == [0, 1, 2, 3, 4]
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/lsc/backend && python -m pytest tests/test_notification_preferences_service.py -v`
Expected: FAIL -- service returns hardcoded defaults, doesn't persist

**Step 3: Create the database model**

```python
# backend/app/models/notification_preference.py
"""
User Notification Preferences Model

Stores per-user notification channel preferences, digest config, and quiet hours.
"""
from sqlalchemy import Boolean, Column, Integer, String, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy import DateTime

from ..core.database import Base


class UserNotificationPreference(Base):
    """Per-user notification preferences with channel controls, digest, and quiet hours."""

    __tablename__ = "user_notification_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    # Per-type channel preferences stored as JSON
    # Format: {"checkout_receipt": {"email": true, "in_app": true, "sms": false}, ...}
    channel_preferences = Column(JSON, nullable=False, default=dict)

    # Digest configuration
    digest_enabled = Column(Boolean, default=False, nullable=False)
    digest_frequency = Column(String(20), default="daily", nullable=False)
    digest_preferred_time = Column(String(5), default="09:00", nullable=True)
    digest_preferred_day = Column(Integer, default=0, nullable=True)

    # Quiet hours
    quiet_hours_enabled = Column(Boolean, default=False, nullable=False)
    quiet_hours_start = Column(String(5), default="22:00", nullable=True)
    quiet_hours_end = Column(String(5), default="08:00", nullable=True)
    quiet_hours_days = Column(JSON, default=[0, 1, 2, 3, 4, 5, 6], nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", backref="notification_preferences_record")
```

**Step 4: Register model in `__init__.py`**

Add import to `backend/app/models/__init__.py`:
```python
from .notification_preference import UserNotificationPreference
```

**Step 5: Generate Alembic migration**

Run: `cd /opt/lsc && alembic revision --autogenerate -m "add user_notification_preferences table"`
Verify the generated migration looks correct.
Run: `alembic upgrade head`

**Step 6: Rewrite the service to use the database**

Replace `backend/app/services/notification_preferences_service.py` with a real implementation that:
- On `get_preferences()`: queries `UserNotificationPreference` for the user, returns defaults merged with saved prefs
- On `update_preferences()`: upserts the channel_preferences JSON column
- On `get/update_digest_config()`: reads/writes digest_* columns
- On `get/update_quiet_hours()`: reads/writes quiet_hours_* columns
- All methods accept `db: AsyncSession` as a required parameter (not optional)

**Step 7: Update API endpoints to pass db session**

Modify `backend/app/api/v1/notification_preferences.py`:
- Add `db: AsyncSession = Depends(get_db)` to all endpoint signatures
- Pass `db=db` to all service calls

**Step 8: Run tests to verify they pass**

Run: `cd /opt/lsc/backend && python -m pytest tests/test_notification_preferences_service.py -v`
Expected: All 4 tests PASS

**Step 9: Commit**

```bash
git add backend/app/models/notification_preference.py backend/app/services/notification_preferences_service.py backend/app/api/v1/notification_preferences.py backend/app/models/__init__.py backend/tests/test_notification_preferences_service.py
git commit -m "feat: wire up notification preferences to database persistence"
```

---

### Task 2: Add API Endpoints for PatronPreference Model

The `PatronPreference` model exists with accessibility flags (large print, braille, audio, mobility) but has zero API endpoints. Patrons and staff can't manage these preferences.

**Files:**
- Create: `backend/app/api/v1/patron_preferences.py`
- Modify: `backend/app/api/v1/patron_profile.py` (add notice_preference to update schema)
- Modify: `backend/app/main.py` (register new router)
- Test: `backend/tests/test_patron_preferences_api.py`

**Step 1: Write the failing test**

```python
# backend/tests/test_patron_preferences_api.py
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_get_patron_preferences_empty(client: AsyncClient, test_patron, test_user_data):
    """New patron should get default (all false) preferences."""
    login = await client.post("/api/v1/auth/login", json={
        "email": test_user_data["email"],
        "password": test_user_data["password"],
    })
    token = login.json()["access_token"]
    resp = await client.get(
        "/api/v1/patron/preferences",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["prefers_large_print"] is False
    assert data["prefers_braille"] is False


@pytest.mark.asyncio
async def test_update_patron_preferences(client: AsyncClient, test_patron, test_user_data):
    """Patron should be able to update their own accessibility preferences."""
    login = await client.post("/api/v1/auth/login", json={
        "email": test_user_data["email"],
        "password": test_user_data["password"],
    })
    token = login.json()["access_token"]
    resp = await client.put(
        "/api/v1/patron/preferences",
        headers={"Authorization": f"Bearer {token}"},
        json={"prefers_large_print": True, "prefers_audio_format": True},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["prefers_large_print"] is True
    assert data["prefers_audio_format"] is True
    assert data["prefers_braille"] is False  # unchanged


@pytest.mark.asyncio
async def test_staff_can_view_patron_preferences(client: AsyncClient, test_patron, test_staff, test_staff_data):
    """Staff should be able to view any patron's preferences."""
    login = await client.post("/api/v1/auth/login", json={
        "email": test_staff_data["email"],
        "password": test_staff_data["password"],
    })
    token = login.json()["access_token"]
    resp = await client.get(
        f"/api/v1/patron/preferences/{test_patron.id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
```

**Step 2: Run test to verify it fails**

Run: `cd /opt/lsc/backend && python -m pytest tests/test_patron_preferences_api.py -v`
Expected: FAIL -- 404, endpoints don't exist

**Step 3: Create the patron preferences API**

```python
# backend/app/api/v1/patron_preferences.py
"""
Patron Accessibility Preferences API

Endpoints for patrons to manage their accessibility/handling preferences
and for staff to view patron preferences.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.patron_communication import PatronPreference
from ...models.user import User
from .auth import get_current_user, require_staff

router = APIRouter(prefix="/patron/preferences", tags=["patron-preferences"])


class PatronPreferenceResponse(BaseModel):
    prefers_large_print: bool = False
    prefers_audio_format: bool = False
    prefers_braille: bool = False
    handle_fragile_items_with_care: bool = False
    limited_mobility_assistance_needed: bool = False
    needs_extra_time_checkout: bool = False
    preference_notes: str | None = None

    class Config:
        from_attributes = True


class PatronPreferenceUpdateRequest(BaseModel):
    prefers_large_print: bool | None = None
    prefers_audio_format: bool | None = None
    prefers_braille: bool | None = None
    handle_fragile_items_with_care: bool | None = None
    limited_mobility_assistance_needed: bool | None = None
    needs_extra_time_checkout: bool | None = None
    preference_notes: str | None = None


@router.get("", response_model=PatronPreferenceResponse)
async def get_my_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the current patron's accessibility preferences."""
    result = await db.execute(
        select(PatronPreference).where(PatronPreference.patron_id == current_user.id)
    )
    pref = result.scalar_one_or_none()
    if not pref:
        return PatronPreferenceResponse()
    return PatronPreferenceResponse.model_validate(pref)


@router.put("", response_model=PatronPreferenceResponse)
async def update_my_preferences(
    update_data: PatronPreferenceUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the current patron's accessibility preferences."""
    result = await db.execute(
        select(PatronPreference).where(PatronPreference.patron_id == current_user.id)
    )
    pref = result.scalar_one_or_none()

    if not pref:
        pref = PatronPreference(patron_id=current_user.id, set_by_id=current_user.id)
        db.add(pref)

    changes = update_data.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(pref, field, value)

    await db.commit()
    await db.refresh(pref)
    return PatronPreferenceResponse.model_validate(pref)


@router.get("/{patron_id}", response_model=PatronPreferenceResponse)
async def get_patron_preferences_staff(
    patron_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only: View any patron's accessibility preferences."""
    result = await db.execute(
        select(PatronPreference).where(PatronPreference.patron_id == patron_id)
    )
    pref = result.scalar_one_or_none()
    if not pref:
        return PatronPreferenceResponse()
    return PatronPreferenceResponse.model_validate(pref)
```

**Step 4: Register the router in `backend/app/main.py`**

Add to the router registration section:
```python
from app.api.v1.patron_preferences import router as patron_preferences_router
app.include_router(patron_preferences_router, prefix="/api/v1")
```

**Step 5: Add notice_preference to PatronProfileUpdateRequest**

In `backend/app/api/v1/patron_profile.py`, add `notice_preference` to the update schema:
```python
class PatronProfileUpdateRequest(BaseModel):
    phone: str | None = Field(None, max_length=50)
    address: str | None = Field(None, max_length=500)
    preferred_contact_method: str | None = Field(None, max_length=20)
    language_preference: str | None = Field(None, max_length=50)
    accessibility_needs: str | None = None
    notice_preference: str | None = Field(None, max_length=20)  # EMAIL, SMS, PRINT, NONE
```

**Step 6: Run tests to verify they pass**

Run: `cd /opt/lsc/backend && python -m pytest tests/test_patron_preferences_api.py -v`
Expected: All 3 tests PASS

**Step 7: Commit**

```bash
git add backend/app/api/v1/patron_preferences.py backend/app/api/v1/patron_profile.py backend/app/main.py backend/tests/test_patron_preferences_api.py
git commit -m "feat: add API endpoints for patron accessibility preferences"
```

---

### Task 3: Break Up AccountPage into Lazy-Loaded Tab Components

The AccountPage is 1,572 lines with 14 tabs all rendered in one component. Split it into lazy-loaded tab components for performance and maintainability.

**Files:**
- Modify: `frontend/src/pages/AccountPage.tsx` (reduce from 1572 to ~300 lines)
- Create: `frontend/src/pages/account-tabs/CheckoutsTab.tsx`
- Create: `frontend/src/pages/account-tabs/SelfCheckoutTab.tsx`
- Create: `frontend/src/pages/account-tabs/HoldsTab.tsx`
- Create: `frontend/src/pages/account-tabs/HistoryTab.tsx`
- Create: `frontend/src/pages/account-tabs/HomeDeliveryTab.tsx`

**Step 1: Create the tab components directory**

```bash
mkdir -p frontend/src/pages/account-tabs
```

**Step 2: Extract CheckoutsTab as the first example**

Move the checkouts rendering logic from AccountPage into `CheckoutsTab.tsx`:
- Move the checkout state, renewal handlers, and JSX
- Accept `token`, `checkouts` hook result, and callbacks as props
- Keep the same Tailwind classes and dark mode support

**Step 3: Extract remaining heavy tabs**

Repeat for SelfCheckoutTab (barcode scanning logic), HoldsTab, HistoryTab.

**Step 4: Lazy-load tabs in AccountPage**

```tsx
const CheckoutsTab = React.lazy(() => import('./account-tabs/CheckoutsTab'))
const SelfCheckoutTab = React.lazy(() => import('./account-tabs/SelfCheckoutTab'))
const HoldsTab = React.lazy(() => import('./account-tabs/HoldsTab'))
const HistoryTab = React.lazy(() => import('./account-tabs/HistoryTab'))
```

Wrap each tab render in `<Suspense fallback={<TabSkeleton />}>`.

**Step 5: Verify the app builds**

Run: `cd /opt/lsc/frontend && npm run build`
Expected: Build succeeds with no TypeScript errors

**Step 6: Commit**

```bash
git add frontend/src/pages/AccountPage.tsx frontend/src/pages/account-tabs/
git commit -m "refactor: split AccountPage into lazy-loaded tab components"
```

---

### Task 4: Standardize Save Patterns

Currently some settings auto-save, others use draft/save. Standardize on explicit save with a save bar, matching the personalization settings pattern.

**Files:**
- Modify: `frontend/src/components/account/NotificationsSection.tsx`
- Modify: `frontend/src/components/account/AccessibilitySettingsSection.tsx`
- Modify: `frontend/src/components/account/SecuritySection.tsx`

**Step 1: Add dirty-state tracking to NotificationsSection**

- Track original vs current values in local state
- Show a SaveBar at the bottom when changes are pending
- Only call the API on explicit Save click
- Add Discard button to revert to original values

**Step 2: Apply same pattern to AccessibilitySettingsSection**

The accessibility section has 40+ toggles that currently auto-save. Add the same dirty-state + SaveBar pattern.

**Step 3: Verify all settings sections use consistent save UX**

- ProfileEditSection: already has Save button (good)
- SecuritySection: password change has Submit button (good)
- NotificationsSection: now has SaveBar (good)
- AccessibilitySettingsSection: now has SaveBar (good)

**Step 4: Commit**

```bash
git add frontend/src/components/account/NotificationsSection.tsx frontend/src/components/account/AccessibilitySettingsSection.tsx
git commit -m "refactor: standardize settings save pattern with explicit save bar"
```

---

### Task 5: Complete Home Delivery Settings Tab

The Home Delivery tab is currently just static text and a truck icon. Wire it up to the existing DeliveryRequestsSection or build a minimal settings form.

**Files:**
- Modify: `frontend/src/pages/AccountPage.tsx` (home-delivery tab section)

**Step 1: Check if DeliveryRequestsSection already has the UI needed**

The `deliveries` tab already imports and uses `DeliveryRequestsSection`. The `home-delivery` tab should either:
- Merge into the `deliveries` tab (if redundant), OR
- Show delivery address preferences and service availability

**Step 2: Implement the home-delivery tab content**

Replace the static placeholder with:
- Current delivery address (from patron profile)
- Delivery schedule preferences
- Link to request a new delivery
- If no delivery service is available for the patron's area, show a clear message

**Step 3: Commit**

```bash
git add frontend/src/pages/AccountPage.tsx
git commit -m "feat: complete home delivery settings tab with address and scheduling"
```

---

### Task 6: Create Admin Settings Hub Page

45+ admin settings pages scattered with no central navigation. Create a hub page that categorizes and links to all admin settings.

**Files:**
- Create: `frontend/src/pages/AdminSettingsHubPage.tsx`
- Modify: `frontend/src/routes/admin.tsx` (or wherever admin routes are defined)

**Step 1: Create the hub page**

```tsx
// frontend/src/pages/AdminSettingsHubPage.tsx
// Categories:
// - Library Operations: Site Settings, Financial Config, Circulation
// - Technology: AI Settings, API Status, Cache Metrics, EDI
// - Content: Courses, Databases, Audiobooks, Cannabis
// - Compliance: CIPA, Law Enforcement, Ban Tracker
// - Communication: Email Notifications, SMS Settings
// - User Management: Patron types, Roles, Permissions
```

Use a grid of cards with icons, each linking to the existing admin page. Include a search/filter at the top.

**Step 2: Add route for the hub**

Add `/admin/settings` route pointing to `AdminSettingsHubPage`.

**Step 3: Add navigation link**

Add "Settings Hub" to the admin sidebar/nav so it's discoverable.

**Step 4: Commit**

```bash
git add frontend/src/pages/AdminSettingsHubPage.tsx frontend/src/routes/admin.tsx
git commit -m "feat: add admin settings hub page with categorized navigation"
```

---

## Execution Order

Tasks 1 and 2 are independent backend work -- can run in parallel.
Task 3 is independent frontend refactoring.
Task 4 depends on Task 3 (refactored components are easier to modify).
Task 5 can run after Task 3.
Task 6 is fully independent.

Recommended parallel groups:
- **Batch 1:** Tasks 1 + 2 + 6 (all independent)
- **Batch 2:** Task 3
- **Batch 3:** Tasks 4 + 5

