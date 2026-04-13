# EDI Settings
Path: /staff/admin/edi   File: src/pages/AdminEDISettingsPage.tsx   LOC: 686

## Shape
- Primary pattern: hybrid — CRUD list + modal form + tabbed views (profiles / transactions / stats)
- Auth wrapper: inline useAuth role guard + navigate('/account') redirect
- Layout wrapper: StaffLayout
- Top-level hooks: ~13 useState, 4 useCallback fetchers, 2 useEffect
- Custom hooks used: useAuth, useTranslation

## API surface
- Endpoints called: ediApi.{getEDIProfiles, getEDIStatistics, getEDITransactions, create/update/deleteEDIProfile, testEDIConnection, processInboundMessages, retryEDITransaction}, getVendors
- Fetch mechanism: typed api/edi-api.ts
- Error handling: try/catch + toast; Sentry capture on stats/transactions silently
- Loading pattern: inline Loader2; auth-loading gate
- Test-connection endpoint: ediApi.testEDIConnection(vendorId) → {success,message}; per-row `isTesting: number|null`; result via toast only

## Duplication signals
- `profileForm` default-object literal duplicated at lines 45-61 and 133-149
- Test-connection button pattern mirrors Z39.50 with zero shared code
- Modal form + view-toggle pill bar are inline, not reused
- Candidate for extraction: `useTestConnection<Id>`, `<AdminCrudList>`, `<FormModal>`, form-reset factory

## Smells
- 686 LOC single file — largest in sub-group
- **Modal form is missing fields from `VendorEDIProfileCreate`**: no username, no password, no supports_* toggles, no retries, no automation flags — edits silently drop data (lines 568-658)
- No masked secret input at all — transport password never exposed in UI
- `animate-spin` without `motion-safe:` prefix (motion-policy drift)
- `useEffect` has exhaustive-deps eslint-disabled
- `fetchProfiles` swallows `_error` but still toasts (inconsistent with other fetchers)

## Refactor difficulty: hard

## Notes
Biggest refactor payoff in sub-group. Profile modal would benefit from react-hook-form + zod. Transactions + stats tabs should split into a dedicated EDI dashboard route.
