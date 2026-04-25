# Author AMA Platform — Design Spec

**Date:** 2026-03-29
**Status:** Approved
**Scope:** MetisLib AMA module + L30 integration

## Overview

Author AMA (Ask Me Anything) as a shared MetisLib module. Libraries create AMA sessions linked to events, patrons submit and upvote questions, authors answer them. Live updates via SSE. L30 is the first integration, other MetisLib member libraries can plug in using the same API.

## Architecture Decision

**Full-service MetisLib module (Approach B).** MetisLib owns the entire AMA domain: models, business logic, moderation engine, trust-tiering, session lifecycle, SSE streaming. Libraries proxy the API and build their own UI on top. Matches how MetisLib handles ebook lending — MetisLib owns the rules, libraries own the UX.

## Data Model

All models live in MetisLib's database. No user FKs — patron identity is `patron_ref_hash`, staff identity is name strings, author identity is `indie_author_id` or guest fields.

### AmaSession

| Field | Type | Notes |
|-------|------|-------|
| `id` | Integer PK | |
| `library_id` | Integer FK (libraries) | Which library owns this session |
| `status` | Enum | `upcoming`, `live`, `grace_period`, `archived` |
| `indie_author_id` | Integer FK (indie_authors) | Nullable, for registered indie authors |
| `guest_author_name` | String(255) | For non-registered guest authors |
| `guest_author_bio` | Text | |
| `guest_author_photo_url` | String(500) | |
| `guest_author_token` | String(255) | Unique, token-based access for guests |
| `guest_author_token_expires_at` | DateTime | |
| `title` | String(255) | Session/event title |
| `description` | Text | Session description |
| `scheduled_start` | DateTime | UTC |
| `scheduled_end` | DateTime | UTC |
| `grace_period_hours` | Integer | Default: 48 |
| `grace_period_ends_at` | DateTime | Computed when entering grace period |
| `max_questions_per_patron` | Integer | Default: 5 |
| `total_questions` | Integer | Denormalized count |
| `total_answered` | Integer | Denormalized count |
| `created_by_name` | String(255) | Staff name string (MetisLib convention) |
| `created_at` | DateTime | TimestampMixin |
| `updated_at` | DateTime | TimestampMixin |

### AmaQuestion

| Field | Type | Notes |
|-------|------|-------|
| `id` | Integer PK | |
| `ama_session_id` | Integer FK (ama_sessions) | CASCADE on delete |
| `patron_ref_hash` | String(255) | Privacy-safe patron ID |
| `patron_display_name` | String(255) | Optional, passed by library (e.g., first name, "Anonymous") |
| `question_text` | Text | Required |
| `moderation_status` | Enum | `pending`, `approved`, `rejected` |
| `moderated_by_name` | String(255) | Staff name string |
| `moderated_at` | DateTime | |
| `moderation_reason` | String(500) | |
| `trust_auto_approved` | Boolean | Default: false. True if auto-approved by trust tier |
| `answer_text` | Text | Author's response |
| `answered_at` | DateTime | |
| `upvote_count` | Integer | Default: 0 |
| `display_order` | Integer | |
| `is_featured` | Boolean | Default: false |
| `created_at` | DateTime | TimestampMixin |
| `updated_at` | DateTime | TimestampMixin |

### AmaQuestionUpvote

| Field | Type | Notes |
|-------|------|-------|
| `id` | Integer PK | |
| `question_id` | Integer FK (ama_questions) | CASCADE on delete |
| `patron_ref_hash` | String(255) | |
| `created_at` | DateTime | |

**Constraint:** `UNIQUE(question_id, patron_ref_hash)`

### Configuration

Per-library defaults stored in existing `platform_settings` table (no new table):
- `ama_trust_threshold` — minimum patron activity count for auto-approval
- `ama_grace_period_default` — default grace period hours
- `ama_max_question_length` — character limit for questions

## API Endpoints

All endpoints require library API key (`Authorization: Bearer {api_key}`).

