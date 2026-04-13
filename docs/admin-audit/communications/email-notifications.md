# Email & Comms
Path: /staff/admin/email-notifications   File: src/pages/AdminEmailNotificationConfigPage.tsx   LOC: 906

## Shape
- Primary pattern: settings-form (with inline template preview + audit trail + test-email)
- Auth wrapper: none (no explicit check; relies on route guard / `useOrganizationFeatures`)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(8), useEffect(1), useCallback(0), useMemo(0)
- Custom hooks used: useOrganizationFeatures, useTranslation, (no useAuth — anomaly vs siblings)

## API surface
- GET `/organization-features` (via `api.get`) — reads config.notification_settings
- PATCH `/organization-features` — writes config nested under `configuration.notification_settings` with `reason`
- GET `/admin/audit/staff-activity?page=1&page_size=10` — audit trail
- POST `/notifications/send-test` — test email
- Fetch mechanism: `api` client (`@/lib/api-client`) — differs from all 3 other pages that use raw `fetch`
- Error handling: try/catch + toast + Sentry.captureException on load; detail-extraction helper inline on save/test
- Loading pattern: `loading` + `contextLoading` gate full-page `RefreshCw` spinner

## Duplication signals
- 8 near-identical toggle switches (bg-yellow-600 / translate-x-6 pill) — could be `<Toggle/>`
- 4 numeric "days" inputs with same markup
- Card-section wrapper (`bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6`) repeated 10+ times
- Similar siblings: every other page in this group; all share banner + save-bar + toast patterns
- Extraction candidates: `AdminSettingsCard`, `AdminToggleRow`, `AdminNumericInputRow`, `AdminSaveBar`, `AuditTrailPanel`

## Smells
- Hard-coded `NOTIFICATION_TEMPLATES` array (106 lines) that lives in a component file and is "read-only preview" — belongs in a constants or CMS file
- `_features` destructured and eslint-disabled (dead read) — should call `features?.configuration?.notification_settings` explicitly
- 15-field `NotificationConfig` all stuffed into one useState
- `loadConfiguration` called both on mount AND after `handleSave` — double refetch after `refetch()` of org features
- `api.get` typed as `any` via response.configuration access — no type safety
- Giant inline template for audit log row rendering with `String(change.old)` coercion
- `reason` field resets on save but not on cancel/navigate
- `test_email_address` lives on `NotificationConfig` but is UI-only (not persisted to backend? ambiguous)

## Refactor difficulty: hard

## Notes
Only file in group that uses `api` client + org-features PATCH pattern (along with Mailchimp). Heaviest LOC; most internal sections; audit trail UI is unique and reusable. A generic `AdminSettingsForm<T>` with pluggable section renderers would cut this by ~60%.
