# Social Sharing
Path: /staff/admin/social-sharing   File: src/pages/AdminSocialSharingPage.tsx   LOC: 552

## Shape
- Primary pattern: hybrid (settings-form + stats dashboard via tab toggle)
- Auth wrapper: none (inline role-check useEffect → navigate)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(5), useEffect(2), useCallback(2), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation

## API surface
- GET `/sharing/config`
- PUT `/sharing/config` (sends full config blob)
- GET `/sharing/stats`
- Fetch mechanism: raw `fetch` w/ `API_BASE` + manual Bearer header (same as SMS page)
- Error handling: try/catch + toast; stats errors swallowed to Sentry
- Loading pattern: `isLoading` flag + per-view spinner

## Duplication signals
- This page is structurally ~90% identical to AdminSMSSettingsPage — same auth guard triple-return, same viewMode toggle, same pill-toggle markup, same stat card grid, same header-with-refresh layout
- 4 pill toggles (sharing_enabled, share_buttons, share_counts, utm_tracking) with identical markup
- 5 platform checkbox rows (Bluesky/Mastodon/Pinterest/Email/Copy) — could be data-driven `PlatformRow[]`
- `getPlatformIcon` switch inside component — should be a lookup map module-level
- Extraction candidates: `AdminViewTabs`, `AdminPillToggle`, `AdminStatCard`, `AdminRoleGuard`, `useAdminResource`

## Smells
- Identical role-guard triple-return pattern as SMS/Meta Tags — exact copy-paste
- `isAuthenticated` in deps w/ eslint-disable (same pattern as SMS)
- PUT sends the whole `config` object including server-authoritative fields — round-trip fidelity risk
- Reuses `toast.adminSMSSettings.configurationSaved` (i18n key cross-contamination)
- `stats.shares_by_platform` iterated with `replace("_", " ")` — brittle
- No bulk test/preview of current share-button appearance
- "UTM Source/Medium" inputs appear only when enabled — no persistence of previous values if toggled off then on (they remain since it's conditional render not conditional state, but UX risk)

## Refactor difficulty: easy (if done together with SMS page)

## Notes
Near-twin of SMS Settings — both were clearly scaffolded from the same template. Ideal pair to merge into a generic `<AdminResourcePage config={...} stats={...} />` primitive. Saves ~800 LOC between the two.
