<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Patron Lockout — Diagnosis and Resolution

## Who this is for

- **Circulation / front-desk staff:** Section 1 ("Quick action") covers the 90% case — a patron at the desk who can't log in, can't check out, or whose card is being rejected. Section 1 uses the staff UI, no terminal or SQL.
- **Library admins / managers / ops:** Section 2 ("Full procedure") adds the underlying fields, the API fallbacks for when the UI is down, and the escalation paths. Read Section 1 first for the common cases.

Use this runbook when a patron cannot log in, cannot place holds, or their card is being rejected at the desk.

Estimated time: 2-5 minutes per patron for routine unlocks.

---

## 1. Quick action (front-desk staff)

### 1.1 Confirm who's at the desk

Before any unlock, lift, or password reset: **confirm the person at the desk is the account holder.** Photo ID matching the name on the account, or two knowledge-based answers (date of birth, address, last checkout, card number). Account-takeover attempts often start at the desk with a lockout story. Do not skip this step even for patrons you recognize.

### 1.2 Find the patron

Go to **Staff > Patrons** (`/staff/patrons`). Search by card barcode, name, email, or phone. Open the patron's profile.

If you cannot find them, jump to 1.6 ("patron not registered").

### 1.3 Read the status panel — three things to look at, in order

#### A. Card status (top of profile)

| Status badge | What it means | What you do |
|---|---|---|
| **Active** | Card is good | Move to B |
| **Expired** | `card_expires_at` is in the past | Renew the card on the patron profile. Renewal reactivates immediately. |
| **Lost / Stolen** | Patron reported the card | Issue a new card with a new barcode. The old barcode is permanently retired. |
| **Returned** | Patron closed the account | They need to re-register (1.6). |

#### B. Administrative block / status

Look for a **block notice** banner on the profile, or the status field in the Account section. A blocked patron cannot check out, place holds, or use account-required features.

- Status: **Suspended** — usually a fines balance over $25 or items overdue 14+ days. Open the **Fines** tab, walk the patron through the breakdown, accept payment or arrange a payment plan. Once the balance is under the threshold, the suspension lifts automatically on the next check. For immediate access, escalate to an admin to lift it.
- Status: **Blocked** — manual block (fraud suspicion, ID hold, disciplinary). **Do not unblock without reading the audit log and confirming the original concern is resolved.** This usually means escalating to a director or admin.
- Status: **Deceased** — escalate, do not modify.

If admin action is needed and you don't have permission, escalate.

#### C. Password / login

If card and block status are both fine, the patron probably forgot their password or hit the auto-lockout.

- **Auto-lockout** (5 failed logins): an admin needs to click **Unlock** on the patron's Admin Users row. The user-facing message says "30 minutes" even though the default is 15; the field is the truth. If you're not an admin, escalate or wait it out.
- **Forgotten password:** click **Send Password Reset** from the patron profile. Password reset is disabled while the account is locked, so unlock first.
- **No email on file:** set a temporary password they can use to log in once, then have them set their own from the account page.
- **At the desk:** walk them through changing their password right then.

### 1.4 Common complaints, mapped to cause

| Patron says | Likely cause | Where to look |
|---|---|---|
| "It says my card is not recognized" | Lost / expired card status | 1.3A |
| "It says I can't check anything out" | Suspended (fines) or Blocked (admin) | 1.3B |
| "My password isn't working" | Forgotten password or auto-lockout | 1.3C |
| "I keep getting a 'too many login attempts' error" | Auto-lockout, 5 failed tries | 1.3C |
| "My account just disappeared" | Card status = Returned, or account deleted | 1.6 |
| Login works but no holds, no badge, no obvious problem | `can_circulate` failing for another reason | Escalate |

### 1.5 Verify the fix before they leave

Do not send the patron away with a promise:

- **Login lockouts:** have them sign in on a desk device. Confirm they land on the patron dashboard.
- **Card-only patrons:** swipe the card on the front-desk reader. Confirm the badge reads `Active`.
- **Fine and suspension lifts:** attempt a real hold or checkout. The backend's `can_circulate` check is the only thing that matters.

### 1.6 Patron not registered

If the patron isn't in the database at all:

- A self-registration that was never approved → check **Staff > Card Applications** (`/staff/card-applications`).
- A new walk-in → register them via **Patron Management > Add Patron**.
- Someone registered at another library with the same name → confirm details before assuming.