### Public (Library API key only)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/ama/sessions` | List sessions (filterable by status, paginated) |
| `GET` | `/ama/sessions/{id}` | Session detail with approved questions + answers |
| `GET` | `/ama/sessions/{id}/stream` | SSE endpoint for live updates |

### Patron (+ X-Patron-Ref header)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/ama/sessions/{id}/questions` | Submit question (body: `question_text`, optional `display_name`) |
| `POST` | `/ama/questions/{id}/upvote` | Toggle upvote |
| `GET` | `/ama/sessions/{id}/my-questions` | Patron's own questions (including pending/rejected) |

### Author (Author JWT or Guest Token via Authorization header)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/ama/author/sessions` | Author's AMA sessions |
| `GET` | `/ama/author/sessions/{id}` | Session with ALL questions (including pending) |
| `POST` | `/ama/questions/{id}/answer` | Post answer |
| `PUT` | `/ama/questions/{id}/answer` | Edit answer (during grace period) |

Guest authors use the same endpoints with `Authorization: Bearer {guest_token}`. MetisLib's auth dependency distinguishes JWT (indie author) from guest token (shorter, different format) and resolves accordingly.

### Staff (+ X-Staff-Name header)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/ama/sessions` | Create session |
| `PUT` | `/ama/sessions/{id}` | Update session details |
| `PUT` | `/ama/sessions/{id}/status` | Transition lifecycle |
| `DELETE` | `/ama/sessions/{id}` | Delete upcoming session (only if status = upcoming) |
| `GET` | `/ama/sessions/{id}/moderate` | Pending questions queue |
| `POST` | `/ama/questions/{id}/moderate` | Approve/reject with reason |
| `POST` | `/ama/questions/{id}/feature` | Toggle featured/pinned |
| `PUT` | `/ama/questions/{id}/order` | Set display order |

**Trust boundary note:** `X-Staff-Name` is for audit logging only. The library API key is the real authorization — if you have the key, you're trusted. The staff name is not verified by MetisLib.

### SSE Event Types

On `GET /ama/sessions/{id}/stream`:

| Event | Payload | When |
|-------|---------|------|
| `question_approved` | `{id, question_text, patron_display_name, created_at}` | Question approved (manual or auto) |
| `question_answered` | `{question_id, answer_text, answered_at}` | Author posts answer |
| `upvote_update` | `{question_id, upvote_count}` | Upvote count changes |
| `question_featured` | `{question_id, is_featured}` | Question pinned/unpinned |
| `status_change` | `{new_status}` | Session lifecycle transition |
| `heartbeat` | `{}` | Every 30s |

**Rate limit:** Max 500 concurrent SSE connections per library.

## Trust-Tiered Auto-Approval

1. Question submitted → MetisLib checks `patron_ref_hash` activity (prior borrows, prior approved questions across sessions)
2. Activity count >= library's `ama_trust_threshold` setting → auto-approve, set `trust_auto_approved = true`
3. Below threshold → stays `pending`, appears in moderation queue
4. Auto-approved questions emit `question_approved` SSE event immediately

## Session Lifecycle

```
upcoming → live → grace_period → archived
```

- **upcoming → live:** Staff triggers manually via status endpoint
- **live → grace_period:** Staff triggers, or auto-transitions at `scheduled_end`. `grace_period_ends_at` computed as `now() + grace_period_hours`
- **grace_period → archived:** Auto-transitions when `grace_period_ends_at` is reached. Session becomes read-only.
- **Delete:** Only allowed when status = `upcoming`

During **live**: patrons can submit questions, authors can answer. During **grace_period**: no new patron questions, author can still answer unanswered ones. Session becomes fully read-only when archived.

## L30 Integration

### Backend Proxy

New router at `/api/v1/amas/*` proxying to MetisLib's `/ama/*`. Extends the existing `MetisLibClient` in `/opt/l30/backend/app/services/metislib_client.py`.

