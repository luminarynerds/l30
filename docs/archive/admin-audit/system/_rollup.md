# System sub-group rollup

10 pages, 9 implemented (Seed Library is a dead link). Total LOC across implemented pages: ~5,651.

## Size distribution

| Page              | LOC   | Size class  |
|-------------------|------:|-------------|
| AI Controls       | 1,392 | huge        |
| Link Health       | 1,407 | huge        |
| Cache Metrics     |   809 | large       |
| Monitoring        |   553 | medium      |
| System Health     |   466 | medium      |
| API Status        |   299 | small       |
| Search Engine     |   255 | small       |
| Virus Scan        |   236 | small       |
| Storage           |   234 | small       |
| Seed Library      |     0 | broken      |

The two big files (Link Health, AI Controls) account for ~50% of the sub-group's LOC and hold the highest number of useStates (17 / 22), tabs (6 / 8), and modals.

## Pattern distribution

| Pattern          | Pages                                             |
|------------------|---------------------------------------------------|
| dashboard        | System Health, API Status                         |
| dashboard + tabs | Monitoring, Cache Metrics                         |
| settings-form    | Storage, Search Engine, Virus Scan                |
| hybrid (tabs + CRUD + modals) | Link Health, AI Controls            |

The three settings-form pages are a structural triplet. The two hybrids are god-components. The two pure dashboards and the two small dashboards share a metric-card + status-banner shape.

## Dashboard / metric card patterns

- **No shared `<MetricCard>` exists.** Every dashboard inlines the same div tree:
  `<div rounded-xl p-4 shadow-sm><Icon/><label/><value/><sub/></div>`
  Duplicated 8× in Monitoring, 4× in Cache (overview), ≥4× in Link Health overview, ~10× in AI Controls status tab.
- **No shared `<HealthChip>` / `<StatusBadge>`.** Each page reimplements `getStatusColor(status)` and a coloured pill:
  - System Health: local `statusIcon` + `statusBadge` (best — uses lucide icons + semantic palette)
  - Monitoring: `getStatusColor` + `getSeverityColor`
  - API Status: `getStatusColor` + `getStatusIcon` + `getMethodColor`
  - Link Health: imports `getStatusColor`/`getSeverityColor` from `@/api/link-health-api`
- **Auto-refresh intervals** exist on ONE page (System Health, 15s via `setInterval` inside `useEffect`). Every other dashboard (Monitoring, API Status, Cache, Link Health) is manual-refresh only. No shared polling hook. `useAdminPolling(fn, ms, enabled)` would centralize this and unlock auto-refresh everywhere cheaply.
- **Progress bars** (memory usage in Cache, bar charts in Cache prefixes, hit-rate bars) are hand-rolled divs with inline width styles — 3+ sites of duplication for the same `<ProgressBar value max color/>` primitive.
- **Status banners** (coloured top strip: healthy/degraded/unhealthy) appear on System Health, Monitoring, API Status with the same conditional-bg pattern. Ripe for `<StatusBanner status message detail/>`.

## Shared boilerplate observed

1. **Auth role check**: `useAuth` + `useEffect` + `navigate('/account')` + early return `<></>` — 5 pages copy-paste (Monitoring, APIStatus, Cache, LinkHealth, AI). SystemHealth and the three settings pages skip it entirely, trusting the route guard. Inconsistent.
2. **Raw fetch vs api client**: Monitoring and APIStatus use raw `fetch()` + Authorization header; everything else uses `api` client. Mixed.
3. **Settings-form loader**: the Storage/SearchEngine/VirusScan triplet each have the same effect that pulls a sub-key out of `features.configuration`, the same `handleStringChange`/`handleNumberChange`/`handleToggle`, and the same `handleSave` that PATCHes back the whole features blob. All three are <260 LOC and could share ~80% of their code.
4. **Toast-error fallbacks**: `err.response?.data?.detail || t('...')` in the three settings pages — ripe for an `apiErrorMessage(err, fallback)` util.
5. **Local `SectionCard`/`InputField`/`Label`/`TextArea`/`PrimaryButton`** are only defined inside AI Controls — exactly the form primitives every settings page needs.
6. **`eslint-disable react-hooks/exhaustive-deps`** appears in 4 of the 9 files — consistent signal of awkward data-flow that `useAdminResource`/`useCrudResource` would fix.
7. **Modal dialogs** are hand-rolled (3 in Link Health, 4 edit modals in AI Controls) — no shared `<Modal>` primitive.
8. **`confirm()` browser dialog** for destructive ops (Cache clear, LinkHealth delete) — not a `<ConfirmDialog>`.

