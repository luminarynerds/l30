# Book Ban Tracker & Advocacy Hub

**Date:** 2026-03-01
**Status:** Approved

## Overview

Two interconnected features for the LSC Library:
1. **Ban Tracker** — Monitors national/state book bans, cross-references against our catalog, alerts selectors
2. **Advocacy Hub** — Public page where patrons find their elected reps and send letters about book bans

## Data Architecture

### BanReport model
Tracks book bans happening nationally (separate from existing `book_challenges` which handles our own reconsideration requests).

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| isbn | varchar(20) | nullable, not all reports have ISBN |
| title | varchar(500) | required |
| author | varchar(500) | required |
| state | varchar(2) | US state code |
| county | varchar(200) | nullable |
| district | varchar(500) | school district or library system |
| institution | varchar(500) | specific school/library |
| ban_type | enum | CHALLENGED, RESTRICTED, BANNED, PENDING |
| reason | text | free text reason |
| reason_category | varchar(100) | sexual content, LGBTQ+, race, religion, violence, political, other |
| source | enum | PEN_AMERICA, ALA, STAFF_ENTRY, NEWS |
| source_url | varchar(1000) | link to source |
| date_reported | date | when reported to tracking org |
| date_enacted | date | nullable, when ban took effect |
| catalog_match_id | int FK | nullable, links to catalog_items |
| matched_at | datetime | when match was detected |
| notes | text | staff annotations |
| created_at | datetime | |
| updated_at | datetime | |
| created_by_id | int FK | nullable, for staff entries |

### BanAlertNotification model
Tracks which staff have seen which catalog matches.

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| ban_report_id | int FK | |
| user_id | int FK | staff/admin user |
| seen_at | datetime | nullable, null = unseen |
| emailed_at | datetime | nullable, null = not yet emailed |
| created_at | datetime | |

### AdvocacyLetterTemplate model
Pre-drafted letters patrons can customize and send.

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| title | varchar(200) | display name |
| subject_line | varchar(500) | email subject |
| body_template | text | letter body with placeholders |
| target_level | varchar(20) | federal, state, local, any |
| is_active | bool | default true |
| created_at | datetime | |
| updated_at | datetime | |

## Backend Services

### PEN America Sync Service
- Nightly scheduled job
- Fetches PEN America public book ban index data
- Parses, deduplicates by ISBN + state + district
- Runs catalog matcher (ISBN match, then title+author fuzzy)
- Creates BanAlertNotification for staff/admin on new matches
- Logs sync stats

### Alert Service
- `get_unseen_alerts(user_id)` — unread ban matches
- `mark_seen(alert_id, user_id)` — clear notification
- `send_digest_email()` — weekly, groups by staff member, sends summary

### Civic API Service
- `lookup_reps(address)` — calls Google Civic Information API
- Returns structured officials list: name, office, party, phone, email, website
- 24-hour cache per address
- Fallback links to congress.gov / openstates.org on API failure

## API Endpoints

### Ban Tracker (`/api/v1/ban-tracker`)
- `GET /reports` — paginated, filterable (state, ban_type, source, reason, date range, search)
- `GET /reports/stats` — aggregate stats (total, by state, by type, catalog matches)
- `GET /reports/{id}` — single report detail
- `POST /reports` — staff creates manual report
- `PUT /reports/{id}` — staff updates report/notes
- `GET /matches` — reports matching our catalog only
- `GET /alerts` — current user's unseen notifications
- `POST /alerts/{id}/seen` — mark alert as seen
- `POST /sync` — trigger manual PEN America sync (admin only)
- `GET /sync/status` — last sync time, stats

### Advocacy (`/api/v1/advocacy`)
- `GET /reps?address=...` — Google Civic API proxy
- `GET /letter-templates` — active templates
- `GET /letter-templates/{id}` — single template
- `POST /letter-templates` — staff creates template
- `PUT /letter-templates/{id}` — staff updates template
- `DELETE /letter-templates/{id}` — staff deletes template

## Frontend Pages

### Public: Ban Tracker (`/banned-books`)
- Hero section with explainer
- Stats bar (total bans, states, catalog matches)
- SVG US map colored by ban intensity, clickable states
- Filterable book list with covers, ban details, "Available at Your Library" badges
- "In Our Collection" highlight section

### Public: Advocacy Hub (`/advocacy`)
- Address input → rep lookup cards (federal → state → local)
- Letter template picker with customizable textarea
- Copy to clipboard / mailto: link to send
- Resource links (ALA, PEN America, EveryLibrary, ACLU)

### Admin: Ban Tracker Dashboard (`/admin/ban-tracker`)
- Sidebar alert badge for unseen matches
- Matches tab — catalog matches with mark-seen
- All Reports tab — full list, manual entry form
- Letter Templates tab — CRUD management
- Sync status panel

## Implementation Phases

### Phase 1 — Data layer & sync
1. Create models (BanReport, BanAlertNotification, AdvocacyLetterTemplate)
2. Create schemas (Pydantic)
3. Build PEN America sync service
4. Build ban tracker API endpoints
5. Build advocacy API endpoints
6. Seed letter templates

### Phase 2 — Admin dashboard
7. Ban tracker admin page (matches/reports/templates tabs)
8. Alert badge in admin sidebar
9. Manual report entry form

### Phase 3 — Public pages
10. Ban tracker public page (stats, map, book list)
11. Advocacy hub (rep lookup, letter templates)
12. Site navigation links

### Phase 4 — Email alerts
13. Weekly digest email service
14. Sync health monitoring

## Out of Scope
- Patron tracking (who contacted which rep)
- Social media sharing cards
- Community testimonials
- Banned Books Week event integration
- Mobile push notifications
