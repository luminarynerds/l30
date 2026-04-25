# Cache Metrics
Path: /staff/admin/cache   File: src/pages/AdminCacheMetricsPage.tsx   LOC: 809

## Shape
- Primary pattern: hybrid — tab-switched dashboard (overview | prefixes | latency) + destructive actions (clear cache)
- Auth wrapper: inline `useAuth` + effect role check
- Layout wrapper: StaffLayout
- Top-level hooks: useState(5), useEffect(2), useCallback(1), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation
- Polling / interval: no

## API surface
- Endpoints:
  - `GET /admin/cache/stats`
  - `POST /admin/cache/evict[?prefix=&reset_metrics=]`
- Fetch mechanism: `api` client (good)
- Error handling: try/catch → toast.error
- Loading pattern: single `isLoading` + `clearingCache` per-prefix string

## Duplication signals
- Repeated boilerplate: 4 inline metric cards in overview (hit rate, hits, misses, total) — same shape as Monitoring
- Repeated boilerplate: nested metric row pattern ("Memory used / max / fragmentation" etc.) — same as SystemHealth's MetricRow but re-implemented inline
- Similar siblings: overview tab's keyspace grid is identical in shape to Monitoring's health tab metric grid
- Extraction candidate: `<MetricCard>`, `<MetricRow>`, `<ProgressBar value max/>`, `<CacheHealthAnalysis>` (the hit-rate > 70/40/0 advisory block)

## Smells
- 809 LOC for a page with two endpoints — mostly inline JSX trees for the three tabs
- Local helpers `getHitRateColor`, `getHitRateBgColor`, `formatBytes`, `formatSeconds` — `formatBytes` especially is likely duplicated elsewhere
- `confirm()` browser dialog used for destructive action instead of a modal component
- Memory usage bar is a hand-rolled progress bar (dup candidate)
- Per-prefix sort inlined on each render; no `useMemo`

## Refactor difficulty: medium
Not complex logic, just verbose. ~40% of the LOC is repeated metric/progress boilerplate that collapses under a `<MetricCard>` + `<ProgressBar>`.

## Notes
- The tab structure (overview/prefixes/latency) is a recurring shape — see Monitoring and AI Controls. Candidate for `<AdminTabs sections>` or generic tab container.
- Clear-cache confirm should move to `<ConfirmDialog>`.
- `formatBytes` and `formatSeconds` should live in `lib/format.ts`.
