<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Email Provider Key Rotation (SendGrid / Resend)

## Who this is for

The L30 admin rotating the API key for the library's transactional email
provider, either as routine hygiene or in response to a suspected leak.

This runbook documents one quirk worth knowing up front: L30 has a legacy
DB field literally named `sendgrid_api_key`, but the production sender is
**Resend** (`backend/app/core/email.py:286` posts to `api.resend.com`).
SendGrid in L30 today is only a bounce-event webhook handler
(`handle_sendgrid_event`) and a fallback path in the marketing-email key
resolver. When this runbook says "rotate the SendGrid key" it almost
always means *rotate the Resend key* — the field name is historical.

Estimated time: 15–30 minutes including a smoke send and revoke.

---

## 0. Decide what you're actually rotating

Three possible interpretations. Pick the one that matches your situation:

| Interpretation                            | Where the key lives                                                                                | When this applies                                                                              |
|-------------------------------------------|----------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|
| **Resend transactional key** (most common) | `RESEND_API_KEY` env var in `/opt/l30/backend/.env`                                                | Routine rotation, primary sender, what fires password resets / hold notices / card approvals.  |
| **DB marketing key (legacy name)**        | `organization_features.configuration.email_marketing.sendgrid_api_key` (Postgres row, JSONB field) | Only used as a fallback if env is empty. Rotate if it was set manually and you want it clean.  |
| **SendGrid webhook signing secret**       | Not currently stored — `handle_sendgrid_event` doesn't verify signatures.                          | If SendGrid bounce webhook is being decommissioned. Out of scope for a rotation runbook.       |

If you're not sure: it's almost certainly **the Resend env key**. The DB
field is named `sendgrid_api_key` for historical reasons but its content
is whatever provider is configured — usually nothing, since env wins.

---

## 1. Generate the replacement key

In the provider's dashboard:

- **Resend:** https://resend.com/api-keys → "Create API Key" → name it
  `l30-prod-YYYY-MM-DD`, scope "Full access" (sending requires full).
  Copy the value immediately — Resend only shows it once.
- **SendGrid (if you're truly rotating SendGrid):**
  https://app.sendgrid.com/settings/api_keys → "Create API Key" → "Full
  Access". Copy immediately.

Do not paste the key into any chat, ticket, or commit. Hold it in your
clipboard or a password manager.

---

## 2. Update the env file on prod

Resend env-var rotation:

```bash
ssh stacks
cd /opt/l30/backend
cp .env .env.bak.YYYY-MM-DD
# Edit .env in-place. The line is RESEND_API_KEY=<old key>
nano .env   # or vim
# Save and quit.
```

Verify the new value is actually in the file before continuing:

```bash
grep '^RESEND_API_KEY=' .env | wc -c
# Expect ~50 chars depending on key length. Don't print the key itself.
```

(If you're rotating the DB-stored `sendgrid_api_key` field instead, skip
this step and go to "Optional: rotate the DB-stored marketing key" below.)

---

## 3. Restart the backend to pick up the new env

The Resend client reads `settings.resend_api_key` at process start, so
the new key takes effect on restart, not on file save:

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml restart backend
docker compose -f docker-compose.prod.yml logs --tail=50 backend | grep -iE 'started|error'
```

Confirm the backend came back up clean. The slow-boot healthcheck takes
~2 min — be patient and re-check `docker ps` until `(healthy)`.

> Don't `docker compose down` — the
> [feedback_never_compose_down_prod] memory covers why. `restart` is the
> right verb.

---

## 4. Smoke-send to verify the new key works

The cheapest smoke is a password-reset request to a known test address.

```bash
# From any browser, hit https://lscl.app/forgot-password and submit your
# test account's email. The reset email should arrive within ~30s.
```

If you'd rather not bounce off a real route, mint a quick send via the
container:

```bash
docker exec -it l30-backend python -c "
import asyncio
from app.core.email import send_email
asyncio.run(send_email(
    to_email='you@example.com',
    subject='[L30 rotation smoke]',
    html_content='<p>If you got this, the new key works.</p>',
    text_content='If you got this, the new key works.',
))
"
```

Look at the backend logs for `email.send.success` (good) or any
`email.send.error` / 401 / 403 (key not accepted — STOP and check key
value). Do NOT proceed to revoke the old key until you have seen a
successful send.

---

## 5. Revoke the old key in the provider dashboard

Only after step 4 confirms the new key works:

- **Resend:** https://resend.com/api-keys → find the old `l30-prod-…`
  entry → "Delete". This is irreversible.
- **SendGrid:** https://app.sendgrid.com/settings/api_keys → old key →
  "Delete API Key".

Watch the backend logs for the next 5–10 minutes. Any background job
that cached the old key would fail here; in practice there is no caching
beyond process memory, so this is belt-and-suspenders.

---

## 6. Audit + cleanup

```bash
# Delete the backup env file once you're confident:
ssh stacks 'rm /opt/l30/backend/.env.bak.YYYY-MM-DD'

# Confirm no commit accidentally captured the key. (env is gitignored,
# but check anyway if you used any temp files.)
cd /opt/l30 && git status
```

If this rotation was a compromise response (not routine), also:

- Check Resend's "Logs" tab for any unexpected sends from the old key in
  the suspected window. Note senders and recipients.
- Check `external_api_tracker` table for any `email.send` rows with
  `success=false` clustered around the suspected window.
- Consider a brief patron notice if PII may have been exfiltrated via
  the old key.

---

## Optional: rotate the DB-stored marketing key

Only relevant if your `organization_features.configuration.email_marketing`
row has a non-empty `sendgrid_api_key` value AND `RESEND_API_KEY` env is
empty (rare in current L30 prod).

```bash
ssh stacks
docker exec -it l30-postgres psql -U l30 -d l30 -c "
SELECT id, configuration->'email_marketing'->>'sendgrid_api_key' IS NOT NULL AS has_db_key
FROM organization_features;
"

# If has_db_key=t, update it:
docker exec -it l30-postgres psql -U l30 -d l30 -c "
UPDATE organization_features
SET configuration = jsonb_set(
    configuration,
    '{email_marketing,sendgrid_api_key}',
    to_jsonb('NEW_KEY_HERE'::text),
    true
)
WHERE id = <row_id>;
"
```

No backend restart needed for DB-stored config — it's read per-request.
Smoke and revoke as in steps 4–5.

---

## Drift to clean up later

- The DB field `sendgrid_api_key` should be renamed (or deprecated and
  paired with a `resend_api_key` sibling). The current name is misleading.
- `handle_sendgrid_event` (the bounce webhook handler in
  `backend/app/core/email.py:1362`) does not verify SendGrid's HMAC
  signature. If the SendGrid webhook is still pointed at L30, add
  signature verification before treating bounces as authoritative. If
  SendGrid is no longer used at all, delete the handler.
- This runbook should be renamed to `email-key-rotation.md` once the DB
  field is renamed.
