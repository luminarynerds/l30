# Patron Lockout: Diagnosis and Resolution

Use this runbook when a patron cannot log in, cannot place holds, or
their card is being rejected at the desk.

Audience: circulation staff and library admins. SQL and API steps are
fallbacks for when the staff UI is unavailable.

## 1. Symptoms patrons report

- "I can't sign in." Login returns "That email and password combination
  didn't work."
- After several wrong tries, HTTP 423: "Your account is locked for 30
  minutes due to multiple failed login attempts..."
- Patron portal blocks holds or renewals with an "account suspended" or
  "account blocked" notice.
- Card swipe shows a status badge of `Suspended`, `Blocked`, or
  `Expired`.
- OPAC tells them to "contact the library."

## 2. Why lockouts happen

Five distinct causes, each on a different field. Identify the cause
before acting.

- **Auto-lockout from failed logins.** After 5 failed logins
  (`MAX_LOGIN_ATTEMPTS`, default 5) the account is locked for 15 minutes
  (`LOCKOUT_DURATION_MINUTES`, default 15). Fields:
  `users.failed_login_attempts`, `users.locked_until`. The user-facing
  message says "30 minutes" even though the default is 15; treat the
  field value as the truth.
- **Manual staff lock.** An admin clicked Lock Account in Admin Users,
  usually for fraud suspicion. Same `locked_until` field, set far in
  the future.
- **Card expired.** Field: `users.card_expires_at`. Status badge reads
  `Expired`. Login may still work, but circulation will not.
- **Auto-suspension from fines or overdue items.** Separate from
  "locked." Triggers when unpaid fines exceed `FINE_MAX_PER_USER`
  (default $25.00) or an item is overdue more than
  `OVERDUE_SUSPENSION_DAYS` (default 14). Fields:
  `users.patron_status = 'suspended'`, `users.suspension_reason`,
  `users.suspended_until`.
- **Administrative block (ID hold, disciplinary, deceased).** Fields:
  `users.patron_status = 'blocked'` or `'deceased'`,
  `users.block_reason`. Pending card applications use a separate
  `library_card_applications.status` field.

## 3. Triage step 1: Confirm identity

Before any unlock, lift, or password reset, confirm the person at the
desk is the account holder: photo ID matching the name on the account,
or two knowledge-based answers (date of birth, address, last checkout,
card number). Account-takeover attempts often start at the desk with a
lockout story. Do not skip this step even for patrons you recognize.

## 4. Triage step 2: Find the patron

Go to **Staff > Patrons** (`/staff/patrons`). Search by name, email, or
library card number. Click the row to open the profile. For the
admin-level Lock/Unlock control (Path A), open **Staff > Admin > Users**
(`/staff/admin/users`); front-desk staff without admin role only see
the patron profile.

## 5. Triage step 3: Read the account status panel

| UI badge | Underlying field | Meaning |
|---|---|---|
| Status: Active / Suspended / Blocked / Deceased | `users.patron_status` | Lifecycle status |
| "(Locked)" suffix on Admin Users row | `users.locked_until` (future) | Login lockout active |
| Card number badge | `users.library_card` | Card number on file |
| Card expiry (Exp / Expired) | `users.card_expires_at` | Card validity |
| Card type (Standard / Temporary) | `users.card_type` | <TODO: verify in UI> |
| Last login chip | `users.last_login` | Last successful login |
| Fines tab summary | sum of `fines.amount - fines.amount_paid` | Outstanding balance |

The failed-login count and lock reason live on the Admin Users page,
not the standard patron profile. `users.failed_login_attempts` is not
surfaced on the front-desk view (<TODO: verify in UI>). Suspension and
block reasons appear in the alerts panel as `Account Blocked: <reason>`
or `Account Suspended` items.

## 6. Resolution path A: auto-lockout from failed logins

Most common case.

1. After identity confirmation, open **Staff > Admin > Users**, find
   the user, click the **Unlock** icon, confirm the dialog.
2. Ask if they remember their password. If not, click **Send Password
   Reset** on the same row. Password reset is disabled while the
   account is locked, so unlock first.
3. Have them try to log in at the desk (Section 11).

If the UI is down:

- API fallback (admin token required):
  `POST /api/v1/users/{user_id}/unlock` clears `locked_until` and
  `failed_login_attempts` and writes an `UNLOCK_USER` audit entry.
- DB fallback (escalate to a developer or director with DB access, do
  not run yourself):
  `UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $ID;`
  Skips the audit trail; log the action in patron notes.

## 7. Resolution path B: manual staff lock

If `locked_until` is years in the future, or you see a `LOCK_USER`
entry in the audit log, this is a staff-imposed lock.