### 1.7 Document it

Add a note on the patron's account explaining what was wrong and what you did. Future staff who see the same patron with a different issue can read the history and skip duplicate questions.

### 1.8 What NOT to do

- Do not share login credentials with the patron. Use password reset.
- Do not bypass an ID-verification block for VIPs, board members, or repeat customers.
- Do not lift a manual block without reading the audit log and resolving the original concern.
- Do not edit fields directly in the database. Use the staff UI or escalate.

---

## 2. Full procedure (ops / admin)

### 2.1 Why lockouts happen — five distinct causes

Each is a different field. Identify the cause before acting.

- **Auto-lockout from failed logins.** After 5 failed logins (`MAX_LOGIN_ATTEMPTS`, default 5) the account is locked for 15 minutes (`LOCKOUT_DURATION_MINUTES`, default 15). Fields: `users.failed_login_attempts`, `users.locked_until`. The user-facing message says "30 minutes" even though the default is 15; treat the field value as the truth.
- **Manual staff lock.** An admin clicked **Lock Account** in Admin Users, usually for fraud suspicion. Same `locked_until` field, set far in the future.
- **Card expired.** Field: `users.card_expires_at`. Status badge reads `Expired`. Login may still work, but circulation will not.
- **Auto-suspension from fines or overdue items.** Separate from "locked." Triggers when unpaid fines exceed `FINE_MAX_PER_USER` (default $25.00) or an item is overdue more than `OVERDUE_SUSPENSION_DAYS` (default 14). Fields: `users.patron_status = 'suspended'`, `users.suspension_reason`, `users.suspended_until`.
- **Administrative block (ID hold, disciplinary, deceased).** Fields: `users.patron_status = 'blocked'` or `'deceased'`, `users.block_reason`. Pending card applications use a separate `library_card_applications.status` field.

### 2.2 UI-to-field map

| UI badge | Underlying field | Meaning |
|---|---|---|
| Status: Active / Suspended / Blocked / Deceased | `users.patron_status` | Lifecycle status |
| "(Locked)" suffix on Admin Users row | `users.locked_until` (future) | Login lockout active |
| Card number badge | `users.library_card` | Card number on file |
| Card expiry (Exp / Expired) | `users.card_expires_at` | Card validity |
| Card type (Standard / Temporary) | `users.card_type` | Card lifecycle category |
| Last login chip | `users.last_login` | Last successful login |
| Fines tab summary | sum of `fines.amount - fines.amount_paid` | Outstanding balance |

The failed-login count and lock reason live on the Admin Users page, not the standard patron profile. `users.failed_login_attempts` is not surfaced on the front-desk view. Suspension and block reasons appear in the alerts panel as `Account Blocked: <reason>` or `Account Suspended` items.

For the admin Lock/Unlock control, open **Staff > Admin > Users** (`/staff/admin/users`). Front-desk staff without admin role only see the patron profile.

### 2.3 Path A — auto-lockout from failed logins

Most common case.

1. After identity confirmation, open **Staff > Admin > Users**, find the user, click the **Unlock** icon, confirm the dialog.
2. Ask if they remember their password. If not, click **Send Password Reset** on the same row. Password reset is disabled while the account is locked, so unlock first.
3. Have them try to log in at the desk (1.5).

If the UI is down:

- API fallback (admin token required):
  ```
  POST /api/v1/users/{user_id}/unlock
  ```
  Clears `locked_until` and `failed_login_attempts` and writes an `UNLOCK_USER` audit entry.
- DB fallback (escalate to a developer or director with DB access — do not run yourself):
  ```sql
  UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $ID;
  ```
  Skips the audit trail; log the action in patron notes manually.

### 2.4 Path B — manual staff lock

If `locked_until` is years in the future, or you see a `LOCK_USER` entry in the audit log, this is a staff-imposed lock.

1. Read the audit log (Admin > Users > audit history, or `GET /api/v1/audit-logs?target_user_id={id}`) for the `LOCK_USER` entry and its reason.
2. Check patron notes (Communication tab) for context.
3. Use judgment. If the original concern is resolved, proceed. If unsure, escalate (2.8).
4. Before unlocking, add a patron note describing what changed and who authorized the unlock.
5. Click **Unlock** in Admin > Users (same endpoint as Path A).

