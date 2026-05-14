# Runbook: Patron Locked Out

**When to use:** A patron says they cannot log in to their library account, or their staff member cannot check items out to them. This runbook walks you through the three common causes in order of likelihood.

**Time:** 2-5 minutes per patron.

**Who can do this:** Any staff member with patron-management access. Some steps require admin role.

## Step 1: Identify the patron

In the staff client, go to `Patron Management` (`/staff/patrons`). Search by card barcode, name, email, or phone. Open the patron's profile.

If you cannot find the patron, jump to **Cause D: patron not registered** below.

## Step 2: Check status — three things to look at

On the patron's profile, in this order:

### A. Card status

Look for the **card barcode and card status** near the top of the profile. Status values:

- **Active** — card is good. Skip to step 3.
- **Expired** — patron's card expired. Renew it. The renewal control is on the patron profile. Renewing reactivates the account immediately.
- **Lost / Stolen** — the patron reported the card. Issue a new card with a new barcode. The old barcode is permanently retired.
- **Returned** — patron closed the account. They need to re-register.

### B. Administrative block

Look for a **block notice** banner on the profile, or check the `Account` section's status indicator. A blocked patron cannot check items out, place holds, or use the public catalog if account-required features are enabled.

To **unblock** the patron (admin only):
- From the patron profile, look for `Unblock` (typically in the patron actions menu)
- This calls `POST /api/v1/staff/patron-operations/{id}/unblock` — there's an audit log entry recording who unblocked and why
- Add a note explaining what was resolved (the block reason will still appear in patron history)

If you don't see an `Unblock` action, your role doesn't have permission. Escalate to a Director or Admin user.

### C. Password / login

If card and block status are both good, the patron probably forgot their password.

- From the patron profile, click `Reset Password`. This emails them a reset link.
- If they don't have an email on file, set a **temporary password** they can use to log in once, and have them set their own from the account page.
- If the patron is at the desk: walk them through changing their password right then.

## Step 3: Common patron complaints, mapped to causes

| Complaint | Likely cause | Fix |
|---|---|---|
| "It says my card is not recognized" | Lost / expired card status | Renew or reissue (Step 2A) |
| "It says I can't check anything out" | Administrative block | Unblock (Step 2B), often after fine payment |
| "My password isn't working" | Forgotten password OR account doesn't exist | Reset (Step 2C) or check registration (Step D) |
| "My account just disappeared" | Card status = Returned, or account deleted | Re-register (Step D) |
| "I keep getting a 'too many login attempts' error" | Rate-limit lockout from failed logins | Wait 15 minutes, then try again. If urgent, an Admin can force-reset via the API |

### D. Patron not registered

If the patron isn't in the database at all, they may be:
- A self-registration that was never approved → check `Staff > Card Applications` (`/staff/card-applications`)
- A new walk-in → register them via `Patron Management > Add Patron`
- Someone who registered at another library with the same name — confirm details before assuming.

## Step 4: Document it

Add a note on the patron's account explaining what was wrong and what you did. Future staff seeing the same patron with a different issue can read the history and avoid asking duplicate questions.

## When to escalate

- Patron claims block is wrong but the block has a documented reason from another staff member → loop in the Director rather than removing the block unilaterally.
- Patron's account is showing data that looks corrupted (wrong checkouts, fines that don't match payments) → don't "fix" it on the spot. Take a screenshot, file a bug per the [Librarian Admin Guide](librarian-admin-guide.md) section 9, and let the on-call admin investigate.
- More than 5 patrons in one day with login problems → there may be a broader auth or email-delivery issue. Check the backend logs and the email-delivery dashboard before continuing.
