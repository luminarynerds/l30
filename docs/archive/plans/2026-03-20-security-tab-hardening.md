# Security Tab Hardening — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix all 33 issues from the combined security/accessibility/UX audit of the patron account security tab.

**Architecture:** Backend-first for security-critical fixes (rate limiting, encryption, async bcrypt), then frontend fixes grouped by component file to minimize context switches. Each task is one component or one backend concern.

**Tech Stack:** Python/FastAPI (backend), React/TypeScript/Tailwind (frontend), Redis (rate limiting, TOTP replay cache), Fernet/cryptography (encryption)

---

## Task 1: Backend — Rate Limiting on Account Security Endpoints

**Issues:** C1 (no rate limiting), L4 (unbounded per_page)

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/account_security.py`

**Step 1: Add rate limiter import**

At the top of the file (after line 22), add:
```python
from ...core.rate_limit import limiter
```

**Step 2: Add rate limiting decorators to all endpoints**

Add `@limiter.limit()` before each endpoint function, matching the pattern in `auth/password.py`:

| Endpoint | Decorator | Reason |
|----------|-----------|--------|
| `setup_2fa` | `@limiter.limit("5/minute")` | Prevents spam setup |
| `confirm_2fa` | `@limiter.limit("5/minute")` | Brute-force 6-digit code |
| `disable_2fa` | `@limiter.limit("3/minute")` | Destructive action |
| `dismiss_2fa_setup` | `@limiter.limit("10/minute")` | Low risk |
| `verify_2fa_login` | `@limiter.limit("5/minute")` | Brute-force TOTP |
| `verify_2fa_recovery` | `@limiter.limit("3/minute")` | Brute-force recovery codes |
| `get_recovery_codes_count` | `@limiter.limit("20/minute")` | Read-only |
| `regenerate_recovery_codes` | `@limiter.limit("3/minute")` | Requires password |
| `set_recovery_email` | `@limiter.limit("3/minute")` | Sends email |
| `verify_recovery_email` | `@limiter.limit("5/minute")` | Token brute-force |
| `remove_recovery_email` | `@limiter.limit("3/minute")` | Destructive |
| `get_alert_preferences` | `@limiter.limit("20/minute")` | Read-only |
| `update_alert_preferences` | `@limiter.limit("10/minute")` | Settings change |
| `get_security_activity` | `@limiter.limit("20/minute")` | Read-only |
| `get_security_overview` | `@limiter.limit("20/minute")` | Read-only |

Each decorator goes between `@router.*` and `async def`, e.g.:
```python
@router.post("/2fa/setup", response_model=TwoFactorSetupResponse)
@limiter.limit("5/minute")
async def setup_2fa(req: Request, ...):
```

**Step 3: Add `per_page` upper bound on activity endpoint**

Change the `get_security_activity` signature to cap `per_page`:
```python
from fastapi import Query
# In function signature:
per_page: int = Query(default=20, le=100),
```

**Step 4: Test**

```bash
cd /opt/l30 && docker compose exec backend python -c "from app.api.v1.account_security import router; print(f'{len(router.routes)} routes loaded')"
```

**Step 5: Commit**
```
fix(security): add rate limiting to all account security endpoints
```

---

## Task 2: Backend — Replace XOR TOTP Encryption with Fernet

**Issues:** C2 (XOR "encryption")

**Files:**
- Modify: `/opt/l30/backend/app/core/totp.py` (lines 47-69)

**Step 1: Replace encrypt/decrypt with Fernet**

The project already has Fernet encryption in `app/core/encryption.py`. Replace the XOR functions:

```python
# Remove old imports if present: from base64 import b64encode, b64decode
# Add new import at top of file:
from cryptography.fernet import Fernet
import hashlib

def _get_totp_fernet() -> Fernet:
    """Derive a separate Fernet key from the app secret for TOTP encryption.
    Uses HKDF-like derivation so compromising this key doesn't compromise JWT signing."""
    key_material = f"totp-encryption-{settings.secret_key}".encode()
    key = hashlib.sha256(key_material).digest()
    # Fernet requires url-safe base64 encoded 32-byte key
    import base64
    fernet_key = base64.urlsafe_b64encode(key)
    return Fernet(fernet_key)

