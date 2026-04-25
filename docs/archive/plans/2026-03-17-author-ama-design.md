# Author AMA Feature — Design Document

**Date:** 2026-03-17
**Status:** Approved

## Goal

Add Author AMA (Ask Me Anything) sessions to L30, allowing libraries to host moderated Q&A events with indie and guest authors. Hybrid model: scheduled live window with pre-submission and a grace period for follow-up answers.

## Architecture

Extends the existing Event system. An AMA is an Event with `event_type = 'ama'` linked to an `AmaSession` record. Questions go through staff pre-moderation before becoming visible. Patrons can upvote approved questions. Authors answer. Staff controls everything.

Feature-gated via `ama_enabled` on `OrganizationFeatures` (default FALSE — opt-in).

## Design Decisions

1. **Hybrid timing** — Live window + pre-submission + 48h grace period, then auto-archive
2. **Author types** — Indie authors (linked via FK) + guest authors (name/bio/photo stored directly, token-based answer access)
3. **Pre-moderation** — All questions PENDING until staff approves. Matches existing review moderation pattern.
4. **Upvote only** — No patron replies/threading. Upvotes surface popular questions.
5. **Extends Event model** — Reuses scheduling, registration, marketing, calendar. AMA-specific data in linked `AmaSession` table.
6. **Staff always in control** — Staff approves questions, controls status transitions, can feature/reorder/remove anything.
7. **Opt-in toggle** — `ama_enabled` defaults to FALSE. Libraries must enable it.

## Data Model

### `ama_sessions`
- `id`, `event_id` (FK → events, unique)
- `status`: UPCOMING, LIVE, GRACE_PERIOD, ARCHIVED
- `indie_author_id` (FK → indie_authors, nullable)
- `guest_author_name`, `guest_author_bio`, `guest_author_photo_url` (for external authors)
- `guest_author_token` (unique, for token-based answer access)
- `guest_author_token_expires_at`
- `grace_period_hours` (default 48)
- `grace_period_ends_at`
- `created_by_id` (FK → users)
- `total_questions`, `total_answered` (denormalized)
- TimestampMixin

### `ama_questions`
- `id`, `ama_session_id` (FK → ama_sessions)
- `asked_by_id` (FK → users)
- `question_text` (Text)
- `moderation_status`: PENDING, APPROVED, REJECTED
- `moderated_by_id`, `moderated_at`, `moderation_reason`
- `answer_text` (Text, nullable)
- `answered_at`
- `upvote_count` (denormalized)
- `display_order`
- `is_featured`
- TimestampMixin

### `ama_question_upvotes`
- `id`, `question_id` (FK → ama_questions), `user_id` (FK → users)
- Unique constraint on (question_id, user_id)
- `created_at`

### Modified tables
- `events` — Add `event_type VARCHAR DEFAULT 'standard'`
- `organization_features` — Add `ama_enabled BOOLEAN DEFAULT FALSE`

## API Endpoints

All under `/api/v1/amas`, gated by `ama_enabled`.

### Public (authenticated)
- `GET /amas` — List with pagination + status filter
- `GET /amas/{session_id}` — Detail with approved questions
- `POST /amas/{session_id}/questions` — Submit question (→ PENDING)
- `POST /amas/questions/{question_id}/upvote` — Toggle upvote
- `GET /amas/authors/{author_id}` — Author's AMA history

### Staff only
- `POST /amas` — Create AMA
- `PUT /amas/{session_id}` — Update details
- `PUT /amas/{session_id}/status` — Status transitions
- `GET /amas/{session_id}/questions/pending` — Moderation queue
- `PUT /amas/questions/{question_id}/moderate` — Approve/reject
- `PUT /amas/questions/{question_id}/feature` — Toggle featured
- `PUT /amas/questions/{question_id}/reorder` — Set display_order

### Author only
- `PUT /amas/questions/{question_id}/answer` — Answer (indie via JWT, guest via token)

## Auth & Permissions

| Action | Who | Verification |
|---|---|---|
| View listings/detail | Any authenticated user | JWT |
| Submit/upvote question | PATRON+ | Role check |
| Answer question | Linked author only | user_id match or guest token |
| Create/edit/moderate AMA | STAFF+ | Role check |
| Delete AMA | ADMIN+ | Role check |

### Guest author access
Staff-generated unique token URL. Grants answer-only access to specific AMA. Expires on archive. Staff can regenerate.

## Frontend Pages

- `/amas` — Listing with Upcoming / Live Now / Archived tabs
- `/amas/{id}` — Detail page (state-dependent: submit questions, view answers, moderation sidebar)
- Event creation form — "AMA" type adds author selection + grace period fields

## Service Layer

`AmaService` with: create_ama, update_status, submit_question, moderate_question, answer_question, toggle_upvote, feature_question, reorder_question, auto_archive_check.

## Testing

Backend unit tests covering: CRUD, status transitions, moderation flow, auth checks, upvote toggle, feature toggle gate, auto-archive, denormalized counts.
