# Staff-Managed Homepage Content — Design

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let library staff manage homepage quick-link tiles and library hours without code changes.

**Architecture:** Two dedicated tables (`homepage_quick_links`, `library_hours` + `library_hours_overrides`) with public read / staff write APIs. One new staff admin page with two tabs. Frontend swaps hardcoded arrays for API-driven content.

**Tech Stack:** FastAPI, SQLAlchemy, PostgreSQL, React, TanStack Query, Tailwind, Lucide icons

---

## Data Model

### `homepage_quick_links`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `label` | varchar(100) | Display text ("Printing", "Job Search") |
| `icon` | varchar(50) | Lucide icon name ("printer", "compass") |
| `url` | varchar(255) | Internal path ("/tech") or external URL |
| `sort_order` | integer | Controls display order |
| `is_active` | boolean, default true | Toggle visibility without deleting |
| `created_by_id` | FK → users | Audit |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Seeded with current 8 hardcoded tiles on migration.

### `library_hours`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `day_of_week` | smallint (0–6) | 0=Sunday, matches JS `getDay()` |
| `open_time` | time | e.g. 09:00 |
| `close_time` | time | e.g. 20:00 |
| `is_closed` | boolean, default false | For days the library is closed |
| `label` | varchar(100) | Optional display override ("Holiday Hours") |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Exactly 7 rows, one per day. Seeded with current hardcoded schedule on migration.

### `library_hours_overrides`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `date` | date, unique | Specific date this override applies to |
| `open_time` | time, nullable | Null if closed |
| `close_time` | time, nullable | Null if closed |
| `is_closed` | boolean, default false | Full-day closure |
| `reason` | varchar(200) | Shown to patrons ("Snow Day", "Thanksgiving") |
| `created_by_id` | FK → users | |
| `created_at` | timestamptz | |

Frontend checks overrides first (by today's date), falls back to weekly schedule.

---

## Backend API

### Quick Links — `prefix="/homepage/quick-links"`

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET `/` | public | none | Active links sorted by `sort_order` |
| GET `/all` | staff | `require_staff` | All links including inactive |
| POST `/` | staff | `require_staff` | Create link |
| PUT `/{id}` | staff | `require_staff` | Update link |
| DELETE `/{id}` | staff | `require_staff` | Delete link |
| PUT `/reorder` | staff | `require_staff` | Bulk reorder `[{id, sort_order}]` |

### Library Hours — `prefix="/library-hours"`

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET `/` | public | none | Weekly schedule + active overrides (next 30 days) |
| GET `/is-open` | public | none | `{is_open, closes_at, reason?}` — replaces hardcoded `isLibraryOpen()` |
| PUT `/weekly` | staff | `require_staff` | Bulk update all 7 days |
| GET `/overrides` | staff | `require_staff` | List all overrides |
| POST `/overrides` | staff | `require_staff` | Add override |
| PUT `/overrides/{id}` | staff | `require_staff` | Edit override |
| DELETE `/overrides/{id}` | staff | `require_staff` | Remove override |

No caching needed — queries are trivially cheap. React Query `staleTime` handles frontend freshness (60s for is-open, 5min for quick links).

---

## Frontend Changes

### HomePage.tsx

1. **Quick links section** (lines 314–333): Replace hardcoded array with `useQuery(['homepage-quick-links'], () => fetchApi('/homepage/quick-links'))`. Map `icon` string to Lucide component via lookup object. Fallback to current hardcoded list if API returns empty.

2. **Hours display**: Replace `isLibraryOpen()` function with `useQuery(['library-is-open'], () => fetchApi('/library-hours/is-open'), { staleTime: 60_000 })`.

### InfoCard.tsx

Replace hardcoded hours schedule with `useQuery(['library-hours'])` data. Render days dynamically from API response.

### CommunityPulse.tsx

Replace `isLibraryOpen()` / `getTodayHours()` with shared query from library-hours API.

### New: StaffHomepageManagerPage.tsx

Single page, two tabs:

**Quick Links tab:**
- Table of current links: icon preview, label, URL, active toggle, sort order
- Drag-to-reorder (or up/down arrows)
- Add / edit / delete
- Icon picker: curated dropdown of ~25–30 library-relevant Lucide icons with visual previews

**Hours tab:**
- Weekly schedule: 7 editable rows (day name, open time, close time, closed toggle)
- Bulk save button
- Overrides section below: upcoming overrides list with add/edit/delete
- Each override: date picker, open/close times (disabled when "closed all day"), reason text

### Curated Icon Set

printer, compass, credit-card, wifi, calendar, heart, message-circle, book-open, search, phone, users, baby, building-2, gavel, graduation-cap, globe, help-circle, package, pen-tool, monitor, cpu, map-pin, clock, coffee, music, palette, bookmark, shield, truck, utensils

### Route

`/staff/homepage` → `StaffHomepageManagerPage` (in StaffRoutes.tsx, behind `RequireAuth`)

---

## Migration

Seed data matches current hardcoded values:

**Quick links (8 rows):**
1. Printing → /tech (printer)
2. Job Search → /business?tab=career (compass)
3. Get a Card → /card-application (credit-card)
4. WiFi & Computers → /tech (wifi)
5. Book a Room → /rooms (calendar) — only shown if meeting_rooms_enabled
6. Community Help → /community (heart)
7. Ask a Librarian → /ask-librarian (message-circle)
8. Life Situations → /help-guide (help-circle)

Note: "Book a Room" has a `requires_feature` consideration. For simplicity, the quick links table does NOT include feature-flag gating — if staff disables meeting rooms, they should also deactivate that quick link. This avoids coupling the two systems.

**Library hours (7 rows):**
- Sun: 9:00–20:00
- Mon–Thu: 9:00–20:00
- Fri–Sat: 10:00–18:00

**No overrides seeded** — staff adds these as needed.

---

## Out of Scope

- Intent service groups (Read & Discover, etc.) — rarely change, feature-flag gated already
- Location/contact info — almost never changes
- Closing quote — cosmetic
- Hero section content — no ask for this
- Page-level section reordering — layout stays fixed in code