1. Read the audit log (Admin > Users > audit history, or
   `GET /api/v1/audit-logs?target_user_id={id}`) for the `LOCK_USER`
   entry and its reason.
2. Check patron notes (Communication tab) for context.
3. Use judgment. If the original concern is resolved, proceed. If
   unsure, escalate (Section 13).
4. Before unlocking, add a patron note describing what changed and who
   authorized the unlock.
5. Click **Unlock** in Admin > Users (same endpoint as Path A).

## 8. Resolution path C: expired card

`card_expires_at` in the past presents as "logged in but cannot
circulate." Renewal work, not unlock work.

1. Verify renewal eligibility per local policy: address, ID,
   outstanding fines.
2. Edit `card_expires_at` on the patron profile. Or click **Renew &
   Print Card**, which calls
   `GET /api/v1/staff/patrons/{patron_id}/card?renew_if_expired=true`
   and writes a new expiration using the system's `card_expiry_years`
   setting.
3. If the physical card is lost or damaged, issue a new card number.
   If intact, just extend the expiration without reissuing.

## 9. Resolution path D: fine-balance lockout

`patron_status = 'suspended'` with `suspension_reason` mentioning
fines. Default threshold $25.00.

1. Open the **Fines** tab. Walk the patron through the breakdown. Raw
   record: `GET /api/v1/staff/fines/patron/{patron_id}/detail`.
2. Offer policy-allowed options: pay in full, payment plan
   (`POST /api/v1/staff/patrons/{patron_id}/payment-plan`), or waive
   specific fines with manager approval
   (`POST /api/v1/staff/fines/{fine_id}/waive`).
3. Once the balance is under the threshold, the suspension service
   lifts on the next check. For immediate access an admin can lift it
   via `POST /api/v1/staff/patrons/{patron_id}/status` with
   `{"action": "unsuspend"}`.
4. Do not unsuspend without resolving the balance or recording a
   manager override.

## 10. Resolution path E: ID verification flag

Either `patron_status = 'blocked'` with `block_reason` mentioning ID,
or an open `library_card_applications` row in `pending` /
`needs_review`.

1. Tell the patron which documents to bring. The list comes from
   local policy and the application's `id_type` field
   (driver_license, passport, utility_bill).
2. Do not lift the block without sighting documents in person. Not
   for VIPs, not for repeat customers.
3. After verification, update the application status to `approved`,
   then unblock via
   `POST /api/v1/staff/patrons/{patron_id}/status` with
   `{"action": "unblock"}`.
4. Add a patron note: documents seen, date, your initials.

## 11. Verifying the fix

Do not send the patron away with a promise.

- Login lockouts: have them sign in on a desk device before they
  leave. Confirm they land on the patron dashboard.
- Card-only patrons: swipe the card on the front-desk reader and
  confirm the status badge reads `Active`.
- Fine and suspension lifts: attempt a real hold or checkout. The
  backend `can_circulate` check is the only thing that matters.

## 12. What NOT to do

- Do not share login credentials. Use password reset.
- Do not edit `password_hash` directly in the database. Bypasses
  password-history checks and breaks bcrypt rounds.
- Do not bypass an ID-verification block for VIPs or board members.
- Do not clear fines with a direct SQL update. Use the waive endpoint
  so the action lands in the audit log.
- Do not `compose down` production to "reset" auth. Login state is in
  the database, not container memory.

## 13. When to escalate

Escalate to the library director with the patron ID and a short
timeline (reported, found, did) when:

- The patron disputes the lock or block and the audit log gives no
  clear reason.
- You suspect fraud or account takeover (mismatched ID, story keeps
  changing, repeated lockouts from different IPs).
- Status badges and fields do not map to any path above (for
  example, `patron_status = 'active'` but circulation still fails).
- The same patron is back within 24 hours of an unlock. Usually a
  compromised account or a stuck saved password.

## 14. Quick reference card

| Symptom | Likely cause | First action | Where in UI |
|---|---|---|---|
| "Account locked 30 minutes" message | Auto-lockout, 5 failed logins | Confirm ID, then Unlock | Staff > Admin > Users |
| Cannot place hold, badge says Suspended | Fines over $25 or overdue 14+ days | Open Fines tab, work the balance | Staff > Patrons > Fines |
| Cannot circulate, badge says Expired | Card past `card_expires_at` | Renew card, update expiration | Staff > Patrons > profile edit |
| Cannot circulate, badge says Blocked | Manual block or ID hold | Read audit log, follow Path B or E | Staff > Admin > Users (audit) |
| Login works but no holds, no badge | `can_circulate` failing for another reason | Escalate with patron ID and timeline | Director |
