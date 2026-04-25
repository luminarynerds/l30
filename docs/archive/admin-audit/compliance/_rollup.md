# Compliance sub-group rollup

6 admin pages, ~5035 LOC total. Dominated by two giants (LE 1312 + Ban Tracker 1540 = 57% of total LOC).

## Size distribution
| Page | LOC | Shape |
| --- | --- | --- |
| CIPA | 519 | 4-mode dashboard |
| State Compliance | 503 | 4-mode dashboard + master-detail |
| Public Records | 561 | List + stats + create modal |
| Unified Compliance | 600 | Dashboard + broken tabs + quick-links |
| Law Enforcement | **1312** | List + slide-over (3 tabs) + create + workflow modals |
| Ban Tracker | **1540** | 3-tab SPA + 2 CRUD forms + sync — LARGEST admin page |

Law Enforcement (1312) and Ban Tracker (1540) together carry most of the complexity. Both are paginated resource managers with modals and tabs; Ban Tracker already extracts sub-components (StatCard, TabButton, MatchesTab, AllReportsTab, LetterTemplatesTab), Law Enforcement does not.

## Pattern distribution
- **4 pages** use a `viewMode` / `activeTab` string union (CIPA, State Compliance, Unified Compliance, Ban Tracker). Three reinvent the pill-bar; Unified uses underline tabs.
- **3 pages** are list + pagination + status filter (Public Records, Law Enforcement; Ban Tracker inside the "all reports" tab).
- **2 pages** are master-detail (State Compliance via card-pair, Law Enforcement via slide-over).
- **1 page** is a pure KPI dashboard with quick-link tiles (Unified Compliance).

## Unified Compliance analysis
It does NOT consolidate the other compliance pages. The overview tab is a real KPI dashboard backed by a typed API client (`@/api/unified-compliance-api`), but the other four tabs — violations, incidents, audit-trail, reports — render styled `<span>` elements labeled like buttons that have no onClick and no Link wrapper. They are dead placeholders. The bottom Quick Actions tiles use `<Link>`s, but two of them (`/staff/admin/compliance/cipa`, `/staff/admin/compliance/policies`) don't match the real routes (`/staff/admin/cipa`, no policies route in this group). It is also the only compliance page with no role gate. Treat it as "KPI rollup + broken tabs" — cheapest fix is deleting the dead tabs and fixing the quick-link hrefs.

## Audit-log display patterns
Two real audit-log renderers exist, both unique and not shared:
- **Law Enforcement** (LE detail panel > audit tab): SVG timeline with orange dots on a vertical rule, per-entry card with action/actor/actor_role/change_summary + timestamp.
- **Unified Compliance** (audit-trail tab): placeholder stub (dead affordance).

State Compliance's "alerts" list and Public Records' status column both behave like mini audit entries but aren't explicitly modeled as audit logs. Any future shared `<AuditTimeline>` primitive should model: timestamp, actor, actor_role, action, change_summary, and (optionally) details JSON.

## Shared boilerplate observed
Across all 6 files, the following is near-verbatim duplicate:
1. **Role gate + authLoading spinner** block (CIPA, State Compliance, PR, LE) — 4 copies.
2. **`StaffLayout` title + h1 + subtitle + Refresh button** page header — 5 copies (Ban Tracker is the only variation, using its own icon+text header).
3. **Stat-card** (icon + uppercase label + value + sub-value) — 8x in CIPA, 4x in State Compliance, 6x in PR, 5x in LE, 4x in Ban Tracker (extracted as `StatCard`); ~27 inline copies + 1 extraction.
4. **View-toggle pill bar** (`bg-lsc-cream ... rounded-xl w-fit` with mapped buttons) — CIPA + State Compliance byte-identical; Ban Tracker has its own `TabButton`; Unified uses underline tabs.
5. **Pagination footer** (`Page X of Y` + chevron buttons) — PR and LE byte-identical.
6. **Create modal shell** (fixed inset + sticky header with X + body + footer with Cancel/Save) — PR, LE, Ban Tracker report form, Ban Tracker template form: 4 copies.
7. **`getStatusColor` / `getPriorityColor` / `getConfidentialityColor`** switch helpers — 4+ local copies returning Tailwind strings.
8. **Manual Bearer `fetch()` with `_error: unknown` swallow** — 5 of 6 pages (Ban Tracker is the only one using `@/lib/api-client`).

## Top refactor opportunities (max 5)
1. **Extract `<StatCard>` + `<StatGrid>` + `<PageHeaderWithRefresh>` + `<ViewTogglePills>` primitives.** Touches all 6 pages. Eliminates ~500 lines total with zero behavior change. Do this first.
2. **Build a `useResourceList<T>` hook** (pagination + filter state + fetch + loading + optional Sentry). Replaces ~150 lines each in Public Records, Law Enforcement, Ban Tracker AllReports.
3. **Kill Unified Compliance's dead tabs.** Either delete them or wire them to the real pages; fix `/staff/admin/compliance/cipa` → `/staff/admin/cipa` hrefs; add role gate.
4. **Extract `<CrudFormModal>` and `<DetailSlideOver>` primitives** using a field-schema prop. Deduplicates PR create, LE create, LE workflow modal, Ban Tracker report form, Ban Tracker template form.
5. **Split Law Enforcement into a `features/law-enforcement/` folder** (api.ts, ListView.tsx, DetailPanel.tsx, modals.tsx, types.ts). Get the 1312-LOC file under 500 per file; apply the same split to Ban Tracker.

## Suggested shared primitives
- `StatCard`, `StatGrid`
- `PageHeaderWithRefresh` (title, subtitle, refresh, optional primary action)
- `ViewTogglePills` (option[] with icon + key)
- `CrudFormModal` (schema-driven labeled inputs + Save/Cancel footer)
- `DetailSlideOver` (header + tab bar + scrollable content)
- `AuditTimeline` (timestamp + actor + action + summary; vertical rule with dots)
- `ResourceListTable` (columns, rows, pagination, status filter)
- `ComplianceStatusBadge` (single source for status/priority/severity color tokens)
- `useResourceList<T>` hook
- `useAuthorizedFetch` hook (Bearer header + consistent error/Sentry handling)

## Broken / anomalies
- **Unified Compliance**: 4 of 5 tabs are placeholder `<span>` "buttons" with no action; two quick-link hrefs point to nonexistent routes (`/staff/admin/compliance/cipa`, `/staff/admin/compliance/policies`); no role gate at all.
- **CIPA**: uses `/api/v1/cipa/...` literal while all siblings use `API_BASE` from `@/api/types` — inconsistent base URL handling.
- **Law Enforcement**: defines `DetailField` and `WorkflowActionModal` components inside the render function — re-allocated every render, breaks memo/keys.
- **Law Enforcement**: dead state left in file (`_searchQuery`, `_showEditModal`, `_editRequest`).
- **Ban Tracker**: `/* eslint-disable jsx-a11y/click-events-have-key-events */` at file top — accessibility debt.
- **Ban Tracker**: sync polling is `setTimeout(..., 3000)` instead of real polling.
- **Ban Tracker**: straddles two features (ban tracker + advocacy letter templates under `/advocacy/letter-templates`).
- **All 5 non-Ban Tracker pages**: raw `fetch()` + manual Bearer header + `eslint-disable react-hooks/exhaustive-deps` on fetchers.
