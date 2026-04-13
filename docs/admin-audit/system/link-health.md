# Link Health
Path: /staff/admin/link-health   File: src/pages/AdminLinkHealthPage.tsx   LOC: 1407

## Shape
- Primary pattern: hybrid — multi-tab dashboard (overview | broken | degraded | alerts | history | config) with 3 modals (config, URL check, alert ack/resolve) and bulk operations
- Auth wrapper: inline `useAuth` + effect role check
- Layout wrapper: StaffLayout
- Top-level hooks: useState(~17), useEffect(5), useCallback(7+), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation
- Polling / interval: no (manual refresh + bulk-check buttons)

## API surface
- Endpoints (via typed module `@/api/link-health-api`):
  - getLinkHealthStats, getBrokenLinks, getDegradedLinks
  - checkSingleUrl, getUrlHistory
  - checkAllExternalResources, checkAllLessonResources, checkDigitalPlatforms
  - getOpenAlerts, acknowledgeAlert, resolveAlert
  - getLinkHealthConfig, updateLinkHealthConfig
  - cleanupOldData
- Fetch mechanism: typed API module (cleanest abstraction in sub-group — every other page talks to HTTP inline)
- Error handling: Sentry.captureException + toast on some paths
- Loading pattern: global `isLoading` + `isRunningCheck` + per-view fetches

## Duplication signals
- Repeated boilerplate: 7 `fetchX` useCallbacks each ~10 lines with the same shape — only the typed call in the middle differs
- Repeated boilerplate: three modal scaffolds (config / URL check / alert) all hand-rolled — no `<Modal>` primitive
- Repeated boilerplate: inline metric cards in overview tab (same shape as Cache and Monitoring)
- Similar siblings: Monitoring (fetch quartet), Cache (tab pattern), SystemHealth (dependency cards)
- Extraction candidate: `<AdminTabs>`, `<MetricCard>`, `<HealthChip>`, `<Modal>`, generic `useAsyncResource` for the 7 fetchers

## Smells
- 1407 LOC in one file — by far the largest of the settings-heavy pages; most of the bulk is inline tab content + 3 modals
- 17+ useStates — clear sign of a god-component; candidates for reducer or per-tab state hooks
- Extracting 5+ useEffects with filter-dependent refetching — a `useFilteredResource(fn, deps)` hook would kill 4 of them
- The typed api module is already a solid abstraction — the page itself is the only thing that needs to slim down
- Multiple `eslint-disable react-hooks/exhaustive-deps` — dependency array drift risk

## Refactor difficulty: hard
Large surface area, 3 modals, 6 tabs, multiple mutating flows. Best approach: split into `LinkHealthOverview`, `LinkHealthBroken`, `LinkHealthDegraded`, `LinkHealthAlerts`, `LinkHealthHistory`, `LinkHealthConfig` sub-pages + shared state via a `useLinkHealthData` hook. Target <300 LOC per file.

## Notes
- Of all the System pages this is the one whose API layer is already done right (typed module). Pure UI refactor.
- Good testbed for an `<AdminTabbedPage tabs={[...]}>` primitive that every system dashboard could adopt.
