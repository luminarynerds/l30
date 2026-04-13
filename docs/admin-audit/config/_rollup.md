# Config sub-group rollup

## Size distribution
- Total LOC: 8,230 across 13 files
- Min: 243 (AdminAboutUsPage)
- Median: 572 (AdminPersonalizationConfigPage)
- Max: 1,293 (AdminMaterialCostsPage)
- Files over 800 LOC: Material Costs (1293), Semantic Search (1216), Recommendations (1095)

## Pattern distribution
- **settings-form (7):** Features, Personalization, System Limits, Security, Financial, About, Scheduler
- **dashboard (2):** Settings Hub, Semantic Search
- **hybrid (4):** Circulation Rules, Material Costs, Databases, Recommendations
- **list-table / wizard:** none pure

## Shared boilerplate observed
- **10 of 13 pages** import `toast` from `react-hot-toast` and run near-identical try / `setSaving(true)` / `await api.patch` / `toast.success` / catch-Sentry / finally blocks.
- **6 of 13 pages** (Features, Personalization, System Limits, Security, Financial, Scheduler) read from `useOrganizationFeatures()` and PATCH `/organization-features`. Four of those (Security, Financial, Scheduler, parts of Features) persist under `features.configuration.{section}` — the cleanest shared pattern.
- **7 of 13 pages** render a near-identical "banner → cards → reason textarea → save button" skeleton; only 4 actually include the Reason-for-Changes textarea (Features, Personalization, Financial, System Limits).
- **4 of 13 pages** use `AdminShell` (Settings Hub, Material Costs, Databases, Recommendations) while 9 use `StaffLayout` — **layout wrapper drift** across the sub-group.
- **StatCard** is defined inline and duplicated verbatim between Material Costs and Databases.
- **Tabs navigation block** (`<nav className="flex gap-4">` + border-b) is copy-pasted across Material Costs, Databases, Recommendations, Semantic Search, About.
- **Toggle switch JSX** (relative inline-flex h-6 w-11 rounded-full + animated span) copy-pasted ≥12 times across Features, Security, Scheduler, Circulation Rules, Personalization — none have aria-pressed or aria-label.
- **Number-input + label + help-text** block copy-pasted ~30 times.
- **3 pages** (Recommendations, System Limits, Scheduler) re-implement the expanded-sections accordion differently.

## Top refactor opportunities
1. **Extract `<SettingsFormPage>` primitive** + `useConfigurationSection<T>(key, default)` hook — affects 7 pages (Features, Personalization, System Limits, Security, Financial, Scheduler, parts of Circulation Rules). Difficulty: **medium**. Collapses ~3,000 LOC. Start with Security + Scheduler as the pilot pair.
2. **Extract `AdminResourcePage<T>` primitive** (AdminShell + tabs + dashboard slot + filter toolbar + CRUD table + modal slots + react-query wiring) — affects 4 pages (Material Costs, Databases, Recommendations, Semantic Search). Difficulty: **hard**. Collapses ~2,000 LOC.
3. **Extract shared `<StatCard>`, `<AdminTabs>`, `<JobProgressCard>`** into `components/admin/` — affects 6 pages. Difficulty: **easy**. Should land before opportunity #2.
4. **Standardize the layout wrapper on AdminShell** (currently mixed with StaffLayout). Affects all 13. Difficulty: **easy / mechanical**.
5. **Product decision on Circulation Rules and About Us** before touching them: Circulation Rules is a pure mockup with no backend and overlaps Organization Features; About Us is mislabeled and only edits easter eggs. Difficulty: **easy** (product).

## Suggested shared primitives

```ts
// Config section hook — load/save/dirty/reset for features.configuration.{key}
useConfigurationSection<T>(key: string, defaultValue: T): {
  value: T;
  setValue: (v: T) => void;
  dirty: boolean;
  save: (reason?: string) => Promise<void>;
  reset: () => void;
  saving: boolean;
};

// Form primitives
<SettingsFormPage title icon banner sections reasonSupported onSave />
<ToggleRow label description checked onChange ariaLabel />
<NumberField label help min max value onChange error unit />
<SettingsCard icon title description>…</SettingsCard>
<ReasonedSaveBar reason setReason onSave dirty saving />

// Resource page primitives
<AdminResourcePage<T> title tabs queries onRowClick />
<AdminTabs tabs active onChange />
<StatCard title value icon color />
<CrudTable<T> columns actions isLoading data />
<FilterToolbar searchValue onSearch filters addButton />
<JobProgressCard entityType progress status onTrigger />

// Diff / audit primitives (harvested from Financial Config)
<DiffField before after format />
<AuditTrailAccordion entries />
<ChangesSummaryBanner changes fieldLabels />
```

## Broken / anomalies
- **Circulation Rules** has no backend — `handleSave` is a `setTimeout(200)` stub toasting "Preview only — changes not saved (backend pending)". Two buttons toast "Coming soon".
- **About Us** is mislabeled in Settings Hub ("Public about page content") but only edits Cookie-of-Week + Ernie sighting easter eggs.
- **Semantic Search** imports both `PageShell` and `StaffLayout`; `PageShell` is a dead import.
- **Recommendations** has a file-level `/* eslint-disable react-hooks/set-state-in-effect */` — architectural bandaid for server-state mirroring into useState.
- **Settings Hub path mismatch:** Hub links "Site Settings" to `/staff/admin/site-settings`, but `/staff/admin/settings` routes to AdminSettingsHubPage.tsx (the hub itself). The `/staff/admin/site-settings` route points somewhere else (AdminSiteSettingsPage). The hub links to itself via a different path than its own route. Needs verification.
- **StatCard** duplicated verbatim between Material Costs and Databases.
- **Inconsistent error telemetry:** Security and Scheduler do not call `Sentry.captureException` though Features, Financial, System Limits, Personalization do.
- **Layout wrapper drift:** 4 pages use AdminShell, 9 use StaffLayout — no consistency rule.

## Suggested refactor wave order
1. Land shared primitives from opportunity #3 (StatCard, AdminTabs, JobProgressCard) — isolated, testable.
2. Pilot `<SettingsFormPage>` + `useConfigurationSection` on Security + Scheduler (twins).
3. Propagate to Features, Personalization, System Limits, Financial.
4. Product call on Circulation Rules + About Us.
5. `AdminResourcePage<T>` for Material Costs + Databases paired; then Recommendations; then Semantic Search.
6. Mechanical AdminShell/StaffLayout standardization.
