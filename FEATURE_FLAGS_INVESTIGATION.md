# Feature Flags Investigation

## Summary

**The feature flags system is partially real and partially cosmetic.** The infrastructure (database, API, admin UI, React context) is genuine and functional, but **9 out of 12 organization-level flags are never actually checked** — they can be toggled on the staff page but have zero effect on what users see or can access. Additionally, the staff toggle page itself has a HTTP method mismatch bug that prevents toggles from working.

---

## What Works

### Flags that actually gate functionality (3 of 12):

| Flag | Frontend Enforcement | Backend Enforcement |
|------|---------------------|---------------------|
| `seed_library_enabled` | `RequireFeature` on routes, navigation conditionally shown in `Layout.tsx`, filtered in `AIToolsPage.tsx` | `require_seed_library_enabled` dependency on all `/cannabis/*` routes |
| `banned_books_tracking_enabled` | `RequireFeature`/`withFeature` on routes in `legal.tsx` and `StaffRoutes.tsx` | `_check_banned_books_feature()` called in every `book_challenges.py` endpoint |
| `self_checkout_enabled` | Conditionally shows/hides Self-Checkout tab in `AccountPage.tsx` | Indirectly gated via `SIP2_ENABLED` env var |

### Infrastructure flags (env-based) that work:

These are separate from the organization-level flags and do gate real functionality:
- `SMS_ENABLED` — silently no-ops SMS sends when disabled
- `SCHEDULER_ENABLED` — skips background job initialization
- `OVERDRIVE_ENABLED` — 403s all OverDrive API routes
- `SIP2_ENABLED` — prevents SIP2 server startup
- `VIRUS_SCAN_ENABLED` — skips ClamAV scanning
- `PII_ENCRYPTION_ENABLED` — controls PII encryption behavior

---

## What Doesn't Work

### Flags that exist but gate NOTHING (9 of 12):

| Flag | What it should gate | Actual enforcement |
|------|--------------------|--------------------|
| `gamification_enabled` | Badges, points, achievements, leaderboards | **None.** `/learning/gamification/*` routes have zero flag checks. Frontend routes to `/reading-challenge` are ungated. Only appears in a test comment: `// {features.gamification_enabled && <GamificationWidget />}` |
| `reading_programs_enabled` | Reading challenges, progress tracking | **None.** `/reading-programs/*` routes (1800+ lines) have zero flag checks. Frontend route is ungated. |
| `board_features_enabled` | Board members, meetings, motions | **None.** No conditional rendering or route guards anywhere. Only in a test comment. |
| `training_modules_enabled` | Online courses and training | **None.** Staff training routes (`/staff/training`) are ungated. Frontend `StaffRoutes.tsx` has no `RequireFeature` wrapper. |
| `community_features_enabled` | Community staff profiles, events | **None.** `/community/*` routes have zero flag checks. |
| `email_notifications_enabled` | Automated patron notifications | **Display only.** Admin dashboard shows "Enabled"/"Disabled" text and a warning banner, but email sending logic doesn't check this flag. |
| `ernie_sightings_enabled` | Ernie the ghost sightings | **None.** `/community/ernie-sightings/*` endpoints have zero flag checks. |
| `cookie_of_week_enabled` | Weekly cookie program | **None.** `/community/cookie-of-week/*` endpoints have zero flag checks. |
| `patron_portal_enabled` | Public-facing patron portal | **None.** No conditional rendering or route protection found anywhere. |

### The test comment is telling

In `stateManagementBestPractices.test.ts:516-517`:
```typescript
// {features.gamification_enabled && <GamificationWidget />}
// {features.board_features_enabled && <BoardManagementSection />}
```

These are **commented-out examples** showing the pattern that _should_ be used but was never actually implemented in real components.

---

## Critical Bug: Staff Feature Flags Page Can't Save

The `StaffFeatureFlagsPage.tsx` (line 108) and 5 other admin pages send:
```typescript
await api.patch('/api/v1/organization-features', { [featureKey]: !currentValue })
```

But the backend (`organization_features.py:45`) only defines:
```python
@router.put("", response_model=OrganizationFeaturesResponse)
```

**There is no `@router.patch` endpoint.** This means toggling any flag from the staff UI sends an HTTP `PATCH` request to a `PUT`-only endpoint, which would return **405 Method Not Allowed**. The only page that works is `AdminOrganizationFeaturesPage.tsx` which correctly uses `api.put`.

### Affected pages:
- `StaffFeatureFlagsPage.tsx` — main toggle UI
- `StaffFeatureFlagsModal.tsx` — modal variant
- `AdminFinancialConfigPage.tsx`
- `AdminEmailNotificationConfigPage.tsx`
- `AdminSystemLimitsPage.tsx`
- `AdminPersonalizationConfigPage.tsx`

---

## Architecture Assessment

### What's real:
- **Database table** — `organization_features` has a proper migration, singleton pattern, audit trail
- **Backend service** — `OrganizationFeaturesService` with proper CRUD, graceful degradation, and `is_feature_enabled()` helper
- **API endpoints** — GET (public), PUT (admin), and per-feature check endpoint all work
- **React context** — `OrganizationFeaturesProvider` fetches flags at app init, provides hook
- **Admin UI** — Full-featured toggle page with grouped flags, loading states, success/error messages
- **`RequireFeature` component** — properly redirects to 404 when feature is disabled
- **Backend dependency guards** — `require_seed_library_enabled` pattern works correctly

### What's cosmetic:
- **9 of 12 toggle switches** on the staff page update the database but the values are never read by any feature code
- **The toggle page itself** can't save due to PATCH/PUT mismatch
- **The admin dashboard** shows "Feature Flag Sync: Healthy" regardless of whether flags actually do anything

---

## Conclusion

The feature flags system has solid plumbing — the database, service layer, API, context provider, and `RequireFeature` component all work correctly. But the implementation is incomplete: only 3 flags (`seed_library_enabled`, `banned_books_tracking_enabled`, `self_checkout_enabled`) are actually wired up to gate features. The remaining 9 flags are stored and displayed but never consulted when rendering pages or handling API requests. The staff toggle page also has a PATCH vs PUT bug that would prevent saving changes entirely.
