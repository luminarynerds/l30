# Remaining Tech Debt Cleanup — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix the 5 remaining tech debt items from the security/integrity audit — token encryption, XSS in embeds, hold expiry logic bug, CIPA N+1 query, and dead router removal.

**Architecture:** Each task is independent — no dependencies between them. All are backend-only Python changes. Tasks can be executed in parallel by separate agents.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy async, cryptography (Fernet)

---

## Task 1: Encrypt OverDrive patron tokens at rest

**Files:**
- Modify: `backend/app/api/v1/overdrive.py:190-200`
- Modify: `backend/app/core/config.py` (add `overdrive_token_encryption_key` setting)
- Create: `backend/app/core/encryption.py`

**Problem:** OverDrive patron OAuth tokens stored as plaintext in the database. A DB breach exposes all tokens.

**Step 1: Create encryption utility**

Create `backend/app/core/encryption.py`:

```python
"""Symmetric encryption for sensitive data at rest using Fernet."""
import base64
import hashlib
from cryptography.fernet import Fernet
from .config import get_settings


def _get_fernet() -> Fernet:
    """Derive a Fernet key from the app's SECRET_KEY."""
    settings = get_settings()
    # Derive a 32-byte key from SECRET_KEY using SHA-256, then base64 encode for Fernet
    key_bytes = hashlib.sha256(settings.secret_key.encode()).digest()
    fernet_key = base64.urlsafe_b64encode(key_bytes)
    return Fernet(fernet_key)


def encrypt_token(plaintext: str) -> str:
    """Encrypt a token string. Returns base64-encoded ciphertext."""
    f = _get_fernet()
    return f.encrypt(plaintext.encode()).decode()


def decrypt_token(ciphertext: str) -> str:
    """Decrypt a token string. Returns plaintext."""
    f = _get_fernet()
    return f.decrypt(ciphertext.encode()).decode()
```

**Step 2: Update OverDrive token storage**

In `backend/app/api/v1/overdrive.py`, find where tokens are stored (around line 190):

```python
# BEFORE:
existing_token.access_token = token_data["access_token"]
# AFTER:
from ...core.encryption import encrypt_token
existing_token.access_token = encrypt_token(token_data["access_token"])
```

Same for the new token creation path (around line 196):
```python
access_token=encrypt_token(token_data["access_token"]),
```

**Step 3: Update OverDrive token retrieval**

Find every place where `access_token` is read back from the DB and used in API calls. Decrypt before use:

```python
from ...core.encryption import decrypt_token
patron_token = decrypt_token(stored_token.access_token)
```

Search for `patron_token.access_token` or similar patterns in the file.

**Step 4: Verify**

```bash
cd /opt/l30 && python3 -c "from app.core.encryption import encrypt_token, decrypt_token; t = encrypt_token('test'); assert decrypt_token(t) == 'test'; print('OK')"
```

**Step 5: Commit**

```bash
git commit -m "fix: encrypt OverDrive patron tokens at rest using Fernet"
```

---

## Task 2: Fix stored XSS in embed widgets

**Files:**
- Modify: `backend/app/api/v1/indie/discovery_collections.py:493-655`

**Problem:** Book title, author pen_name, cover_url, and profile_image_url are interpolated directly into HTML without escaping. An author could inject `<script>` tags.

**Step 1: Add HTML escaping**

At the top of the file, add:
```python
from html import escape as html_escape
```

**Step 2: Escape all user-supplied values in the book embed widget**

In `get_book_embed_widget` (around line 493-566), escape all database values before interpolation:

```python
    safe_title = html_escape(ebook.title)
    safe_author = html_escape(ebook.author.pen_name)
    safe_cover_url = html_escape(ebook.cover_url or "", quote=True)
```

Then use `safe_title`, `safe_author`, `safe_cover_url` in the HTML template instead of the raw values:

- Line ~554: `<div class="title">{safe_title}</div>`
- Line ~555: `<div class="author">by {safe_author}</div>`
- Line ~551: `"<img src='" + safe_cover_url + "' alt='Cover'>"` → use double quotes for attribute: `f'<img src="{safe_cover_url}" alt="Cover">'`

**Step 3: Escape all user-supplied values in the author embed widget**

In `get_author_embed_widget` (around line 571-655), same pattern:

```python
    safe_name = html_escape(author.pen_name)
    safe_avatar_url = html_escape(author.profile_image_url or "", quote=True)
```

- Line ~642: `{safe_name}` instead of `{author.pen_name}`
- Line ~638: `f'<img src="{safe_avatar_url}" alt="Profile">'`

**Step 4: Verify**

```bash
cd /opt/l30 && python3 -c "
from html import escape
assert escape('<script>alert(1)</script>') == '&lt;script&gt;alert(1)&lt;/script&gt;'
print('OK')
"
```

**Step 5: Commit**

```bash
git commit -m "fix: escape HTML in embed widgets to prevent stored XSS"
```

---

## Task 3: Fix hold expiry using wrong patron's role settings

**Files:**
- Modify: `backend/app/services/checkout_service.py:318-325`