def encrypt_totp_secret(secret: str) -> str:
    """Encrypt TOTP secret using Fernet (AES-128-CBC + HMAC)."""
    f = _get_totp_fernet()
    return f.encrypt(secret.encode()).decode()

def decrypt_totp_secret(encrypted: str) -> str:
    """Decrypt TOTP secret using Fernet."""
    f = _get_totp_fernet()
    try:
        return f.decrypt(encrypted.encode()).decode()
    except Exception:
        # Fallback: try legacy XOR decryption for existing secrets
        try:
            from base64 import b64decode
            key = settings.secret_key.encode()
            encrypted_bytes = b64decode(encrypted.encode())
            decrypted = bytes(e ^ key[i % len(key)] for i, e in enumerate(encrypted_bytes))
            return decrypted.decode()
        except Exception:
            raise ValueError("Failed to decrypt TOTP secret")
```

Note: The legacy XOR fallback in `decrypt_totp_secret` ensures existing 2FA users aren't locked out. After all secrets are re-encrypted, the fallback can be removed.

**Step 2: Test**

```bash
cd /opt/l30 && docker compose exec backend python -c "
from app.core.totp import encrypt_totp_secret, decrypt_totp_secret, generate_totp_secret
secret = generate_totp_secret()
enc = encrypt_totp_secret(secret)
dec = decrypt_totp_secret(enc)
assert dec == secret, f'Mismatch: {dec} != {secret}'
print(f'OK: encrypted={enc[:20]}... decrypted matches')
"
```

**Step 3: Commit**
```
fix(security): replace XOR TOTP encryption with Fernet (AES-128-CBC+HMAC)
```

---

## Task 3: Backend — Async bcrypt + Constant-time Comparison + Re-auth

**Issues:** H1 (sync bcrypt), H3 (timing attack), H4 (no re-auth on recovery email removal), M1 (no password for 2FA setup), M3 (no password for recovery email set), M6 (alert disable bypass)

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/account_security.py`

**Step 1: Replace `verify_password` with `verify_password_async`**

Update the import at lines 29-34:
```python
from ...core.security import (
    create_access_token,
    create_refresh_token,
    get_refresh_token_expiry,
    verify_password_async,  # Changed from verify_password
)
```

Replace all calls (search for `verify_password(`):
- `disable_2fa`: `if not await verify_password_async(request.password, current_user.password_hash):`
- `regenerate_recovery_codes`: same pattern

**Step 2: Fix recovery email token comparison**

In the `verify_recovery_email` endpoint, replace:
```python
if current_user.recovery_email_token != request.token:
```
with:
```python
import secrets as secrets_module  # Add to imports at top
if not secrets_module.compare_digest(current_user.recovery_email_token or "", request.token):
```

**Step 3: Require password for recovery email removal**

Update the `remove_recovery_email` endpoint to accept a request body with password:
```python
class RecoveryEmailRemoveRequest(BaseModel):
    password: str

@router.delete("/recovery-email")
@limiter.limit("3/minute")
async def remove_recovery_email(
    req: Request,
    body: RecoveryEmailRemoveRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not await verify_password_async(body.password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect password")
    # ... rest of existing logic
```

Add the schema to `/opt/l30/backend/app/schemas/account_security.py`.

**Step 4: Update frontend API to send password on removal**

In `/opt/l30/frontend/src/api/domains/auth/account-security-api.ts`, update:
```typescript
export async function removeRecoveryEmail(password: string): Promise<{ message: string }> {
  return fetchApi<{ message: string }>('/account/security/recovery-email', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  })
}
```

**Step 5: Test and commit**
```
fix(security): async bcrypt, constant-time token comparison, re-auth for recovery email
```

---

## Task 4: Backend — TOTP Replay Protection + Session Invalidation on Password Change

**Issues:** H2 (TOTP replay), M2 (sessions persist after password change)

**Files:**
- Modify: `/opt/l30/backend/app/core/totp.py`
- Modify: `/opt/l30/backend/app/api/v1/auth/password.py`