### 2.5 Path C — expired card

`card_expires_at` in the past presents as "logged in but cannot circulate." Renewal work, not unlock work.

1. Verify renewal eligibility per local policy: address, ID, outstanding fines.
2. Edit `card_expires_at` on the patron profile. Or click **Renew & Print Card**, which calls
   ```
   GET /api/v1/staff/patrons/{patron_id}/card?renew_if_expired=true
   ```
   and writes a new expiration using the system's `card_expiry_years` setting.
3. If the physical card is lost or damaged, issue a new card number. If intact, just extend the expiration without reissuing.

### 2.6 Path D — fine-balance lockout

`patron_status = 'suspended'` with `suspension_reason` mentioning fines. Default threshold $25.00.

1. Open the **Fines** tab. Walk the patron through the breakdown. Raw record:
   ```
   GET /api/v1/staff/fines/patron/{patron_id}/detail
   ```
2. Offer policy-allowed options: pay in full, payment plan
   ```
   POST /api/v1/staff/patrons/{patron_id}/payment-plan
   ```
   or waive specific fines with manager approval
   ```
   POST /api/v1/staff/fines/{fine_id}/waive
   ```
3. Once the balance is under the threshold, the suspension service lifts on the next check. For immediate access an admin can lift it via
   ```
   POST /api/v1/staff/patrons/{patron_id}/status   {"action": "unsuspend"}
   ```
4. Do not unsuspend without resolving the balance or recording a manager override.

### 2.7 Path E — ID-verification flag

Either `patron_status = 'blocked'` with `block_reason` mentioning ID, or an open `library_card_applications` row in `pending` / `needs_review`.

1. Tell the patron which documents to bring. The list comes from local policy and the application's `id_type` field (driver_license, passport, utility_bill).
2. Do not lift the block without sighting documents in person. Not for VIPs, not for repeat customers.
3. After verification, update the application status to `approved`, then unblock via
   ```
   POST /api/v1/staff/patrons/{patron_id}/status   {"action": "unblock"}
   ```
4. Add a patron note: documents seen, date, your initials.

### 2.8 When to escalate

Escalate to the library director with the patron ID and a short timeline (reported, found, did) when:

- The patron disputes the lock or block and the audit log gives no clear reason.
- You suspect fraud or account takeover (mismatched ID, story keeps changing, repeated lockouts from different IPs).
- Status badges and fields do not map to any path above (for example, `patron_status = 'active'` but circulation still fails).
- The same patron is back within 24 hours of an unlock. Usually a compromised account or a stuck saved password.
- More than 5 patrons in one day report login problems — there may be a broader auth or email-delivery issue. Check backend logs and the email-delivery dashboard before continuing.
- Patron data looks corrupted (wrong checkouts, fines that don't match payments). Take a screenshot; do not "fix" it on the spot.

### 2.9 What NOT to do (full version)

- Do not share login credentials. Use password reset.
- Do not edit `password_hash` directly in the database. Bypasses password-history checks and breaks bcrypt rounds.
- Do not bypass an ID-verification block for VIPs or board members.
- Do not clear fines with a direct SQL update. Use the waive endpoint so the action lands in the audit log.
- Do not `compose down` production to "reset" auth. Login state is in the database, not container memory.
- Do not unblock a patron without reading the audit log first.

### 2.10 Quick reference card

| Symptom | Likely cause | First action | Where in UI |
|---|---|---|---|
| "Account locked 30 minutes" message | Auto-lockout, 5 failed logins | Confirm ID, then Unlock | Staff > Admin > Users |
| Cannot place hold, badge says Suspended | Fines over $25 or overdue 14+ days | Open Fines tab, work the balance | Staff > Patrons > Fines |
| Cannot circulate, badge says Expired | Card past `card_expires_at` | Renew card, update expiration | Staff > Patrons > profile edit |
| Cannot circulate, badge says Blocked | Manual block or ID hold | Read audit log, follow Path B or E | Staff > Admin > Users (audit) |
| Login works but no holds, no badge | `can_circulate` failing for another reason | Escalate with patron ID and timeline | Director |
| Patron not in the system at all | Self-reg pending, walk-in, or wrong library | Check Card Applications, then register | Staff > Card Applications |
