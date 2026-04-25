# SIP2 Self-Checkout Settings
Path: /staff/admin/sip2   File: src/pages/AdminSIP2SettingsPage.tsx   LOC: 386

## Shape
- Primary pattern: settings-form (single org-features editor, no CRUD list)
- Auth wrapper: none explicit; relies on useOrganizationFeatures context
- Layout wrapper: StaffLayout
- Top-level hooks: useState(saving, config), useEffect (hydrate from features)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PATCH ${API_BASE}/organization-features (single call)
- Fetch mechanism: api client
- Error handling: try/catch + toast.error (err.response?.data?.detail || fallback)
- Loading pattern: contextLoading || !features → full-page spinner
- Test-connection endpoint: NONE (despite being a network integration)

## Duplication signals
- Toggle switch JSX repeated 4× inline (enabled/login/checksum/tls), ~15 lines each
- Generic `handleToggle/handleNumberChange/handleStringChange` re-declared per page
- "Configuration Summary" status-dot card is bespoke
- Candidate for extraction: `<ToggleRow>`, `<TextField>`, `<NumberField>`, `useOrgFeaturesSection('sip2')`

## Smells
- Hardcoded `DEFAULT_SIP2_CONFIG` with `sip2_institution_id: 'LSC'` and legacy library name — post-rebrand drift
- No connectivity test despite being a network integration
- TLS cert/key paths stored as plaintext strings, no masking
- Save button full-width inside its own card — inconsistent

## Refactor difficulty: easy

## Notes
Cleanest page structurally. Form-only, no list/modal/polling. Natural driver for an `<AdminOrgFeatureSection>` primitive.
