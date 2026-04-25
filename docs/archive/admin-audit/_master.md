# Admin Pages Audit — Master Rollup

**Scope:** All 50 pages in the Admin category of the L30 staff sidebar, across 7 sub-groups. Source of per-page scorecards: `/opt/l30/docs/admin-audit/{config,people,communications,system,compliance,integrations,emergency}/`.

## Sub-group totals

| Sub-group | Pages | LOC | Biggest file | Rollup |
|---|---|---|---|---|
| Config | 13 | ~8,230 | Material Costs (1,293) | [config/_rollup.md](config/_rollup.md) |
| People | 5 | ~3,315 | Users (~1,590 across 9 files) | [people/_rollup.md](people/_rollup.md) |
| Communications | 5 | ~2,817 | Email Notifications (906) | [communications/_rollup.md](communications/_rollup.md) |
| System | 10 | ~5,651 | Link Health (1,407), AI Controls (1,392) | [system/_rollup.md](system/_rollup.md) |
| Compliance | 6 | ~5,035 | Ban Tracker (1,540), Law Enforcement (1,312) | [compliance/_rollup.md](compliance/_rollup.md) |
| Integrations | 5 | ~2,478 | Migration Project (700), EDI (686) | [integrations/_rollup.md](integrations/_rollup.md) |
| Emergency | 6 | ~2,861 | Community Hubs (599) | [emergency/_rollup.md](emergency/_rollup.md) |
| **Total** | **50** | **~30,387** | | |

Top 10 biggest files account for ~12,000 LOC (~40% of the total). Six files are over 1,000 LOC.

## Cross-group primitives (consolidated)

Every sub-group independently proposed a version of the same handful of primitives. Consolidated set — design once, adopt across all groups:

### Layout & scaffolding
- `<AdminPageShell>` — single canonical wrapper replacing the current AdminShell/StaffLayout drift
- `<AdminTabs>` — replaces ~7 independent copies of the `<nav className="flex gap-4">` tab bar (Material Costs, Databases, Recommendations, Semantic Search, Monitoring, Cache, CIPA, State Compliance, Ban Tracker, Unified Compliance)
- `<PageHeaderWithRefresh>` — title/subtitle + refresh button; appears in 10+ pages
- `<StatCard>` / `<StatGrid>` — currently defined inline and **verbatim-duplicated** between Material Costs and Databases; reimplemented separately in System (System Health, Monitoring, Cache, API Status, Link Health) and Compliance (27+ inline stat cards across 6 pages)

### Settings-form family (affects ~20 pages)
- `useConfigurationSection<T>(key, defaults)` — load / save / dirty / reset for `features.configuration.{key}`; canonical seed pages are Security + Scheduler
- `<SettingsFormPage>` — banner + cards + reason textarea + save bar
- `<ToggleRow>`, `<NumberField>`, `<TextField>`, `<SelectField>` — replace hundreds of repetitions of the same label/input block; toggles currently lack `aria-pressed`/`aria-label` everywhere
- `<ReasonedSaveBar>` — reason + save button, disabled when clean
- `<DiffField>` / `<AuditTrailAccordion>` / `<ChangesSummaryBanner>` — **harvested from Financial Config** (best UX in Config); Law Enforcement has the only real audit-log timeline and should converge on the same primitive

### CRUD / resource pages (affects ~10 pages)
- `AdminResourcePage<T>` — tabs + dashboard slot + filter toolbar + CRUD table + modal slots + react-query wiring. Seeds: Material Costs ⇔ Databases (structural twins)
- `<CrudTable<T>>`, `<FilterToolbar>`, `<FormModal>` — Integrations (EDI, Z39.50), Compliance (Law Enforcement, Public Records, Ban Tracker), Emergency (Closures, Recovery, Community Hubs)
- `useCrudList<T>(api)` → `{ items, loading, refresh, create, update, remove }`

### Integration family
- `useTestConnection<Id>(testFn)` — reference pattern is **Z39.50** (result persisted server-side, surfaced on card). EDI currently only toasts.
- `<TestConnectionButton>`, `<SecretField>` (show/hide + "stored — leave blank to keep" + never-hydrate-into-state), `<StatusBadge>` (replaces 3 different `statusColor` switch helpers)