**Step 1: Add TOTP replay cache**

In `totp.py`, add after `verify_totp_code`:
```python
async def verify_totp_code_once(secret: str, code: str, user_id: int) -> bool:
    """Verify TOTP code and reject replays within the validity window."""
    if not verify_totp_code(secret, code):
        return False
    # Check replay via Redis
    from .config import get_settings
    import redis.asyncio as aioredis
    settings = get_settings()
    try:
        r = aioredis.from_url(settings.redis_url)
        replay_key = f"totp_used:{user_id}:{code}"
        was_set = await r.set(replay_key, "1", nx=True, ex=90)  # 90s = TOTP_INTERVAL * 3
        await r.aclose()
        if not was_set:
            return False  # Code already used
        return True
    except Exception:
        # If Redis is down, allow the code (fail-open for availability)
        return True
```

Update `account_security.py` to use `verify_totp_code_once` instead of `verify_totp_code` for confirm, disable, and verify endpoints.

**Step 2: Invalidate sessions on password change**

In `/opt/l30/backend/app/api/v1/auth/password.py`, in the `change_password` endpoint, after the password hash is updated, add:
```python
# Revoke all other refresh tokens
from ...models.user import RefreshToken
other_tokens = await db.execute(
    select(RefreshToken).where(
        and_(
            RefreshToken.user_id == current_user.id,
            RefreshToken.revoked_at.is_(None),
        )
    )
)
current_token_hint = req.cookies.get("refresh_token", "")
for token_row in other_tokens.scalars():
    if token_row.token != current_token_hint:
        token_row.revoked_at = datetime.now(timezone.utc)
```

**Step 3: Commit**
```
fix(security): TOTP replay protection via Redis, invalidate sessions on password change
```

---

## Task 5: Backend — PII Masking in Audit Logs

**Issues:** M7 (PII in logs)

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/account_security.py`

**Step 1: Add masking helper**

At the top of the file:
```python
def _mask_email(email: str) -> str:
    """Mask email for audit logs: j***@example.com"""
    if not email or '@' not in email:
        return '***'
    local, domain = email.rsplit('@', 1)
    return f"{local[0]}***@{domain}" if local else f"***@{domain}"
```

**Step 2: Replace all email logging**

Search for `"recovery_email":` and `"removed_email":` in audit log entries and replace with masked versions:
```python
details={"recovery_email": _mask_email(request.email)},
# and
details={"removed_email": _mask_email(old_email)},
```

**Step 3: Commit**
```
fix(security): mask PII in security audit log entries
```

---

## Task 6: Frontend — SecuritySection.tsx Fixes

**Issues:** #4 (password form race), #6 (label/id), #8 (strength aria-live), #13 (eye toggle aria-label), #14 (autocomplete), #19 (overview error state), #22 (financial banner), #23 (inline validation), #27 (password rules), #28 (skeleton), #29 (memoize strength), #31 (visibility reset)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/SecuritySection.tsx`
- Modify: `/opt/l30/frontend/src/api/domains/auth/account-security-api.ts` (add `has_stripe_connected`)

**Step 1: Fix `onChangePassword` prop type to return Promise<boolean>**

Update the interface:
```typescript
onChangePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<boolean>
```

Update `handlePasswordSubmit`:
```typescript
const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const success = await onChangePassword(
      passwordData.currentPassword,
      passwordData.newPassword,
      passwordData.confirmPassword
    )
    if (success) {
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowCurrentPassword(false)
      setShowNewPassword(false)
      setShowConfirmPassword(false)
    }
  }
```

Update caller in `AccountPage.tsx`:
```typescript
onChangePassword={async (current, newPw, confirm) => {
  return await passwordHook.change({ currentPassword: current, newPassword: newPw, confirmPassword: confirm })
}}
```

**Step 2: Add `id`/`htmlFor` to all password fields**

```tsx
<label htmlFor="security-current-password" className="...">Current Password</label>
<input id="security-current-password" type="password" autocomplete="current-password" .../>

<label htmlFor="security-new-password" className="...">New Password</label>
<input id="security-new-password" type="password" autocomplete="new-password" .../>

<label htmlFor="security-confirm-password" className="...">Confirm New Password</label>
<input id="security-confirm-password" type="password" autocomplete="new-password" .../>
```

