# MetisLib Data Boundary Audit

Audited 2026-05-07. Source files examined:
- backend/app/services/metislib_client.py
- backend/app/services/indie_lending_service.py
- backend/app/api/v1/metislib_amas.py
- backend/app/utils/patron_hash.py
- backend/app/core/config.py

## Outbound Data (L30 -> MetisLib)

### Borrow Request (indie ebook)

**Method:** `MetisLibClient.borrow_indie()` (metislib_client.py:384)
**Called from:** `IndieLendingService.borrow_ebook()` (indie_lending_service.py:76)
**HTTP:** `POST /access/indie/{metislib_ebook_id}/borrow`

Fields sent:
- **URL path:** `metislib_ebook_id` (integer, MetisLib's own ebook ID)
- **Header `X-Patron-Ref`:** 16-char HMAC-SHA256 hex hash of L30 user_id (patron_hash.py:18)
- **Header `Authorization`:** Bearer API key (library-level, not patron-level)
- **Header `X-Library-Id`:** library identifier string
- **JSON body:** none (empty -- no json_body passed to _request)

No patron name, email, address, or L30 user_id is sent.

### Return Request (indie ebook)

**Method:** `MetisLibClient.return_indie()` (metislib_client.py:393)
**Called from:** `IndieLendingService.return_ebook()` (indie_lending_service.py:114)
**HTTP:** `POST /access/indie/{metislib_borrow_id}/return`

Fields sent:
- **URL path:** `metislib_borrow_id` (integer, MetisLib's own borrow ID)
- **Header `X-Patron-Ref`:** same HMAC patron hash
- **Header `Authorization`:** Bearer API key
- **Header `X-Library-Id`:** library identifier
- **JSON body:** none

Rating and review text are stored only in L30's local `IndieEbookBorrow` table.
They are NOT forwarded to MetisLib on return.

### Standard Checkout / Return (non-indie)

**Method:** `MetisLibClient.checkout()` (metislib_client.py:305)
**HTTP:** `POST /access/checkout`
- **JSON body:** `{"ebook_id": <int>}`
- **Header `X-Patron-Ref`:** HMAC patron hash

**Method:** `MetisLibClient.return_ebook()` (metislib_client.py:313)
**HTTP:** `POST /access/return/{access_id}`
- **JSON body:** `{"access_id": <int>}` plus optional `{"rating": <int>}`
- **Header `X-Patron-Ref`:** HMAC patron hash

Rating IS sent on standard returns (not indie). No other patron data.

### AMA Proxy

**Router:** api/v1/metislib_amas.py

Patron data forwarded to MetisLib:
- **`X-Patron-Ref` header:** HMAC patron hash (for upvotes, my-questions, session detail)
- **`display_name` in question body:** defaults to `current_user.first_name` if patron doesn't provide one (metislib_amas.py:107). **This is real PII.**
- **`X-Staff-Name` header:** `"{first_name} {last_name}"` for staff actions (session create, moderate) (metislib_amas.py:50). Staff names are sent intentionally for attribution.

### Indie Publish (Author Registration)

**Method:** `MetisLibClient.register_or_get_author()` (metislib_client.py:405)
**JSON body sent:** `{"email": <str>, "password": <email_reused>, "display_name": <pen_name>, "pen_name": <pen_name>, "bio": <str>}`

This sends the author's **real email address** to MetisLib. The password field
reuses the email (MetisLib hashes it; not used for actual login). This is
intentional -- authors opt into the MetisLib platform when publishing.

### Other Outbound Calls

- **Holds:** `POST /holds` with `{"ebook_id": <int>}` + `X-Patron-Ref` header
- **Orders (staff):** `POST /orders/create` with `{"ebook_id", "copies", "po_number"}` -- no patron data
- **Analytics:** `GET /analytics/usage?days=N` and `GET /analytics/popular?limit=N` -- read-only, no patron data sent
- **Authority corrections:** `POST /marc/authority/{id}/corrections` with field_tag, values, reason -- no patron data
- **Content preview:** `GET /content/{id}/preview` -- read-only, no patron data

## Authentication Model

L30 authenticates to MetisLib using two credentials set via environment variables:

| Config Key | Header | Purpose |
|------------|--------|---------|
| `METISLIB_API_KEY` | `Authorization: Bearer {key}` | Authenticates L30 as a trusted library |
| `METISLIB_LIBRARY_ID` | `X-Library-Id: {id}` | Identifies which library is making the request |

These are set on every request via the persistent httpx client (metislib_client.py:73-76).

Patron identity is conveyed only via `X-Patron-Ref`, an HMAC-SHA256 hash
(patron_hash.py). MetisLib can correlate activity by the same patron but
cannot reverse the hash to an L30 user_id without the secret key.

Author publish flows use a separate `author_token` obtained from MetisLib's
own auth system (register/login), passed as `Authorization: Bearer {token}`.

A mock client (`MetisLibMockClient`) is used when `METISLIB_MOCK=true` (default).

## Patron PII Assessment

**Verdict: Partial PII leakage in two places.**

| Data | Crosses boundary? | Where |
|------|-------------------|-------|
| L30 user_id | No | Hashed via HMAC before sending |
| Patron email | No | Never sent for borrows/returns/holds |
| Patron name | **Yes (AMA only)** | `first_name` sent as `display_name` default (metislib_amas.py:107) |
| Staff name | Yes (intentional) | `first_name + last_name` sent as `X-Staff-Name` |
| Author email | Yes (intentional) | Sent during author registration for publishing |
| Rating | Partial | Sent on standard returns, NOT on indie returns |
| Review text | No | Stored locally only |

**Remediation recommendation for the AMA display_name default:**
Line 107 of metislib_amas.py falls back to `current_user.first_name` when the
patron doesn't supply a display_name. This should default to a generic string
like "Anonymous" or "A Patron" instead, to avoid sending real names without
explicit consent.

## Usage Stats

L30 fetches aggregate analytics FROM MetisLib via:
- `GET /analytics/usage?days=N` -- library-level usage stats
- `GET /analytics/popular?limit=N` -- popular ebooks

These are read-only. L30 does not push usage telemetry or per-patron
analytics data TO MetisLib. All lending counts are tracked on MetisLib's
side via the borrow/return notifications (which carry only the opaque
patron hash, not identifiable data).