**Problem:** When a book is returned and the next hold is promoted to `ready`, the hold expiry is calculated using the **returning patron's** role settings instead of the **waiting patron's** role settings.

**Step 1: Read the current code**

Around line 318-325:
```python
if next_hold:
    item.status = ItemStatus.on_hold
    next_hold.status = HoldStatus.ready
    next_hold.notified_at = utc_now()
    settings = await get_user_role_settings(user, db)  # `user` = returning patron
    hold_expiry = settings.hold_duration_days if settings else 7
    next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
```

**Step 2: Fetch the waiting patron's settings instead**

```python
if next_hold:
    item.status = ItemStatus.on_hold
    next_hold.status = HoldStatus.ready
    next_hold.notified_at = utc_now()
    # Use the WAITING patron's role settings for hold expiry, not the returning patron's
    waiting_patron_result = await db.execute(select(User).where(User.id == next_hold.user_id))
    waiting_patron = waiting_patron_result.scalar_one_or_none()
    waiting_settings = await get_user_role_settings(waiting_patron, db) if waiting_patron else None
    hold_expiry = waiting_settings.hold_duration_days if waiting_settings else 7
    next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
```

Make sure `User` is imported at the top of the file. Check existing imports.

**Step 3: Verify syntax**

```bash
cd /opt/l30 && python3 -c "import py_compile; py_compile.compile('backend/app/services/checkout_service.py', doraise=True); print('OK')"
```

**Step 4: Commit**

```bash
git commit -m "fix: use waiting patron's role settings for hold expiry, not returning patron's"
```

---

## Task 4: Fix CIPA bypass listing N+1 query

**Files:**
- Modify: `backend/app/api/v1/cipa_compliance.py:465-479`

**Problem:** For each bypass record, individual SELECT queries fetch the patron and approver. With 200 results, this produces 400 extra DB queries.

**Step 1: Read the current code**

Around line 465-479:
```python
for bypass in bypasses:
    patron_result = await db.execute(select(User).where(User.id == bypass.patron_id))
    patron = patron_result.scalar_one_or_none()
    approver_result = await db.execute(select(User).where(User.id == bypass.approved_by_id))
    approver = approver_result.scalar_one_or_none()
```

**Step 2: Batch-fetch all users upfront**

Replace the loop with a batch approach. Before the loop, collect all user IDs and fetch them in one query:

```python
    bypasses = result.scalars().all()

    # Batch-fetch all referenced users to avoid N+1 queries
    user_ids = set()
    for bypass in bypasses:
        if bypass.patron_id:
            user_ids.add(bypass.patron_id)
        if bypass.approved_by_id:
            user_ids.add(bypass.approved_by_id)

    users_by_id = {}
    if user_ids:
        users_result = await db.execute(select(User).where(User.id.in_(user_ids)))
        users_by_id = {u.id: u for u in users_result.scalars().all()}

    bypass_responses = []
    for bypass in bypasses:
        patron = users_by_id.get(bypass.patron_id)
        approver = users_by_id.get(bypass.approved_by_id)

        bypass_responses.append(FilterBypassResponse(
            id=bypass.id,
            patron_id=bypass.patron_id,
            patron_name=patron.full_name if patron else "Unknown",
            # ... rest of fields unchanged
```

**Step 3: Verify syntax**

```bash
cd /opt/l30 && python3 -c "import py_compile; py_compile.compile('backend/app/api/v1/cipa_compliance.py', doraise=True); print('OK')"
```

**Step 4: Commit**

```bash
git commit -m "fix: batch-fetch users in CIPA bypass listing to eliminate N+1 queries"
```

---

## Task 5: Remove dead circulation_unified_router from app

**Files:**
- Modify: `backend/app/main.py:92,432`

**Problem:** `circulation_unified_router.py` is a planning document (docstring says "Example: Unified Circulation Router") registered as a live router. It imports from a service that may not exist, and its endpoints either crash on use or shadow real endpoints.

**Step 1: Read main.py to find the import and registration**

- Line 92 (approx): `from .api.v1 import ... circulation_unified_router ...`
- Line 432 (approx): `app.include_router(circulation_unified_router.router, prefix="/api/v1")`

**Step 2: Remove both lines**

Remove `circulation_unified_router` from the import statement on line ~92. If it's in a multi-import block, just remove that one name.

Remove the `app.include_router(circulation_unified_router.router, ...)` line.

Do NOT delete the file itself — it's a useful reference document. Just stop registering it as a live router.

**Step 3: Verify the app still starts**

```bash
cd /opt/l30 && docker-compose exec backend python3 -c "from app.main import app; print(f'Routes: {len(app.routes)}'); print('OK')"
```

**Step 4: Commit**

```bash
git commit -m "fix: remove dead circulation_unified_router from app registration"
```

---

## Execution Notes

- **All 5 tasks are independent** — they can be dispatched to parallel agents
- Task 1 (encryption) is the most complex — requires creating a new file and modifying multiple code paths
- Tasks 2-5 are straightforward single-file edits
- Task 5 should be tested by verifying the app boots (docker exec)
- After all tasks, rebuild the backend: `docker-compose up -d --build backend`
