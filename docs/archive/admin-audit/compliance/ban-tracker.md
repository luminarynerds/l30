# Ban Tracker
Path: /staff/admin/ban-tracker   File: src/pages/AdminBanTrackerPage.tsx   LOC: 1540

## Shape
- Primary pattern: 3-tab SPA (matches / all reports / letter templates) + stats header + sync section + CRUD modals for reports and templates
- Auth wrapper: `StaffLayout` + inline role gate (`admin|super_admin|staff`)
- Layout wrapper: `StaffLayout title="Ban Tracker"`
- Top-level hooks: `useAuth`, `useTranslation`, ~25x `useState` (stats, tab, matches, reports + filters + form + paging, templates + form + edit state, sync)
- Custom hooks: none
- Sub-components in same file: `StatCard`, `TabButton`, `MatchesTab`, `AllReportsTab`, `LetterTemplatesTab`, report/template form bodies — roughly 800+ LOC of sub-components

## API surface
- `GET {API_BASE}/ban-tracker/reports/stats`
- `GET {API_BASE}/ban-tracker/reports/matches`
- `GET {API_BASE}/ban-tracker/reports?search=&state=&ban_type=&page=&per_page=`
- `POST {API_BASE}/ban-tracker/reports`
- `GET {API_BASE}/ban-tracker/alerts/count`
- `POST {API_BASE}/ban-tracker/alerts/mark-all-seen`
- `GET {API_BASE}/ban-tracker/sync/status`, `POST {API_BASE}/ban-tracker/sync`
- `GET/POST/PUT/DELETE {API_BASE}/advocacy/letter-templates(/:id)`
- Fetch mechanism: `@/lib/api-client` wrapper (`api.get/post/put/delete`) — the ONLY compliance page using a client wrapper (others use raw `fetch`)
- Error handling: try/catch with optional message extraction — consistent pattern
- Loading pattern: per-tab loading flags (`statsLoading`, `matchesLoading`, `reportsLoading`, `templatesLoading`, `syncing`, `reportSubmitting`, `templateSubmitting`)

## Duplication signals
- Largest admin page by LOC (1540), but internally it already demonstrates the refactor pattern the rest of compliance needs: `StatCard` and `TabButton` are extracted, and each tab is its own component with prop-drilled state. This is the healthiest structure in the group.
- `banTypeBadgeClasses` / `targetLevelBadgeClasses` / `REASON_LABELS` / `SOURCE_LABELS` / `formatReason` / `formatSource` / `formatDate` are all local — copies of patterns scattered through other compliance pages
- Ban report form vs LE create form vs PR create form — same modal shell, different fields
- `US_STATES` / `BAN_TYPES` / `TARGET_LEVELS` / `REASON_CATEGORIES` hardcoded at module top — should be in shared constants module

## Smells
- 25+ useState calls in one parent component → state thrashing; could move per-tab state into the tab sub-components
- Prop drilling to `AllReportsTab` is extensive (~16 props including form, filters, pagination, submit handlers)
- Sync polling uses naive `setTimeout(..., 3000)` instead of real polling
- Fake `any` escapes via `(err as { message?: string })?.message` everywhere
- `confirm('Delete this letter template? ...')` is not i18n'd and uses native `confirm()` instead of shared modal
- Stats Header is duplicated structurally with every other compliance page
- Eslint disable at top of file (`/* eslint-disable jsx-a11y/click-events-have-key-events */`) — accessibility debt

## Refactor difficulty: hard

## Notes
- The "advocacy/letter-templates" endpoint leaks in here (outside `/ban-tracker/...`) — this page straddles two features. A true refactor would lift Letter Templates into its own admin page or a separate settings panel. The existing sub-component split is a good starting scaffold; the next step is moving each tab into its own file under `features/ban-tracker/`.