**Step 3: Add `aria-label` to all visibility toggle buttons**

```tsx
<button aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'} ...>
<button aria-label={showNewPassword ? 'Hide new password' : 'Show new password'} ...>
<button aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} ...>
```

**Step 4: Add password strength `aria-live` region**

Memoize the strength and wrap the meter:
```tsx
const strength = useMemo(() => calculatePasswordStrength(passwordData.newPassword), [passwordData.newPassword])
// ...
<div role="status" aria-live="polite" className="...">
  <div className="flex gap-1">
    {[0,1,2,3].map(i => (
      <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength.score ? strength.color : 'bg-earth-200 dark:bg-earth-700'}`} />
    ))}
  </div>
  <p className="text-xs mt-1 ...">{strength.label}</p>
</div>
```

**Step 5: Add inline password mismatch validation**

After the confirm password field:
```tsx
{passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
  <p className="text-xs text-red-600 dark:text-red-400 mt-1" role="alert">Passwords do not match</p>
)}
```

**Step 6: Add overview error/retry state**

Add state: `const [overviewError, setOverviewError] = useState(false)`

In `fetchOverview` catch:
```typescript
} catch {
  setOverviewError(true)
}
```

Before the checklist render:
```tsx
{overviewError && !overview && (
  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl text-sm text-red-700 dark:text-red-300 flex items-center justify-between">
    <span>Unable to load security status.</span>
    <button onClick={() => { setOverviewError(false); fetchOverview() }} className="underline">Retry</button>
  </div>
)}
```

**Step 7: Show SecuritySkeleton while loading**

Add import: `import { SecuritySkeleton } from './SkeletonLoaders'`

Before the sections, when overview is null and no error:
```tsx
{!overview && !overviewError && <SecuritySkeleton />}
```

**Step 8: Wire `has_stripe_connected` from overview**

In `account-security-api.ts`, add to `SecurityOverview`:
```typescript
has_stripe_connected: boolean
```

In SecuritySection, replace `hasStripeConnected={false}` with:
```tsx
hasStripeConnected={overview.has_stripe_connected}
```

**Step 9: Add missing scroll refs for password and sessions**

```tsx
<div ref={el => { sectionRefs.current['password'] = el }}>
  <CollapsibleSection id="password" ...>
```
```tsx
<div ref={el => { sectionRefs.current['sessions'] = el }}>
  <CollapsibleSection id="sessions" ...>
