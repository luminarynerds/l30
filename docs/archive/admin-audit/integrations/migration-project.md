# Library Migration (Migration Project Wizard)
Path: /staff/admin/migration-project (sidebar — BROKEN) | /admin/migration-project (actual)
File: src/pages/MigrationProjectPage.tsx   LOC: 700

> **BROKEN ROUTE WARNING**
> The staff sidebar links to `/staff/admin/migration-project` but no route is registered at that path.
> The only route is `/admin/migration-project` in legacy `src/routes/AdminRoutes.tsx` → `MigrationProjectPage`.
> Clicking the sidebar link 404s. Fix by either (a) adding `/staff/admin/migration-project` → MigrationProjectPage in StaffRoutes, or (b) retargeting the sidebar link to `/admin/migration-project`.

## Shape
- Primary pattern: wizard (project selector + 6-phase stepper + per-phase action panel)
- Auth wrapper: none (legacy — predates current conventions)
- Layout wrapper: StaffLayout
- Top-level hooks: 12+ useState, 2 useRef (poll interval, file input), 2 useCallback, 1 useEffect
- Custom hooks used: none; imports `t` directly from `@/i18n` (bypasses useTranslation)

## API surface
- Endpoints called: migrationProjectApi.{listProjects, createProject, getProject, uploadPhaseFile, executePhase, dryRunPhase, rollbackPhase}
- Fetch mechanism: typed api/migration-project-api.ts; multipart for upload
- Error handling: per-action `setError(...)` + dismissible red banner (**not toast** — inconsistent with sub-group)
- Loading pattern: full-page spinner; action flags (uploading, executing)
- Polling: setInterval 2s during `executing` via startPolling(projectId), cleared when no phase executing

## Duplication signals
- Create-project form duplicates labeled-input idiom from EDI/Z39.50
- `phaseStatusIcon` / `phaseStatusColor` switch helpers — candidate for shared status-badge util
- File-drop zone is bespoke
- Candidate for extraction: `<StepperHeader>`, `<FileDropZone>`, `usePolling(fn, shouldPoll, interval)`

## Smells
- **Line 497**: `// eslint-disable-next-line jsx-a11y/click-events-have-key-events` sits **inside JSX as a text node** rather than above an element — rendering bug / dead comment
- `window.confirm` for rollback — inconsistent with ConfirmDialog elsewhere
- `animate-spin` used without `motion-safe:` prefix (8×) — motion-policy violation
- 700 LOC single file
- Hardcoded `gray-*` tokens instead of `earth-*` / `lsc-*` used on newer pages
- Polling never caps — stalled backend → infinite polling
- `SOURCE_SYSTEMS` / `CUTOVER_OPTIONS` in-file constants — enum drift risk vs backend

## Refactor difficulty: hard

## Notes
Largest + oldest-feeling page. Pre-dates current staff conventions (toast, ConfirmDialog, earth tokens, motion-safe). Feature overlap with Quick Import — both list past migrations; IA decision needed before refactor.