### Dashboard / monitoring
- `useAdminPolling(endpoint, intervalMs, { maxDurationMs })` — System Health is the only page with real polling; Migration Project has uncapped polling; several others should have it
- `<MetricCard>`, `<HealthChip status="ok|warn|err">`, `<JobProgressCard>` — System (9 pages) + Config/Semantic Search

### Emergency
- `<EmergencyCrudPage>` shell + `<FormModal>` — 6 Emergency pages duplicate an identical auth-guard useEffect, full-screen `Loader2`, back-chevron header, and modal overlay chrome 7 times

## Top refactor opportunities (cross-group, ordered by leverage)

1. **Land the primitive library first** — `<StatCard>`, `<AdminTabs>`, `<PageHeaderWithRefresh>`, `<StatusBadge>`, `<FormModal>`, `<HealthChip>`. Self-contained, testable in isolation, unblocks every downstream wave. **Easy.** Touches every group.

2. **Settings-form wave** — `useConfigurationSection<T>` + `<SettingsFormPage>` + `<ToggleRow>/<NumberField>`. Pilot on Security + Scheduler (structural twins). Then propagate to Features, Personalization, System Limits, Financial, SIP2, Storage, Search Engine, Virus Scan, Communications settings pages, parts of Circulation Rules. **Medium. Collapses ~4,000 LOC across ~15 pages.**

3. **CRUD wave** — `AdminResourcePage<T>` + `<CrudTable<T>>` + `<FormModal>`. Pilot on Material Costs ⇔ Databases; then Recommendations, Semantic Search, Z39.50, EDI, Law Enforcement, Public Records, Ban Tracker, Users, Staff Mgmt, Beta Invites, Emergency CRUD pages. **Hard. Collapses ~5,000 LOC across ~12 pages.**

4. **Port Financial Config's diff/audit UX backward** — `<DiffField>` + `<AuditTrailAccordion>` + `<ChangesSummaryBanner>`. Add to Security, Scheduler, Features, Personalization, and Law Enforcement's existing audit tab. **Medium.** UX win, not a LOC win.

5. **Split the giants** — Ban Tracker (1,540), Link Health (1,407), AI Controls (1,392), Law Enforcement (1,312), Material Costs (1,293), Semantic Search (1,216), Recommendations (1,095). All should be split per-tab/per-section after the primitive library lands. **Hard.** Do these after the primitive library is stable — splitting without shared primitives just moves the sprawl around.

## Cross-cutting bugs and broken links

Surfaced during the audit; worth triaging independently of the refactor:

### Dead routes / sidebar drift
- **Seed Library** (System) — sidebar links to `/staff/admin/seed-library`; no route, no page file. **404.**
- **Library Migration** (Integrations) — sidebar → `/staff/admin/migration-project`; actual route is `/admin/migration-project` in legacy AdminRoutes.tsx. **404.**
- **Emergency** — 5 orphan pages registered in `public.tsx` but missing from the sidebar: OfflineMode (537), PaperBackup (439), DataSync (435), Cascade (721), ServicePriority (536). **2,668 LOC of unreachable code.**
- **Settings Hub path mismatch** — Hub tile for "Site Settings" → `/staff/admin/site-settings`, but the hub's own route is `/staff/admin/settings` (AdminSettingsHubPage). Needs verification that `/staff/admin/site-settings` resolves somewhere meaningful.
- **Unified Compliance** — 4 of 5 tab buttons are dead `<span>` placeholders with no onClick; 2 quick-link tiles point to nonexistent routes; **no role gate at all**.

### Mock / stub pages
- **Circulation Rules** (Config) — `handleSave` is a `setTimeout(200)` stub; two buttons toast "Coming soon". Pure mockup.
- **Patron Settings + Staff Settings** (People) — UI-only, no API wiring, saves toast "Preview only".
- **Insurance + Assessment** (Emergency) — "API call would go here" comments; front-end stubs.
- **Recovery** (Emergency) — stubbed loader, always shows empty state.

