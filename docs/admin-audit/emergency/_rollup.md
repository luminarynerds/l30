# Emergency sub-group rollup

Scope: 6 sidebar-exposed pages under /emergency-operations/*, registered in src/routes/public.tsx (NOT /staff/admin/*). 2,861 LOC across the 6 pages, plus 5 orphan pages totaling another ~2,668 LOC that ship in the bundle but are not linked from the sidebar.

## Size distribution
| Page | LOC | Tier |
|---|---|---|
| Dashboard | 336 | S |
| Assessment | 437 | M |
| Insurance | 483 | M |
| Recovery | 492 | M |
| Closures | 514 | M |
| Community Hubs | 599 | L |

Mean 477 LOC. Community Hubs is ~80% larger than Dashboard, driven by having two inline modals.

## Pattern distribution
- Stats aggregator: Dashboard (1)
- List + create modal (real API): Closures, Community Hubs (2)
- List + create modal (stub/empty loader): Recovery (1)
- Guidance panels + create modal (no list, stub API): Assessment, Insurance (2)

Only 3 of 6 pages (Dashboard, Closures, Community Hubs) actually talk to the backend. Recovery has a create call but a stubbed loader. Insurance and Assessment are front-end mockups with "API call would go here" comments.

## Layout wrapper analysis
All 6 pages use StaffLayout from src/components/staff/StaffLayout, the same wrapper used by /staff/admin/* pages. Despite living under a parallel route tree (/emergency-operations/*), they are visually consistent with admin. The separate route tree appears to be a historical accident rather than an intentional split - nothing in the shell differs. Recommendation: fold these into /staff/admin/emergency/* at the router level, keep the StaffLayout, and update the sidebar config. No layout migration needed.

Role gating is also inconsistent: Dashboard/Closures/Recovery/Insurance/Assessment accept admin|director|manager, while Community Hubs drops manager - no comment explaining the difference.

## Shared boilerplate observed
Every page repeats these blocks verbatim (or near-verbatim):

1. Auth/role guard (~12 lines): useEffect on [isAuthenticated, user?.role, navigate], redirects to /login or /. Appears 6 times.
2. Full-screen loader: flex items-center justify-center min-h-screen wrapping Loader2 w-8 h-8 motion-safe:animate-spin text-lsc-orange. Appears 6 times, identical.
3. Sentry+toast error pattern: Sentry.captureException(error instanceof Error ? error : new Error(String(error))); toast.error(t('...')). 14+ occurrences.
4. Modal overlay chrome: fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 + inner bg-white dark:bg-earth-800 rounded-lg max-w-lg w-full mx-4 p-6 max-h-[90vh] overflow-y-auto + close X button in header. Repeats 7 times across the 6 pages (Community Hubs has two).
5. Checkbox list group for "affected areas"/"hazards"/"purposes" - same map -> label -> input -> setForm({...form, arr: [...arr, v]}) shape, hand-rolled 8 times.
6. Back-chevron breadcrumb (empty placeholder div left after translation refactor): button navigate("/emergency-operations") with ChevronLeft followed by empty div. 5 occurrences.
7. eslint-disable-next-line no-unused-vars + token: _token destructure in every useAuth call.
8. eslint-disable-next-line react-hooks/exhaustive-deps on every useCallback loader.

## Top refactor opportunities (max 5)
1. Extract EmergencyCrudPage shell (auth guard + StaffLayout + loader + header/back + floating create button). Would remove ~60 LOC/page across all 6 pages = ~360 LOC.
2. Extract FormModal + ConfirmActionModal primitives. The 7 inline modal overlays collapse into ~15 LOC each call site, saving ~400 LOC.
3. Wire or delete the stub pages (Insurance, Assessment, Recovery loader). Half this subgroup currently ships broken/mockup UX. Decision needed before refactor, not after.
4. Shared CheckboxGroup / AreaSelector / DisasterTypeSelect with constants moved to src/constants/emergency.ts. Removes 8 duplicated checkbox blocks and centralizes disasterTypes/areas options that currently drift.
5. Fold /emergency-operations/* into /staff/admin/emergency/* and update sidebar/routes. Eliminates the "odd one out" route tree and makes discoverability fixable for the 5 orphan pages.

## Suggested shared primitives
- EmergencyCrudPage(title, subtitle, onCreate) - unified shell.
- FormModal(title, icon, onClose, footer) - generic modal overlay.
- FullScreenSpinner - replaces the 6 copies of the loader div.
- CheckboxGroup(options, value, onChange) - replaces 8 inline map/filter blocks.
- ReadinessChecklist(items) - used by Closures/Community Hubs/Insurance "documentation status" panels.
- StatCard - pulled out of Dashboard render body into src/components/emergency/.
- useEmergencyAuth(['admin','director','manager']) - hook replacing 6 copies of the auth effect.
- src/constants/emergency.ts - disasterTypes, areaOptions, closureReasons, hubPurposes, emergencyTypes, hazardOptions.
- useApiCall (or useAsync) - normalized Sentry+toast wrapping replacing 14+ try/catch blocks.

## Broken / anomalies

### Orphan pages (registered in public.tsx but not in sidebar)
Discoverability bug: these ship in the bundle and have routes, but no user can navigate to them via UI. Dashboard links to four of them (cascades, paper-backup, data-sync, offline-mode) via quick-action cards, so they're half-discoverable, but service-priority has no inbound link at all.

| Orphan page | File | LOC |
|---|---|---|
| Offline Mode | EmergencyOperationsOfflineModePage.tsx | 537 |
| Paper Backup | EmergencyOperationsPaperBackupPage.tsx | 439 |
| Data Sync | EmergencyOperationsDataSyncPage.tsx | 435 |
| Cascade | EmergencyOperationsCascadePage.tsx | 721 |
| Service Priority | EmergencyOperationsServicePriorityPage.tsx | 536 |

Total orphan LOC: 2,668 - nearly as large as the 6 audited pages combined. A sidebar "Emergency Operations" section needs an expanded sub-menu, or the dashboard quick-actions need to be promoted to first-class nav entries. The Dashboard also navigates to /emergency-operations/status, which does not appear to be a registered route at all - dead button.

### Stub / dead code flags
- Insurance (EmergencyOperationsInsurancePage.tsx:49): const [claims, _setClaims] - setter prefix-underscored and never called. List can never populate.
- Insurance (EmergencyOperationsInsurancePage.tsx:94): "// API call would go here" in handleCreateClaim. Toast-success without backend call.
- Insurance (EmergencyOperationsInsurancePage.tsx:291): Agent phone label renders claim.agent_email. Visible bug.
- Assessment (EmergencyOperationsAssessmentPage.tsx:74): "// API call would go here" in handleCreateAssessment. Same stub pattern.
- Assessment: form captures utilities_status, roof_damage, assessment_team that have no matching UI field or POST body.
- Recovery (EmergencyOperationsRecoveryPage.tsx:48): const [_statistics, _setStatistics] dead state.
- Recovery (EmergencyOperationsRecoveryPage.tsx:91-92): loadProjects() hardcoded to setProjects([]) with "In real implementation, would fetch from API" comment. Page is always empty in prod.
- Recovery navigates to /emergency-operations/recovery/:id/items - not a registered route.
- Community Hubs (EmergencyOperationsCommunityHubPage.tsx:142): branch_id: 1 hardcoded placeholder with "would need branch selector" comment. Multi-branch installations will create all hubs against branch 1.
- Community Hubs (EmergencyOperationsCommunityHubPage.tsx:99): role list excludes "manager" while all 5 siblings include it. Undocumented drift.
- Closures handleNotifyPatrons has a setSelectedClosure -> read selectedClosure race: on first click the message uses the previous selectedClosure, not the one just clicked.
- All 6 pages: empty breadcrumb placeholder div left behind after some prior refactor - harmless but noisy.
- Dashboard's StatCard sub-component is defined inside the render body, creating a new component identity on every render.
