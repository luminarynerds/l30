# Social Sharing Feature

**Last updated:** 2026-02-24

## Overview

The social sharing system lets patrons share library resources (books, events, reading lists, author profiles, staff picks) to social media platforms, and gives admins a configuration page to control sharing behavior site-wide.

## Architecture

```
AdminSocialSharingPage ──PUT/GET──► /api/v1/sharing/config ──► social_sharing_config table
                         GET──────► /api/v1/sharing/stats

ShareButton (on resource pages) ──GET──► /api/v1/sharing/config (public, cached)
                                  POST─► /api/v1/sharing/track
```

### Backend

| File | Purpose |
|------|---------|
| `backend/app/models/social_sharing.py` | `SocialSharingConfig`, `ShareEvent`, `ShareStatistics`, `SharePlatform`, `ShareableResourceType` models |
| `backend/app/api/v1/social_sharing.py` | All `/sharing/*` endpoints (config, tracking, stats, analytics) |
| `backend/app/api/v1/registry.py` | Router registration (Community Group) |
| `backend/alembic/versions/016_add_social_sharing_config.py` | Migration for `social_sharing_config` table |

### Frontend

| File | Purpose |
|------|---------|
| `frontend/src/components/ShareButton.tsx` | Share button component used on all resource detail pages |
| `frontend/src/api/utils/share-service.ts` | Share URL generation, clipboard copy, tracking, config fetching, UTM parameter injection |
| `frontend/src/api/share-service.ts` | Barrel re-export |
| `frontend/src/pages/AdminSocialSharingPage.tsx` | Admin config page for managing sharing settings |

## API Endpoints

All endpoints are on the `/api/v1/sharing` prefix.

### Config

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/config` | None (public) | Returns current sharing config. Used by ShareButton via cached `fetchSharingConfig()`. |
| `PUT` | `/config` | Admin | Updates sharing config. Used by AdminSocialSharingPage. |

### Tracking

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/track?resource_type=&resource_id=&platform=` | User | Records a share event and increments platform-specific counters in `share_statistics`. |

### Stats

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/stats` | Admin | Aggregate stats for admin dashboard (today/week/month counts, platform breakdown, top shared items). |
| `GET` | `/stats/{resource_type}/{resource_id}` | None | Per-resource share counts (used by ShareButton to show share count badges). |

### Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/analytics/top-shared` | None | Top shared resources, optionally filtered by type. |
| `GET` | `/analytics/platform-breakdown` | None | Share counts broken down by platform with percentages. |
| `GET` | `/user/share-history` | User | Paginated share history for the current user. |

## Database Tables

### `social_sharing_config`

Singleton table (single row, id=1). Seeded by migration 016.

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `sharing_enabled` | boolean | true | Master toggle for all sharing |
| `share_buttons_enabled` | boolean | true | Show/hide share buttons |
| `share_counts_enabled` | boolean | true | Show/hide share count badges |
| `linkedin_enabled` | boolean | true | Enable LinkedIn sharing |
| `pinterest_enabled` | boolean | false | Enable Pinterest sharing |
| `email_enabled` | boolean | true | Enable email sharing |
| `copy_link_enabled` | boolean | true | Enable copy-link sharing |
| `utm_tracking_enabled` | boolean | false | Append UTM params to share URLs |
| `utm_source` | varchar(200) | null | UTM source parameter value |
| `utm_medium` | varchar(200) | null | UTM medium parameter value |
| `default_message_template` | text | null | Custom share message template |
| `twitter_handle` | varchar(100) | null | Library Twitter handle for mentions |
| `facebook_app_id` | varchar(100) | null | Facebook app ID for share dialog |
| `og_default_image` | varchar(500) | null | Default Open Graph image URL |
| `updated_by_id` | integer (FK) | null | Last admin who saved config |

### `share_events`

Individual share event log.

| Column | Type | Description |
|--------|------|-------------|
| `user_id` | integer (FK) | User who shared |
| `resource_type` | enum | book, event, reading_list, author_profile, staff_pick |
| `resource_id` | integer | ID of shared resource |
| `platform` | enum | facebook, twitter, linkedin, reddit, email, copy_link, whatsapp, telegram |
| `is_public_resource` | boolean | Was the resource public at time of share |
| `shared_at` | timestamptz | When the share occurred |

### `share_statistics`

Denormalized aggregate counters per resource (updated on each share event for fast reads).

## ShareButton Behavior

The `ShareButton` component:

1. **On mount**: Fetches `SharingConfig` via `fetchSharingConfig()` (5-minute in-memory cache)
2. **Platform filtering**: Computes `enabledPlatforms` by filtering the `platforms` prop against config toggles (`linkedin_enabled`, `email_enabled`, etc.)
3. **Global toggles**: Returns `null` (renders nothing) if `sharing_enabled` or `share_buttons_enabled` is false
4. **Count display**: Only shows share counts if `share_counts_enabled` is true in config
5. **UTM injection**: When `utm_tracking_enabled` is true, `shareResource()` appends `utm_source`, `utm_medium`, and `utm_campaign` (platform name) to the share URL before opening

### Supported platforms

facebook, twitter, linkedin, reddit, email, copy_link, whatsapp, telegram

Default set (when no `platforms` prop provided): copy_link, facebook, twitter, email

## Admin Configuration Page

Located at `/admin/social-sharing`. Provides toggles for:

- Master sharing on/off
- Share buttons visibility
- Share count display
- Per-platform enable/disable (LinkedIn, Pinterest, Email, Copy Link)
- UTM tracking with source/medium fields
- Twitter handle and Facebook App ID
- Default OG image URL

Settings persist to PostgreSQL via `PUT /api/v1/sharing/config` and survive page refresh/restart.

The page also displays aggregate sharing statistics (shares today/this week/this month, platform breakdown, most shared items) from `GET /api/v1/sharing/stats`.