### Real bugs
- **EDI modal drops most fields** — `AdminEDISettingsPage.tsx` 568-658 omits credentials, supports_* toggles, retry/interval, automation flags from the form. **Edits send partial payloads.**
- **Email Notifications leaks `test_email_address`** into the persisted PATCH payload and double-fetches on save.
- **Email Marketing** — no client-side role check at all.
- **Social Sharing** — reuses SMS's i18n toast key.
- **Community Hubs** — hardcodes `branch_id: 1`.
- **Insurance** (Emergency) — mislabels `agent_phone` → `agent_email`.
- **MigrationProjectPage.tsx:497** — `// eslint-disable-next-line` comment in JSX text position; renders into DOM or is silently stripped.
- **CIPA** — hardcoded `/api/v1/cipa/...` path; siblings use `${API_BASE}`. Survives in one env and breaks in another.
- **SIP2 default** — `sip2_institution_id: 'LSC'` and legacy library name hardcoded; post-rebrand drift.
- **Recommendations** — file-level `/* eslint-disable react-hooks/set-state-in-effect */` covering a server-state-mirrored-into-useState anti-pattern.

### Drift
- **Layout wrapper drift:** AdminShell (4 Config pages, Users) vs StaffLayout (everywhere else). No rule.
- **Error telemetry drift:** Features / Financial / System Limits / Personalization call Sentry; Security / Scheduler / Storage / Search Engine / Virus Scan do not.
- **Fetch mechanism drift:** System has raw `fetch` in Monitoring/APIStatus vs `api` client elsewhere. Compliance is 5/6 raw fetch (Ban Tracker is the only api-client user). Config has `api.patch` vs raw fetch (About Us).
- **Motion policy drift:** `animate-spin` without `motion-safe:` prefix on ~8 Migration Project spinners, 2 Quick Import, others across EDI.
- **Role gating drift:** Community Hubs drops "manager" without explanation vs peers.

## Suggested wave order

1. **Wave 0 — triage the broken stuff.** Fix the dead sidebar links (Seed Library, Library Migration) or remove them. Decide fate of mock pages (Circulation Rules, Patron/Staff Settings, Insurance/Assessment/Recovery stubs). Decide whether Emergency orphans are reachable on purpose. No shared-primitive work yet.
2. **Wave 1 — primitive library.** `<StatCard>`, `<AdminTabs>`, `<PageHeaderWithRefresh>`, `<StatusBadge>`, `<HealthChip>`, `<FormModal>`. Ship to `components/admin/`. No consumer migrations yet.
3. **Wave 2 — settings-form pilot.** `useConfigurationSection<T>` + `<SettingsFormPage>` on Security + Scheduler. Prove the primitives.
4. **Wave 3 — settings-form propagation.** Features, Personalization, System Limits, Financial, SIP2, Storage, Search Engine, Virus Scan, Comms settings pages.
5. **Wave 4 — CRUD pilot.** `AdminResourcePage<T>` on Material Costs ⇔ Databases. Prove it.
6. **Wave 5 — CRUD propagation.** Recommendations, Semantic Search, Z39.50, EDI, Law Enforcement, Public Records, Ban Tracker, Users, Staff Mgmt, Emergency CRUD pages.
7. **Wave 6 — harvest Financial Config's diff/audit UX** into shared primitives and backport to settings-form consumers and Law Enforcement.
8. **Wave 7 — split the giants** that still need splitting after all primitives are available.
9. **Wave 8 — mechanical cleanup.** Layout wrapper standardization, Sentry-coverage normalization, raw-fetch → api-client, motion-safe prefix sweep.

## Next step

Present this master rollup to the user. Before starting any refactor wave, pair on:
- Which "broken" items to drop vs. fix (Wave 0 scope).
- Whether to pilot Wave 1 primitives in a separate feature branch or land them incrementally on main.
- Whether the CRUD primitive (`AdminResourcePage<T>`) should wrap react-query directly or be transport-agnostic.
