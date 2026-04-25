# Communications sub-group rollup

5 pages, 2,817 LOC total. Four are "settings-form" variants; one (Meta Tags) is list+modal CRUD. Two distinct backend patterns coexist: org-features PATCH (Email Notifications, Email Marketing) and dedicated endpoints (SMS, Social Sharing, Meta Tags).

## Size distribution
- Email Notifications: 906 LOC (largest; ~60% form sections, ~20% templates block, ~20% audit/test/save)
- Social Sharing: 552 LOC
- Meta Tags: 546 LOC (only CRUD page)
- SMS Settings: 525 LOC
- Email Marketing: 288 LOC (smallest; flat form)
- Mean: 563 LOC. Median: 546 LOC.

## Pattern distribution
- Pure settings-form: 1 (Email Marketing)
- Settings-form + audit/test/templates sections: 1 (Email Notifications)
- Hybrid settings + stats tab: 2 (SMS, Social Sharing) — near-twins
- List-table + modal CRUD: 1 (Meta Tags)

## Shared boilerplate observed (be specific)
1. **Role-guard triple-return** — `if (authLoading) <spinner/>; if (!admin) <></>; return <page/>` appears verbatim in SMS, Social Sharing, Meta Tags (and the inline role check useEffect that navigates to `/account`).
2. **Raw `fetch()` + `Authorization: Bearer ${token}`** — SMS, Social Sharing, Meta Tags each repeat this 3-5 times per page. Zero use of the shared `api` client on these three.
3. **Pill toggle markup** — `w-11 h-6 ... peer-checked:bg-lsc-orange` ~8 lines of tailwind, appears ~15 times across SMS/Social/Email-Notifications.
4. **Section card wrapper** — `bg-lsc-white/white dark:bg-earth-800 rounded-xl/lg shadow-sm p-6` — 30+ copies.
5. **Header w/ title + refresh button** — SMS, Social Sharing, Meta Tags.
6. **ViewMode tab toggle** — SMS and Social Sharing share the exact same markup (`p-1 bg-lsc-cream rounded-xl w-fit`).
7. **Save bar** — `flex justify-end` + `<Save>`/`<Loader2>` button, repeated everywhere.
8. **StatCard grid** — identical in SMS (5-col) and Social Sharing (3-col).
9. **`toast.success(t('toast.adminSMSSettings.configurationSaved'))`** — Social Sharing reuses SMS's i18n key (cross-page key leakage).
10. **`_error: unknown` catch + toast.error** — every fetch catch is the same shape.

## Form state patterns
- **useState sprawl**: Email Notifications holds 15 fields in one `NotificationConfig` object + 7 more `useState` calls for UI state (reason, auditLogs, showAuditTrail, selectedTemplate, loading, saving, testingEmail).
- **Object-spread on every keystroke**: all 5 pages use `setConfig({...config, field: value})` or `setFormData({...prev, [field]: value})`. No `useReducer`, no `react-hook-form`, no controlled-component helpers. Every input re-renders the entire form.
- **Two helpers only in Email Marketing**: `handleNumberChange` / `handleStringChange` — partial generalization, but still one-liners around `setConfig(prev => ...)`.
- **No dirty tracking** on any page. No "unsaved changes" guard. Saving refetches; UX relies on server round-trip to confirm.
- **No validation** beyond required-field checks in Meta Tags and a regex email-check in Email Notifications test-email. No schema validation (zod/yup). No error state per field.
- **Meta Tags duplicates the type**: `MetaTag` vs `MetaTagFormData` are two parallel interfaces; create/edit handlers copy-paste 11 field defaults.
- **Email Notifications test_email_address lives in the persisted config object** — UI-only field mixed with persisted state, causing it to be accidentally PATCHed to the backend.
- **Nullable strings are `string` with `|| ""` fallbacks everywhere** — no consistent null-handling convention.

## Top refactor opportunities (max 5)
1. **Create `useAdminResource<T>(endpoint)`** that returns `{data, isLoading, refetch, save}` and collapses the 3-fetch-per-page boilerplate in SMS + Social Sharing + Meta Tags. Saves ~400 LOC across the group.
2. **Adopt `react-hook-form` + zod** for all 5 pages. Kills object-spread-on-keystroke, gives dirty tracking, per-field validation, nested field paths. Biggest UX + perf win.
3. **Extract shared primitives**: `AdminSettingsCard`, `AdminToggleRow`, `AdminPillToggle`, `AdminStatCard`, `AdminFormField`, `AdminViewTabs`, `AdminRoleGuard`, `AdminSaveBar`. Deletes ~1,000 LOC across the group; these primitives also apply to all 50 admin pages.
4. **Merge SMS and Social Sharing into `<AdminResourceWithStatsPage config schema statsEndpoint />`** — they are structural twins. Reduces 1,077 LOC → ~350 LOC combined.
5. **Unify two backend-config patterns**: org-features PATCH (Email Notifications, Email Marketing) vs dedicated endpoints (SMS, Social, Meta Tags). Pick one; probably dedicated endpoints since they support per-resource auth, audit, and test actions. Would kill `useOrgFeatureSection` hybrid.

## Suggested shared primitives
- `AdminSettingsForm<TSchema>` — generic shell taking a zod schema, a loader, a saver, and a sections config. Handles loading, role guard, dirty tracking, save bar, toast.
- `AdminResourcePage<T>` — variant adding tabs + stats panel (SMS/Social).
- `AdminCrudPage<T>` — list + modal form for Meta Tags (and future CRUD admin pages).
- `useAdminResource<T>(endpoint)` — CRUD + token auth + error toasting.
- `useOrgFeatureSection<K>(sectionKey)` — wraps `useOrganizationFeatures` to read/write a single sub-section with `reason` plumbing.
- `<AdminToggleRow label description field/>`, `<AdminPillToggle/>`, `<AdminFormField kind=... />`, `<AdminStatCard icon label value/>`, `<AdminViewTabs/>`, `<AdminRoleGuard roles=... />`, `<AdminSaveBar saving onSave/>`.
- `<AuditTrailPanel endpoint entityId/>` — the one in Email Notifications is the only audit UI here; extract for reuse across other admin pages.

## Broken / anomalies
- **Email Notifications**: `_features` is destructured with eslint-disable and never used; instead `loadConfiguration()` re-fetches `/organization-features` directly. Dead code + redundant I/O.
- **Email Notifications**: `test_email_address` lives on `NotificationConfig` and is sent in the save PATCH payload — likely a bug; it should be UI-only local state.
- **Email Notifications**: `handleSave` calls `refetch()` (context) AND `loadConfiguration()` (direct fetch) — double network round-trip.
- **Email Marketing**: no role-check at all in the component. Server must enforce.
- **Email Marketing**: API keys stored in plain JSON `configuration` blob; banner claims "stored securely and never displayed in full" but component `type="password"` just hides them on screen and they round-trip on every save.
- **Social Sharing**: reuses SMS's i18n toast key (`toast.adminSMSSettings.configurationSaved`) — cross-contamination.
- **Social Sharing** + **SMS**: `isAuthenticated` in useEffect deps w/ `// eslint-disable-next-line react-hooks/exhaustive-deps` — papered-over dep array.
- **SMS**: "Templates" tab is read-only with no create/edit/delete — dead-end view that implies a missing feature.
- **Meta Tags**: `Image` icon imported from lucide-react shadows the global `Image` constructor name (minor).
- **Meta Tags**: no pagination; client-side filter only. Breaks at scale.
- **All pages**: error catches ignore the error via `_error: unknown` — lose debugging info; inconsistent with Email Notifications which captures to Sentry.
