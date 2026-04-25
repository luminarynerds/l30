# Account Security Enhancement Design

**Date:** 2026-03-13
**Scope:** Account > Security section overhaul + login page update
**Status:** Approved (brainstorm complete)

---

## Overview

Enhance the Account Security section from its current 3 features (password change, 2FA placeholder, sessions) to a comprehensive 7-section security hub. Add working TOTP two-factor authentication, login activity history, email security alerts, account recovery options, and neurodivergent-aware UX improvements. Update the login page to communicate 2FA protection.

---

## 1. Two-Factor Authentication (TOTP)

### User Flow
1. User navigates to Account > Security > Two-Factor Authentication
2. Clicks "Enable 2FA" — backend generates TOTP secret
3. QR code displayed (otpauth:// URI) for scanning with Google Authenticator / Authy
4. User enters 6-digit code to confirm setup
5. 8 one-time recovery codes displayed — user prompted to save/print
6. 2FA is now active

### Login Flow Change
1. User enters email + password (or card + PIN)
2. Password correct + 2FA enabled → backend returns a `2fa_pending` token (5-min TTL, stored in Redis)
3. Frontend shows 2FA code entry screen
4. User enters TOTP code (or recovery code) + pending token
5. Backend verifies → issues real access + refresh tokens
6. Recovery codes are single-use — burned after use

### Rate Limiting
- Max 5 TOTP code attempts per pending token
- After 5 failures, pending token is invalidated — user must re-enter password
- Prevents brute-forcing the 6-digit code (~1M combinations)

### Enforcement Policy
- **Patrons:** Optional (toggle on/off)
- **Staff:** Optional (encouraged)
- **Admin, Super Admin, Director:** Required — prompted to set up on login if not enabled, cannot dismiss after 3 logins
- **Indie authors with Stripe Connect linked:** Strong nudge — persistent banner in Account > Security: "Your account has financial data linked. We strongly recommend enabling two-factor authentication." Dismissable but reappears monthly.

### Trusted Device Option
- Checkbox on 2FA prompt: "Don't ask again on this device for 30 days"
- Stores a signed cookie + entry in `known_devices` table with `trusted_until` field
- Reduces friction for daily patron logins from home devices
- Revoking all sessions also clears all trusted devices

### Database Changes (User model)
```
totp_secret        — TEXT, AES-256 encrypted using app secret key (nullable)
totp_enabled       — BOOLEAN, default false
totp_confirmed_at  — TIMESTAMP (nullable, set on first successful code entry)
recovery_codes     — JSONB, array of bcrypt-hashed one-time codes (nullable)
```

### Backend Endpoints
```
POST /api/v1/account/2fa/setup    → generates secret, returns QR URI + secret string
POST /api/v1/account/2fa/confirm  → verifies first TOTP code, activates 2FA, returns recovery codes
POST /api/v1/account/2fa/disable  → requires current password + TOTP code to disable
POST /api/v1/account/2fa/verify   → verifies TOTP code during login (consumes pending token)
POST /api/v1/account/2fa/recovery → verifies recovery code during login (burns the code)
POST /api/v1/account/recovery-codes/regenerate → invalidates old codes, returns 8 new ones
```

### Graceful Degradation
- 2FA pending tokens stored in Redis with DB fallback
- Follows existing circuit breaker pattern (5-min LRU cache when Redis is down)
- If Redis is down during 2FA verify, falls back to in-memory pending token cache

---

## 2. Login Activity / History

### What Users See
A "Recent Activity" card in Account > Security showing the last 20 security-relevant events:
- Login (success / failed / blocked)
- Password changed / reset
- 2FA enabled / disabled
- Session revoked
- Recovery codes used / regenerated

Each entry displays:
- Action type (icon + label)
- Timestamp (relative with full date on hover)
- IP address
- Device/browser (parsed from User-Agent into human-readable, e.g., "Chrome on Windows")
- Status indicator (green = success, red = failed/blocked, amber = security change)

### Data Source
Queries existing `audit_logs` table filtered to current user's security-relevant actions. No new table needed.

### New Audit Action Types
```
2FA_ENABLED
2FA_DISABLED
2FA_VERIFY_SUCCESS
2FA_VERIFY_FAILED
RECOVERY_CODE_USED
RECOVERY_CODES_REGENERATED
RECOVERY_EMAIL_ADDED
RECOVERY_EMAIL_VERIFIED
SECURITY_ALERT_SENT
```

### Backend Endpoint
```
GET /api/v1/account/security-activity?page=1&per_page=20
```
- Patron can only see their own logs
- User-Agent parsed server-side into friendly device names (lightweight UA parser)
- Returns paginated list sorted by created_at DESC

### Frontend
- Collapsible card below Active Sessions
- "Show more" loads next 20
- Respects colorblind mode (text labels + icons, not color alone)

---

## 3. Security Alerts / Notifications

### Email Triggers
- New login from unrecognized device/IP
- 3+ consecutive failed login attempts
- Password changed
- 2FA enabled or disabled
- Session revoked
- Recovery code used (with count remaining)

### Unrecognized Device Detection
- Hash of (User-Agent + IP /24 subnet) per user
- First login from new combo → email alert
- Known combos stored in `known_devices` table

### New Table: `known_devices`
```
id              — SERIAL PRIMARY KEY
user_id         — FK to users
device_hash     — VARCHAR(64), SHA-256 of (UA + IP subnet)
friendly_name   — VARCHAR(255), parsed UA string (e.g., "Chrome on Windows")
ip_address      — VARCHAR(45)
first_seen_at   — TIMESTAMP
last_seen_at    — TIMESTAMP
trusted_until   — TIMESTAMP (nullable, for "don't ask for 2FA" feature)
```
Index on (user_id, device_hash) for fast lookups on login.

### User Controls (in Account > Security)
- Toggle: "Email me about new sign-ins" (default: ON)
- Toggle: "Email me about security changes" (default: ON)
- Respects existing `notice_preference` — if user opted out of all email, these stay off

### Email Templates (SendGrid)
```
security_alert_new_login       — "New sign-in to your account from {device} ({ip})"
security_alert_failed_attempts — "Multiple failed login attempts on your account"
security_alert_change          — "Security change on your account: {action}"
```

---

## 4. Account Recovery Options

### Recovery Codes (tied to 2FA)
- 8 one-time codes generated when 2FA is enabled
- Shown once — user prompted to save or print
- Each code bcrypt-hashed in DB, single-use
- Can regenerate from Account > Security (invalidates old codes, requires password + TOTP)
- **Count indicator:** "5 of 8 recovery codes remaining" shown in Security section
- Gentle prompt to regenerate when 2 or fewer remain

### Backup / Recovery Email
- New optional field on User model: `recovery_email`
- Must be different from primary email
- Verified via confirmation link before becoming active
- Used for:
  - Password reset if primary email is compromised
  - Security alert copies (new login, 2FA changes)

### Database Changes (User model)
```
recovery_email           — VARCHAR(254), nullable
recovery_email_verified  — BOOLEAN, default false
recovery_email_token     — VARCHAR(255), nullable
recovery_email_token_exp — TIMESTAMP, nullable
```

### Backend Endpoints
```
POST /api/v1/account/recovery-email         → set recovery email, send verification
POST /api/v1/account/recovery-email/verify   → verify token from email link
DELETE /api/v1/account/recovery-email        → remove recovery email
```

### Recovery Flow (when locked out)
1. Forgot password → reset link to primary email (existing)
2. Primary email compromised → reset link to recovery email
3. 2FA device lost → use recovery code at 2FA prompt
4. Everything lost → contact library staff for in-person identity verification and manual reset (existing admin capability)

### No Security Questions
Security questions are weak and create false confidence. Recovery codes + backup email is stronger and simpler.

---

## 5. Visual / UX Improvements

### Security Checklist Banner (top of section)
- Calm, encouraging tone: "Here are some ways to protect your account"
- No numerical score — no red/amber anxiety colors
- Quick action chips for what's available: "Enable 2FA", "Add recovery email"
- Updates dynamically as users improve their security
- Hidden in Essentials Mode

### Card Layout
- Each section: consistent header with icon + title + status badge (active/not set up/action needed)
- Subtle left border: green = active, amber = available, uses texture fallback for colorblind modes
- Collapsible sections, default collapsed except ones needing attention

### Section Order (top to bottom)
1. Security Checklist (new)
2. Two-Factor Authentication (promoted — most impactful action)
3. Change Password (existing, polished)
4. Recovery Options (new)
5. Security Alerts (new)
6. Recent Activity (new)
7. Active Sessions (existing, reference info)

### Essentials Mode
Only shows: Change Password, Two-Factor Authentication, Active Sessions

### Mobile
Cards stack cleanly, checklist collapses to compact shield + list

---

## 6. Neurodivergent Adaptations

### Anxiety Reduction
- No "security score" — replaced with neutral "Security Checklist"
- Encouraging language: "2FA is active" not "WARNING: 2FA not enabled"
- Respects `anxiety.hideDeadlines` and `anxiety.calmAvailability` settings
- Recovery code low-count prompt is gentle, not alarming

### Cognitive Load
- 7 sections managed via collapsible cards + Essentials Mode (shows only 3)
- One action per expanded section — don't show everything at once
- Respects `processing.plainLanguage` setting

### Plain Language Swaps
| Default                        | Plain Language Mode           |
|--------------------------------|-------------------------------|
| Two-Factor Authentication      | Extra login security (2FA)    |
| Recovery codes                 | Backup login codes            |
| Revoke session                 | Sign out this device          |
| Security activity              | Recent logins                 |
| Unrecognized device            | New device                    |
| Authentication required        | Please confirm it's you       |

### Focus
- Respects `focus.distractionFree` — hides decorative status badges and icons
- Single focused action per section when expanded

### Sensory
- Muted color palette when `sensory.mutedColors` is active — no bright red/green
- Left-border indicators use texture/pattern fallback for colorblind modes
- All animations respect `sensory.reducedMotion` / `prefers-reduced-motion`

---

## 7. Login Page Update

### Change
Add a subtle security trust line below the login form card, above the existing "Need help?" footer.

### Content
Shield icon + "Your account is protected with encryption and two-factor authentication." + link to /privacy

### Implementation
- Small text (`text-sm`), not a banner — quiet reassurance
- Uses Shield icon from lucide-react
- i18n key: `auth.securityNotice`
- Plain language mode: "Your account is protected with extra login security"
- Links to privacy page for details

---

## 8. Cross-Cutting Concerns

### i18n
All new strings go through `t()` from day one. New translation keys:
- `account.security.*` namespace for all section labels and descriptions
- `account.2fa.*` namespace for 2FA setup flow
- `auth.securityNotice` for login page
- `email.security.*` for email template strings

### Graceful Degradation (Redis)
- 2FA pending tokens: Redis primary, in-memory LRU fallback (matches existing circuit breaker)
- Known device lookups: Redis cache with DB fallback
- Rate limiting on 2FA: Redis-backed (existing slowapi pattern)

### Dependencies
- `pyotp` — TOTP generation/verification (Python, well-maintained)
- `qrcode` — QR code generation for TOTP URI (Python)
- Lightweight UA parser for friendly device names (server-side)
- No new frontend dependencies expected (lucide icons already available)

### Migration Strategy
- All new DB fields are nullable with defaults — no breaking migration
- Existing users unaffected until they opt in
- Admin 2FA requirement enforced via soft prompt (not hard block) for first 30 days after deploy, then hard requirement

---

## File Impact Summary

### Backend (new/modified)
- `app/models/user.py` — new fields on User model
- `app/models/known_device.py` — new model
- `app/models/audit_log.py` — new action enum values
- `app/api/v1/account_security.py` — new router (2FA, recovery, activity, alerts)
- `app/core/security.py` — TOTP helpers, pending token logic
- `app/core/email.py` — new security alert templates
- `app/api/v1/auth.py` — 2FA step in login flow
- `app/schemas/account_security.py` — new Pydantic schemas
- `migrations/` — new Alembic migration for DB changes

### Frontend (new/modified)
- `src/components/account/SecuritySection.tsx` — major overhaul (7 sections)
- `src/components/account/TwoFactorSetup.tsx` — new component (QR flow)
- `src/components/account/RecoveryOptions.tsx` — new component
- `src/components/account/SecurityAlerts.tsx` — new component
- `src/components/account/SecurityActivity.tsx` — new component
- `src/components/account/SecurityChecklist.tsx` — new component
- `src/pages/LoginPage.tsx` — add security trust line
- `src/pages/TwoFactorVerifyPage.tsx` — new page (2FA prompt during login)
- `src/api/api.ts` — new API functions
- `src/i18n/locales/*.json` — new translation keys
