# Email Marketing
Path: /staff/admin/email-marketing   File: src/pages/AdminMailchimpSettingsPage.tsx   LOC: 288

## Shape
- Primary pattern: settings-form (single flat form, no tabs)
- Auth wrapper: none (no role check at all — relies on route guard)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1), useCallback(0), useMemo(0)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- GET: indirect via `useOrganizationFeatures` context (no fetch in component)
- PATCH `/organization-features` via `api.patch` with `{configuration: {...email_marketing: config}, reason}`
- Fetch mechanism: `api` client (`@/lib/api-client`) + context refetch
- Error handling: try/catch + toast with `err.response?.data?.detail` fallback; no Sentry
- Loading pattern: `contextLoading || !features` → spinner

## Duplication signals
- `handleNumberChange` / `handleStringChange` pair would generalize to `handleFieldChange<K extends keyof T>` — pattern that recurs in Email Notifications
- 9 near-identical input fields (password/text/email/number) — no `<FormField>` abstraction
- Org-features nested PATCH pattern identical to Email Notifications (different sub-key) — clear case for `useOrgFeatureSection<K>('email_marketing')` hook
- Card section wrapper (Mailchimp / SendGrid / Safeguards) repeats 3x
- Extraction candidates: `AdminSettingsCard`, `AdminFormField`, `useOrgFeatureSection`

## Smells
- No role check — anyone routed here could PATCH org features (server must enforce)
- No dirty tracking — every render re-seeds from context via useEffect
- `DEFAULT_MAILCHIMP_CONFIG` spread on every load — if server returns partial it silently fills with defaults (drift risk)
- API keys stored in plain `configuration` JSON blob (not a secrets store) — security concern flagged in banner
- No "unsaved changes" warning on nav
- No way to test/validate Mailchimp or SendGrid credentials from UI (unlike SMS + Email Notifications which both have test send)

## Refactor difficulty: easy

## Notes
Smallest page in group. Shares its org-features PATCH pattern exactly with Email Notifications — both should converge on one `useOrgFeatureSection<T>(key)` hook. Pair is strongest argument for an `AdminSettingsForm<T>` primitive.
