# Integrations sub-group rollup

5 pages: SIP2, EDI, Z39.50, Library Migration (Migration Project), Quick Import.

## Size distribution
| Page | LOC | Shape |
|---|---|---|
| Quick Import | 177 | Read-only history table |
| SIP2 | 386 | Single org-features form |
| Z39.50 | 529 | CRUD list + modal |
| EDI | 686 | CRUD list + modal + tabs |
| Library Migration | 700 | 6-phase wizard |

Median 529 LOC, total ~2,478 LOC. Two pages >600 LOC are the primary refactor targets.

## Pattern distribution
- **CRUD list + modal form:** EDI, Z39.50 (2)
- **Single org-features form:** SIP2 (1)
- **Multi-step wizard:** Library Migration (1)
- **Read-only list + external CTA:** Quick Import (1)

No two pages share a wrapper; each re-does fetch / error / loading idioms from scratch.

## Test-connection pattern

| Page | Has test? | Endpoint | Button UX | Result display | State shape |
|---|---|---|---|---|---|
| SIP2 | No | — | — | — | — |
| EDI | Yes | `ediApi.testEDIConnection(vendorId)` | `TestTube2` → `Loader2` per-row | **toast only** | `isTesting: number\|null` |
| Z39.50 | Yes | `z3950AdminApi.test(id)` | `Zap` → `Loader2` per-row | **toast + persisted** `last_test_success`/`last_tested_at` + check/X on card | `testingId: number\|null` |
| Migration Project | No | — | — | — | — |
| Quick Import | No | — | — | — | — |

Both implementations use identical `id | null` state shape and per-row icon swap but share zero code. **Z39.50 is the reference pattern** — result persisted server-side and surfaced on the card, not just transient toast. EDI should adopt this model.

Proposed hook: `useTestConnection<Id>(testFn: (id: Id) => Promise<TestResult>, { onSuccess? }): { testingId, test, lastResult }`.

## Secret-input pattern
- **SIP2:** TLS cert/key *paths* as plaintext strings. No masking, no show/hide.
- **EDI:** Transport password/credentials **not exposed in modal form at all** — form is missing fields from `VendorEDIProfileCreate`, so edits silently drop data.
- **Z39.50:** `<input type="password">` + "leave blank to keep existing" hint on edit. Hydrated as empty string; no "****" indicator; no show/hide toggle.
- **Migration pages:** no secrets.

No consistent masking primitive. No show/hide toggle anywhere. No "****" placeholder indicating a stored value exists.

## Shared boilerplate observed
1. Modal form scaffolding — overlay + card + header/body/footer + Cancel/Save (EDI + Z39.50 both reimplement)
2. Per-row action cluster — test/edit/delete/toggle (EDI, Z39.50)
3. Empty-state card — icon + heading + description + CTA (4 of 5 pages)
4. Status pill/badge — rounded colored text (all 5 pages, 3 different color functions)
5. Form field — labeled text/number/select with `w-full px-3 py-2 border rounded-lg` (hundreds of repetitions)
6. Toggle switch — 11×6 pill with translate-x (SIP2 4×, Z39.50 1×)
7. Spinner-in-button — disabled button swapping icon for `Loader2 animate-spin` (every page)
8. Fetch-then-set — useCallback fetcher + useState loading + try/catch/toast (4 of 5 pages)

## Top refactor opportunities
1. **Extract `<IntegrationCrudPage>` primitive** covering list + modal form + test-connection + delete, then adopt for EDI and Z39.50. Biggest LOC win (~400 lines saved) and forces a single modal-form idiom. Difficulty: medium.
2. **Extract `useTestConnection(testFn, {onSuccess})` + `<TestConnectionButton>`**, standardizing on Z39.50's server-persisted result model. Difficulty: easy.
3. **Extract `<SecretField>`** with show/hide toggle + "stored, leave blank to keep" affordance + never-hydrate-into-state. Apply to Z39.50 now; wire into EDI once missing credential fields are added. Difficulty: easy.
4. **Split MigrationProjectPage (700 LOC)** into `<ProjectList>`, `<CreateProjectForm>`, `<PhaseStepper>`, `<PhasePanel>`. Fix the broken `/staff/admin/migration-project` route and the stray in-JSX eslint-disable comment on line 497. Difficulty: hard.
5. **Unify error UX:** replace `setError + banner` in the two migration pages with toast (matching SIP2/EDI/Z39.50), and standardize on `ConfirmDialog` over `window.confirm`. Difficulty: easy.

## Suggested shared primitives
- `AdminIntegrationSettingsPage({ name, icon, fields, onLoad, onSave, testConnection? })` — SIP2-style org-features forms.
- `AdminCrudIntegrationPage<T>({ list, itemShape, formSchema, api: {list,create,update,delete,test?} })` — EDI/Z39.50-style pages.
- `useTestConnection<Id>(testFn)` → `{ testingId, test, lastResult }`.
- `useCrudList<T>(api)` → `{ items, loading, refresh, create, update, remove }`.
- `<TestConnectionButton id iconIdle iconBusy onTest />`.
- `<SecretField name label storedHint />` — wraps `<input type="password">` with show/hide + stored-placeholder.
- `<FormModal title open onClose onSave saving>` — modal shell shared by EDI + Z39.50.
- `<StatusBadge status colorMap>` — replaces 3 copies of status-color switches.
- `<FieldGrid>` + `<TextField>/<NumberField>/<SelectField>/<ToggleRow>` — replaces ~40% of JSX in these pages.
- `usePolling(fn, shouldPoll, intervalMs, { maxDurationMs })` — Migration Project.

## Broken / anomalies
- **Library Migration — BROKEN sidebar link.** Sidebar → `/staff/admin/migration-project`; no such route. Only `/admin/migration-project` exists in legacy AdminRoutes.tsx. Click 404s.
- **MigrationProjectPage.tsx line 497** — `// eslint-disable-next-line …` comment sits in JSX text position; renders into DOM or is silently stripped. Bug.
- **EDI modal form data loss** — `AdminEDISettingsPage.tsx` lines 568-658 omit most `VendorEDIProfileCreate` fields (no credentials, no supports_* toggles, no retry/interval, no automation flags). Edits send partial payloads.
- **Motion policy drift** — EDI + Migration Project use `animate-spin` without `motion-safe:` prefix. SIP2 + Z39.50 use `motion-safe:animate-spin` correctly.
- **Quick Import** — uses `window.location.href` instead of `navigate()`; zero i18n coverage; only page without useTranslation.
- **Migration Project** — bespoke error banner instead of toast; `window.confirm` instead of ConfirmDialog.
- **SIP2 default** — `sip2_institution_id: 'LSC'` and library name hardcoded to legacy brand; should come from org config.
- **Feature overlap** — `/staff/admin/migration` and `/staff/admin/migration-project` both called "Migration", both show history, both start new migrations via different flows. Needs IA decision before refactor.