## Top refactor opportunities (max 5)

1. **Merge the settings-form triplet (Storage + SearchEngine + VirusScan) under a shared `useOrgFeatureSection<T>(key, defaults)` hook plus `<FormCard>` / `<TextField>` / `<NumberField>` / `<ToggleField>` / `<SelectField>` primitives.** Easiest win, largest LOC-per-hour ratio: ~725 LOC → ~240 LOC, and unlocks consistent behavior (dirty flags, save feedback) everywhere. **This is the #1 refactor opportunity.**
2. **Extract `<MetricCard>` + `<HealthChip>` + `<StatusBanner>` + `<ProgressBar>` + `useAdminPolling`** and land them incrementally across System Health / Monitoring / API Status / Cache / Link Health. Kills ~40% of the verbose JSX in those files and unlocks auto-refresh universally.
3. **Break Link Health into 6 sub-tab components** (`LinkHealthOverview/Broken/Degraded/Alerts/History/Config`) backed by a `useLinkHealthData` hook. Page stays at one route but each file <300 LOC. Its typed API module is already good — pure UI decomposition.
4. **Break AI Controls into 8 tab components and introduce `useCrudResource<T>(basePath)`** for the Guardrails / Models / Limits / Tools tabs. Same list/edit/delete pattern × 4 becomes one generic `<CrudTable>`. Also realign to StaffLayout for consistency.
5. **Normalize the auth/role-check and fetch-client patterns**: one `<RequireRole roles=[...]>` wrapper and a uniform `api` client everywhere. Removes the Monitoring/APIStatus raw-fetch drift and the copy-pasted `useEffect` auth guards.

## Suggested shared primitives

Layout / shells:
- `<AdminDashboardPage title subtitle actions sections />` — header + actions + grid slots
- `<AdminTabbedPage tabs={[{id,label,icon,render}]} activeTab onChange />`
- `<RequireRole roles={['admin','super_admin']}>` wrapper
- `<FormCard title icon>` and `<SectionCard>` (hoist from AI Controls)

Dashboard primitives:
- `<MetricCard label value sub icon color>` — replaces ~30+ inline metric divs
- `<HealthChip status="healthy|degraded|unhealthy|disabled|error">` — replaces 4+ local helpers
- `<StatusBanner status title detail>` — replaces status header block
- `<ProgressBar value max color label/>` — replaces hand-rolled memory/hit-rate bars
- `<MethodBadge method>` — lifts API Status helper

Form primitives (from Storage/Search/Virus triplet + AI Controls locals):
- `<TextField label value onChange hint error mono/>`
- `<NumberField label min max/>`
- `<ToggleField label description/>`
- `<SelectField label options/>`
- `<FormActions onSave saving dirty/>`

Hooks:
- `useAdminPolling(fetcher, intervalMs, enabled)` — wraps the SystemHealth interval pattern
- `useAdminResource<T>(fetcher, deps)` — collapses the fetchX quartet in Monitoring and similar
- `useCrudResource<T>(basePath)` — for the 4 CRUD tabs in AI Controls
- `useOrgFeatureSection<T>(key, defaults)` — the triplet refactor
- `useConfirmDialog()` — replace `window.confirm`

Utilities:
- `lib/format.ts`: `formatBytes`, `formatSeconds`, `formatUptime`, `formatResponseTime` (several duplicated across pages)
- `lib/apiErrors.ts`: `apiErrorMessage(err, fallback)`

## Broken / anomalies

- **Seed Library** (`/staff/admin/seed-library`): sidebar nav link is present but no route is registered in `StaffRoutes.tsx` and no matching page file exists under `src/pages/`. Dead navigation item — either wire up a real page or remove the sidebar entry.
- **AI Controls** uses `AdminShell` while every other System page uses `StaffLayout` — stylistic drift, likely an older layout. Should be unified during refactor.
- **Search Engine** hardcodes `/api/v1/organization-features` instead of `${API_BASE}/organization-features` — inconsistent with its Storage/VirusScan siblings.
- **Monitoring** and **API Status** use raw `fetch()` with manual Authorization headers instead of the `api` client every other page uses.
- **System Health** has no explicit auth check (relies on StaffLayout) while 5 other pages hand-roll a `useAuth` + `useEffect` redirect. Pick one.
- **Link Health** and **AI Controls** both carry multiple `eslint-disable react-hooks/exhaustive-deps` pragmas — dependency-array drift risk.