- **Patron requests:** L30 authenticates patron locally (JWT), computes `X-Patron-Ref` HMAC, forwards to MetisLib
- **Staff requests:** L30 verifies staff role locally, passes `X-Staff-Name` from authenticated user
- **Author requests:** L30 calls MetisLib to mint a short-lived AMA-scoped token for the linked indie author. No credential storage.
- **SSE:** Proxied at the nginx level (not through FastAPI) to avoid holding open async connections in Python. L30's backend issues a signed URL/token, frontend connects to the SSE stream via nginx. Nginx config needs `proxy_buffering off` and `X-Accel-Buffering: no`.

### Frontend Pages

**Public — Event Detail Page (`/events/:id`):**
When `event_type === 'ama'`, render AMA UI instead of standard event detail:
- Session info, author bio/photo
- Question feed sorted by: featured → upvotes → time
- Submit question form (authenticated patrons)
- Upvote buttons
- SSE connection for live updates

**Author — Dashboard (`/indie/dashboard`):**
- New "AMA Sessions" tab showing upcoming/live/past sessions
- `/indie/dashboard/ama/:id` — answer view with all questions, answer form, live upvote counts

**Staff — Admin (`/staff/ama`):**
- Refactor existing `AdminAmaPage.tsx` to proxy through MetisLib
- Session creation: picks date/time, selects indie author or enters guest info
- Moderation queue: real-time pending questions with approve/reject

### Event Linking

When staff creates an AMA, two things happen in order:
1. L30 calls MetisLib to create `AmaSession` → gets back `session_id`
2. L30 creates local `Event` with `event_type: 'ama'` and stores `metislib_ama_session_id`

MetisLib first, then local event. If MetisLib fails, no orphaned event. If local event fails, delete the MetisLib session (simpler cleanup).

### Cleanup

L30's existing local AMA tables (`ama_sessions`, `ama_questions`, `ama_question_upvotes`) get dropped via migration. No production data exists in them. `AdminAmaPage.tsx` refactored to use MetisLib proxy.

## Testing Strategy

### MetisLib

**Unit tests:**
- Session lifecycle transitions (valid and invalid)
- Grace period calculation and enforcement
- Trust-tiered auto-approval with threshold boundaries
- Question moderation state machine
- Guest token generation, validation, expiration
- Upvote toggle and duplicate prevention
- `max_questions_per_patron` enforcement

**Integration tests:**
- Full lifecycle: create → live → submit → moderate → answer → grace → archive
- SSE stream: connect, receive all event types, heartbeat, disconnect on archive
- Auth boundaries: API key, patron_ref, author JWT vs guest token
- Rate limiting: question cap per patron, SSE connection cap per library

### L30

**Integration tests:**
- Proxy round-trip: L30 → MetisLib → response
- Event + AMA session creation atomicity
- SSE via nginx passthrough
- Author token minting from MetisLib
- Staff moderation forwarding with X-Staff-Name

**Frontend tests:**
- AMA event detail page renders correctly
- Live updates via SSE (question appears, answer appears, upvote updates)
- Author answer view functionality
- Staff admin: creation, moderation queue

## Rollout Phases

1. **MetisLib AMA module** — models, migration, service, API endpoints, SSE. Testable standalone.
2. **L30 backend integration** — MetisLibClient AMA methods, proxy router, nginx SSE config, author token minting.
3. **L30 frontend** — public AMA view, author dashboard tab, staff admin refactor.
4. **Cleanup** — drop L30's local AMA tables, remove old endpoints.

Each phase is independently deployable and testable.

## Out of Scope (v2+)

- Email/push notifications for followed authors hosting AMAs
- Threaded follow-up questions (flat Q&A only in v1)
- Patron question drafts / "ask later" queue
- Analytics dashboard for AMA engagement metrics
- Author self-service session scheduling (staff creates for now)
- Multi-author panel AMAs
- Shared React component package for other libraries (`@metislib/ama-ui`)
