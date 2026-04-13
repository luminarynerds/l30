# Emergency Operations Dashboard
Path: /emergency-operations   File: src/pages/EmergencyOperationsDashboardPage.tsx   LOC: 336

## Shape
- Primary pattern: stats-overview page with navigation cards to sibling routes.
- Auth wrapper: inline useAuth + useEffect role gate (admin|director|manager), no HOC/guard.
- Layout wrapper: StaffLayout (title/subtitle props) - same as /staff/admin pages.
- Top-level hooks: useState, useEffect, useCallback(loadDashboardData), useNavigate, useTranslation, useAuth.
- Internal sub-component: StatCard declared inside render (re-created each render).

## API surface
- Endpoints: 6 parallel calls via Promise.all against emergencyOperationsAPI:
  offlineMode.getOfflineModeStatus, dataSync.getSyncStatistics, paperBackup.getPendingSubmissions,
  buildingClosure.getActiveClosures, emergencyContact.getActiveCascades, communityResourceHub.getActiveHubs.
- Fetch mechanism: namespaced API client module.
- Error handling: single try/catch, Sentry capture + toast.
- Loading pattern: full-screen Loader2 spinner until authLoading && isLoading resolve.

## Duplication signals
- Boilerplate: identical auth-check useEffect copy-pasted across all 6 emergency pages.
- Similar siblings: same StaffLayout + Loader2 + toast + Sentry pattern shared with closures/recovery/insurance/assessment/hubs.
- Extraction candidate: useEmergencyAuth(roles) hook; EmergencyStatCard primitive; FullScreenSpinner component.

## Smells
- StatCard defined inside render body - new component identity every render, breaks memoization.
- Empty header vestige div wrapper (line 134).
- useCallback with disabled exhaustive-deps lint; deps list is [] but references t (stale closure risk).
- Navigates to /emergency-operations/status which is not a registered route.
- _token destructured but unused (eslint-disable sprinkled).
- Nav targets /emergency-operations/cascades (orphan route - not in sidebar).

## Refactor difficulty: easy
## Notes
Purely presentational aggregator. Easiest win: factor auth guard + StatCard. No forms/modals to untangle. Most stable page in the group.
