# Quick Import (Data Migration)
Path: /staff/admin/migration   File: src/pages/AdminMigrationWizardPage.tsx   LOC: 177

## Shape
- Primary pattern: list-table (read-only history) + "Start" button that navigates to onboarding
- Auth wrapper: AdminAuth + RequireFeature (migration_enabled)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(3) (history, loading, error), useEffect(1)
- Custom hooks used: none; no useTranslation at all

## API surface
- Endpoints called: migrationApi.getHistory(50, 0)
- Fetch mechanism: typed api/migration-api.ts
- Error handling: setError(err.message) + red banner (no toast)
- Loading pattern: inline spinner in card body
- Test-connection endpoint: none

## Duplication signals
- `getStatusColor` is a copy of the MigrationProjectPage helper with different enum values
- History table layout recurs on several staff list pages
- Candidate for extraction: `<StatusBadge>`, shared `statusColor(status)` util, `<HistoryTable>`

## Smells
- "Start New Migration" uses `window.location.href = '/onboarding/migration'` — should be `navigate()` (causes full reload)
- **Zero i18n coverage** — only page in sub-group with hardcoded English
- Checkmark emoji bullets (literal ✓) — not lucide icons used elsewhere
- Overlaps with `/staff/admin/migration-project` (two "Migration" pages, both with history + start CTA)
- Inline date/time formatting, no shared formatter
- `animate-spin` without `motion-safe:` prefix (2×)

## Refactor difficulty: easy

## Notes
Smallest page. Essentially a launch pad into `/onboarding/migration` plus a history list. Should either merge with `/staff/admin/migration-project` or be clearly rebranded.
