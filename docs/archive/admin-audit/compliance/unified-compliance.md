# Unified Compliance Audit
Path: /staff/admin/unified-compliance   File: src/pages/UnifiedComplianceAuditPage.tsx   LOC: 600

## Shape
- Primary pattern: read-only dashboard over `OfficerDashboard` DTO + 5-tab navigation (overview / violations / incidents / audit-trail / reports); only `overview` is functional
- Auth wrapper: `StaffLayout` — NO role gate (everyone with session can load)
- Layout wrapper: `StaffLayout title="Unified Compliance Audit"` — but also renders its own sticky header/inner-layout inside, nested
- Top-level hooks: 4x `useState`, 1x `useEffect`
- Custom hooks: none; uses typed API client `@/api/unified-compliance-api`
- Local component: `ScoreRing` (SVG gauge) defined in same file

## API surface
- `getDashboard()` — typed client (the ONLY compliance page using a real API module)
- `runComplianceScan()` — typed client
- Error handling: try/catch -> toast + error state
- Loading pattern: separate `isLoading` (for dashboard) + `isScanning`

## Duplication signals
- Does NOT consolidate the other compliance pages — the 4 non-overview tabs are **broken placeholder stubs**: they render a `<span>` styled as a button ("View All Violations"/"Browse Audit Trail"/etc.) that has NO `onClick` or `<Link>` wrapper. Dead affordances.
- Quick Actions at the bottom are quick-link tiles to CIPA / Law Enforcement / Compliance/Policies / State Compliance — proving this is a dashboard, not a consolidator
- Uses `lsc-*` + `earth-*` tokens like siblings; but introduces `indigo-*` and `purple-*` accents not used elsewhere
- Its own `REGULATION_LABELS` + `SEVERITY_COLORS` constants duplicate concepts from State Compliance (`getPriorityColor`) and Ban Tracker (ban type badge classes)

## Smells
- Double-wrapping: `<StaffLayout>` then an inner `<div className="min-h-screen bg-lsc-cream ...">` with sticky top-0 header — conflicts with StaffLayout's own scroll container
- JSX returns `<StaffLayout title="...">    <div className="min-h-screen...">` on the same line (formatting artifact)
- 4 of 5 tabs have no implementation — should either route to the real pages or be removed
- Missing role gate entirely — unlike every other compliance page
- `Link to='/staff/admin/compliance/cipa'` — route prefix `/compliance/cipa` doesn't match actual `/staff/admin/cipa`; likely broken quick link
- `Link to='/staff/admin/compliance/policies'` — no such route in this audit group; dangling

## Refactor difficulty: medium

## Notes
- Prior analysis confirmed: this page does not consolidate. It is a KPI dashboard plus dead tabs plus broken quick-link tiles. The right move is either (a) delete the dead tabs and make it a pure KPI rollup that links correctly to the real pages, or (b) rebuild it to embed the other compliance pages' list views in tabs. Option (a) is much cheaper.