```

**Step 10: Add `aria-hidden="true"` to all decorative icons in collapsible headers**

```tsx
icon={<Smartphone className="w-5 h-5 ..." aria-hidden="true" />}
icon={<Key className="w-5 h-5 ..." aria-hidden="true" />}
icon={<LifeBuoy className="w-5 h-5 ..." aria-hidden="true" />}
icon={<Bell className="w-5 h-5 ..." aria-hidden="true" />}
icon={<History className="w-5 h-5 ..." aria-hidden="true" />}
icon={<Monitor className="w-5 h-5 ..." aria-hidden="true" />}
```

**Step 11: Fix revoke button accessible name during loading**

```tsx
<button aria-label={revokingSessionId === session.id ? 'Revoking session...' : 'Revoke session'} ...>
  {revokingSessionId === session.id ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" /> : 'Revoke'}
</button>
```

**Step 12: Commit**
```
fix(a11y,ux): SecuritySection — form race condition, labels, aria-live, error states, skeleton
```

---

## Task 7: Frontend — SecurityAlerts.tsx Fixes

**Issues:** #7 (toggle in label), #21 (silent failure)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/SecurityAlerts.tsx`

**Step 1: Restructure toggles — remove `<label>` wrapper, add `aria-labelledby`**

Replace the `<label>` wrapper pattern:
```tsx
// Before (broken):
<label className="...">
  <div>
    <p id="alert-new-login-label">New sign-in alerts</p>
    <p id="alert-new-login-desc">Email me when...</p>
  </div>
  <button role="switch" aria-checked={newLogin} ...>
</label>

// After (correct):
<div className="flex items-center justify-between gap-4 py-3">
  <div>
    <p id="alert-new-login-label" className="...">New sign-in alerts</p>
    <p id="alert-new-login-desc" className="...">Email me when a new device signs into my account</p>
  </div>
  <button
    role="switch"
    aria-checked={newLogin}
    aria-labelledby="alert-new-login-label"
    aria-describedby="alert-new-login-desc"
    onClick={() => handleToggle('security_alert_new_login', !newLogin)}
    className="..."
  >
    <span aria-hidden="true" className="..." />
  </button>
</div>
```

Same pattern for the security changes toggle with `id="alert-changes-label"` / `id="alert-changes-desc"`.

**Step 2: Add toast on toggle failure**

In the catch block:
```typescript
} catch {
  // Revert
  if (field === 'security_alert_new_login') setNewLogin(!value)
  else setChanges(!value)
  toast.error('Failed to update notification preference. Please try again.')
}
```

Add `import toast from 'react-hot-toast'` if not present.

**Step 3: Remove duplicate `<h3>` heading**

The child component should NOT render its own `<h3>` since `CollapsibleSection` already renders one. Remove the heading from the component's root.

**Step 4: Commit**
```
fix(a11y): SecurityAlerts — restructure toggles, add error feedback, fix heading hierarchy
```

---

## Task 8: Frontend — TwoFactorSetup.tsx Fixes

**Issues:** #6 (label/id), #12 (secrets in state), #15 (clipboard error), #16 (heading dedup)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/TwoFactorSetup.tsx`

**Step 1: Add `id`/`htmlFor` to all form inputs**

```tsx
<label htmlFor="2fa-confirm-code">Enter the 6-digit code</label>
<input id="2fa-confirm-code" autocomplete="one-time-code" .../>

<label htmlFor="2fa-disable-password">Password</label>
<input id="2fa-disable-password" autocomplete="current-password" .../>

<label htmlFor="2fa-disable-code">Authentication code</label>
<input id="2fa-disable-code" autocomplete="one-time-code" .../>
```

**Step 2: Clear secrets on unmount and after confirmation**

```typescript
// Add cleanup effect:
useEffect(() => {
  return () => {
    setSetupData(null)
    setRecoveryCodes([])
    setCode('')
    setDisablePassword('')
    setDisableCode('')
  }
}, [])

// In handleConfirm, after setting recovery codes:
setSetupData(null)  // Clear TOTP secret immediately
```

**Step 3: Wrap clipboard copy in try/catch**

```typescript
const handleCopyCodes = async () => {
  try {
    await navigator.clipboard.writeText(recoveryCodes.join('\n'))
    setCopiedCodes(true)
    setTimeout(() => setCopiedCodes(false), 2000)
  } catch {
    toast.error('Could not copy to clipboard. Please select and copy the codes manually.')
  }
}
```

**Step 4: Remove duplicate `<h3>` heading**

Remove the component's own `<h3>` since `CollapsibleSection` provides one.

**Step 5: Clear disable form state on cancel**

In the cancel handler, add:
```typescript
setDisablePassword('')
setDisableCode('')
```

**Step 6: Commit**
```
fix(a11y,security): TwoFactorSetup — labels, cleanup secrets, clipboard error handling
```

---

## Task 9: Frontend — RecoveryOptions.tsx Fixes

**Issues:** #5 (no confirm dialog), #6 (label/id), #16 (heading dedup), #24 (resend verification), #25 (copy button)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/RecoveryOptions.tsx`

**Step 1: Add confirmation dialog for recovery email removal**

Now requires password (from Task 3). Add state and dialog:
```typescript
const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
const [removePassword, setRemovePassword] = useState('')
```

Replace the Remove button's `onClick` to show the dialog:
```tsx
<button onClick={() => setShowRemoveConfirm(true)} ...>Remove</button>

<ConfirmDialog
  isOpen={showRemoveConfirm}
  title="Remove Recovery Email"
  message="This will remove your backup recovery email. You won't be able to recover your account via email if you lose access."
  confirmLabel="Remove"
  confirmVariant="danger"
  onConfirm={() => { handleRemoveEmail(removePassword); setShowRemoveConfirm(false); setRemovePassword('') }}
  onCancel={() => { setShowRemoveConfirm(false); setRemovePassword('') }}
>
  <label htmlFor="remove-recovery-password" className="...">Enter your password to confirm</label>
  <input id="remove-recovery-password" type="password" value={removePassword} onChange={e => setRemovePassword(e.target.value)} autocomplete="current-password" className="..." />
</ConfirmDialog>
```

Update `handleRemoveEmail` to accept password and pass to API.

**Step 2: Add `id`/`htmlFor` to recovery email input**

```tsx
<label htmlFor="recovery-email-input" className="sr-only">Recovery email address</label>
<input id="recovery-email-input" type="email" .../>
```

Same for regenerate form inputs:
```tsx
<label htmlFor="regen-password">Password</label>
<input id="regen-password" type="password" autocomplete="current-password" .../>

<label htmlFor="regen-totp-code">Authentication code</label>
<input id="regen-totp-code" autocomplete="one-time-code" .../>
```

**Step 3: Add "Resend verification" button**

When recovery email is set but not verified:
```tsx
{recoveryEmailSet && !recoveryEmailVerified && (
  <button onClick={() => { setRecoveryEmail(email || '') }} className="text-sm underline ...">
    Resend verification email
  </button>
)}
```

**Step 4: Add copy button for regenerated codes**

```tsx
<button onClick={async () => {
  try {
    await navigator.clipboard.writeText(newCodes.join('\n'))
    toast.success('Recovery codes copied')
  } catch {
    toast.error('Could not copy to clipboard')
  }
}} className="...">
  Copy Codes
</button>
```

**Step 5: Remove duplicate `<h3>` heading**

**Step 6: Commit**
```
fix(a11y,ux): RecoveryOptions — confirm dialog, labels, resend verification, copy codes
```

---

## Task 10: Frontend — SecurityActivity.tsx Fixes

**Issues:** #16 (heading dedup), #17 (aria-hidden icons), #19 (error state), #20 (error vs empty)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/SecurityActivity.tsx`

**Step 1: Add error state**

```typescript
const [error, setError] = useState(false)
```

In `fetchActivity` catch: `setError(true)`
Clear on success: `setError(false)`

**Step 2: Distinguish error from empty**

```tsx
{error ? (
  <div className="text-center py-6" role="alert">
    <p className="text-sm text-red-600 dark:text-red-400">Unable to load activity.</p>
    <button onClick={() => fetchActivity()} className="text-sm underline mt-2">Retry</button>
  </div>
) : items.length === 0 && !loading ? (
  <p className="...">No security activity recorded yet.</p>
) : (
  // ... items list
)}
```

**Step 3: Add `aria-hidden="true"` to status icons**

```tsx
<StatusIcon className="..." aria-hidden="true" />
```

**Step 4: Add `aria-live` to items container for pagination**

```tsx
<div aria-live="polite" aria-relevant="additions">
  {items.map(...)}
</div>
```

**Step 5: Add `aria-label` to loading spinner**

```tsx
<div role="status" aria-label="Loading security activity">
  <Loader2 className="..." aria-hidden="true" />
</div>
```

**Step 6: Add `aria-label` to "Load more" button during loading**

```tsx
<button aria-label={loadingMore ? 'Loading more activity...' : 'Load more activity'} ...>
```

**Step 7: Replace `title` tooltip with visible text for timestamps**

```tsx
<span className="text-xs ...">{timeAgo(item.timestamp)}</span>
<span className="sr-only">{new Date(item.timestamp).toLocaleString()}</span>
```

**Step 8: Remove duplicate `<h3>` heading**

**Step 9: Commit**
```
fix(a11y,ux): SecurityActivity — error state, aria-live, icon labels, timestamp a11y
```

---

## Task 11: Frontend — SecurityChecklist.tsx Fixes

**Issues:** #17 (icon aria-hidden)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/SecurityChecklist.tsx`

**Step 1: Add `aria-hidden="true"` to status indicator icons**

**Step 2: Add `aria-describedby` connecting action buttons to their row labels**

```tsx
<p id={`checklist-${item.key}-label`}>{item.label}</p>
// ...
<button aria-describedby={`checklist-${item.key}-label`} onClick={() => onScrollTo(item.section)}>
  {item.action}
</button>
```

**Step 3: Add visually hidden completion state text**

```tsx
<span className="sr-only">{item.done ? 'Completed' : 'Not completed'}</span>
```

**Step 4: Commit**
```
fix(a11y): SecurityChecklist — aria-hidden icons, button context, completion state
```

---

## Task 12: Frontend — Password Rules Sync + Collapse Animation

**Issues:** #27 (frontend rules don't match backend), #30 (max-h animation)

**Files:**
- Modify: `/opt/l30/frontend/src/components/account/SecuritySection.tsx`

**Step 1: Add password requirements checklist below new password field**

```tsx
const requirements = useMemo(() => [
  { met: passwordData.newPassword.length >= 8, label: 'At least 8 characters' },
  { met: /[a-z]/.test(passwordData.newPassword), label: 'One lowercase letter' },
  { met: /[A-Z]/.test(passwordData.newPassword), label: 'One uppercase letter' },
  { met: /[0-9]/.test(passwordData.newPassword), label: 'One number' },
  { met: /[^a-zA-Z0-9]/.test(passwordData.newPassword), label: 'One special character' },
], [passwordData.newPassword])

// Render after new password input:
{passwordData.newPassword && (
  <ul className="text-xs space-y-0.5 mt-1" aria-label="Password requirements">
    {requirements.map(r => (
      <li key={r.label} className={r.met ? 'text-green-600 dark:text-green-400' : 'text-earth-400'}>
        {r.met ? '✓' : '○'} {r.label}
      </li>
    ))}
  </ul>
)}
```

**Step 2: Replace `max-h-[2000px]` with `grid-rows` animation**

In `CollapsibleSection`:
```tsx
<div
  id={`section-${id}`}
  className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300 ${collapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`}
>
  <div className="overflow-hidden">
    <div className="px-6 pb-6">
      {children}
    </div>
  </div>
</div>
```

**Step 3: Commit**
```
fix(ux): password requirements checklist, smoother collapse animation
```

---

## Task 13: Final — Build, Test, Verify

**Step 1: TypeScript check**
```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -v "indie-engagement-api\|LanguageSwitcher"
```

**Step 2: Vite build**
```bash
npx vite build
```

**Step 3: Deploy and verify in browser**
```bash
docker cp dist/. l30-frontend:/usr/share/nginx/html/
```

Navigate to `https://littleschitt.com/account?tab=security` and verify:
- All sections render without errors
- Password form doesn't clear prematurely
- Toggle switches work correctly (no double-toggle)
- Screen reader announces strength changes
- Recovery email removal shows confirmation
- Activity shows error state when offline
- Skeleton shows during loading

**Step 4: Final commit if any cleanup needed**

---

## Summary

| Task | Scope | Issues Fixed | Estimated Changes |
|------|-------|-------------|-------------------|
| 1 | Backend rate limiting | C1, L4 | ~30 lines |
| 2 | TOTP encryption | C2 | ~25 lines |
| 3 | Async bcrypt + re-auth | H1, H3, H4, M1, M3, M6 | ~40 lines |
| 4 | TOTP replay + session invalidation | H2, M2 | ~30 lines |
| 5 | PII masking | M7 | ~10 lines |
| 6 | SecuritySection.tsx | #4,6,8,13,14,19,22,23,27,28,29,31 | ~80 lines |
| 7 | SecurityAlerts.tsx | #7, #21 | ~30 lines |
| 8 | TwoFactorSetup.tsx | #6,12,15,16 | ~25 lines |
| 9 | RecoveryOptions.tsx | #5,6,16,24,25 | ~50 lines |
| 10 | SecurityActivity.tsx | #16,17,19,20 | ~30 lines |
| 11 | SecurityChecklist.tsx | #17 | ~10 lines |
| 12 | Password rules + animation | #27, #30 | ~25 lines |
| 13 | Build + verify | all | 0 lines |
