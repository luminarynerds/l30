# Staff Dashboard Customization — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add role-based hideable dashboard tiles with personal overrides, and a collapsible icon-only sidebar — both persisted via the existing preferences API.

**Architecture:** Two independent frontend features. Feature 1 adds a `useDashboardTiles` hook that computes visible tiles from role defaults minus user-hidden overrides, wired into `LibraryDashboardPage` which already has an unused `DashboardSection` wrapper with hide/collapse props. Feature 2 adds collapsed state to `UnifiedStaffSidebar` and `StaffLayout`, reading/writing the existing `sidebar_collapsed` preference field.

**Tech Stack:** React, TypeScript, Tailwind CSS, existing PreferencesContext

**Spec:** `docs/superpowers/specs/2026-03-27-staff-dashboard-customization-design.md`

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `frontend/src/hooks/useDashboardTiles.ts` | **Create** | Role-to-tile mapping, visibility computation, hide/show/reset actions |
| `frontend/src/pages/staff/LibraryDashboardPage.tsx` | **Modify** | Wire `useDashboardTiles`, wrap tiles in `DashboardSection`, add customize popover |
| `frontend/src/components/staff/StaffLayout.tsx` | **Modify** | Read `sidebar_collapsed` pref, pass to sidebar, dynamic width |
| `frontend/src/components/staff/UnifiedStaffSidebar.tsx` | **Modify** | Accept `collapsed`/`onToggleCollapse` props, icon-only mode, tooltips, toggle button |

---

## Task 1: Create `useDashboardTiles` hook

**Files:**
- Create: `frontend/src/hooks/useDashboardTiles.ts`

This task is **independent** and can run in parallel with Task 3.

- [ ] **Step 1: Create the hook file**

```typescript
// frontend/src/hooks/useDashboardTiles.ts
import { useCallback, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { usePreferences } from '../contexts/PreferencesContext'

/** Every dashboard tile and its display label */
export const DASHBOARD_TILES = [
  { id: 'kpi_metrics', label: 'KPI Metrics' },
  { id: 'overdue_mgmt', label: 'Overdue Management' },
  { id: 'popular_items', label: 'Popular Items' },
  { id: 'theme_velocity', label: 'Theme Velocity' },
  { id: 'hold_queue', label: 'Hold Queue' },
  { id: 'system_alerts', label: 'System Alerts' },
  { id: 'emotional_support', label: 'Staff Wellness' },
] as const

export type TileId = (typeof DASHBOARD_TILES)[number]['id']

/** Tiles always shown regardless of role or preference — excluded from customize UI */
const ALWAYS_VISIBLE: TileId[] = ['kpi_metrics']

/** Default visible tiles per staff role */
const TILE_ROLE_DEFAULTS: Record<string, TileId[]> = {
  front_desk: ['kpi_metrics', 'overdue_mgmt', 'hold_queue', 'system_alerts'],
  cataloger: ['kpi_metrics', 'popular_items', 'theme_velocity', 'hold_queue'],
  youth_services: ['kpi_metrics', 'popular_items', 'hold_queue', 'emotional_support'],
  manager: ['kpi_metrics', 'overdue_mgmt', 'popular_items', 'theme_velocity', 'hold_queue', 'system_alerts', 'emotional_support'],
  admin: ['kpi_metrics', 'overdue_mgmt', 'popular_items', 'theme_velocity', 'hold_queue', 'system_alerts', 'emotional_support'],
}

/** Maps backend user.role to staff role key (mirrors UnifiedStaffSidebar) */
const USER_ROLE_MAP: Record<string, string> = {
  STAFF: 'front_desk',
  ADMIN: 'admin',
  SUPER_ADMIN: 'admin',
  DIRECTOR: 'manager',
}

export function useDashboardTiles() {
  const { user } = useAuth()
  const { preferences, updatePreferences } = usePreferences()

  // Resolve effective staff role — same logic as UnifiedStaffSidebar
  const effectiveRole = useMemo(() => {
    if (!user) return 'front_desk'
    const staffRole = (user as unknown as Record<string, unknown>).staff_role as string | undefined
    if (staffRole && TILE_ROLE_DEFAULTS[staffRole]) return staffRole
    return USER_ROLE_MAP[user.role] || 'front_desk'
  }, [user])

  // Tiles this role can see by default
  const roleDefaults = useMemo(() => {
    return TILE_ROLE_DEFAULTS[effectiveRole] || TILE_ROLE_DEFAULTS['front_desk']
  }, [effectiveRole])

  // User's hidden tile overrides
  const hiddenTiles: string[] = useMemo(() => {
    return preferences.dashboard_layout?.hidden_tiles || []
  }, [preferences.dashboard_layout])

  // Final visible set: role defaults minus hidden, plus always-visible
  const visibleTiles = useMemo(() => {
    const visible = roleDefaults.filter((id) => !hiddenTiles.includes(id))
    // Ensure always-visible tiles are included
    for (const id of ALWAYS_VISIBLE) {
      if (!visible.includes(id)) visible.unshift(id)
    }
    return visible
  }, [roleDefaults, hiddenTiles])

  // Tiles available in the customize UI (role defaults minus always-visible)
  const customizableTiles = useMemo(() => {
    return DASHBOARD_TILES.filter(
      (t) => roleDefaults.includes(t.id) && !ALWAYS_VISIBLE.includes(t.id),
    )
  }, [roleDefaults])

  const isVisible = useCallback(
    (id: TileId) => visibleTiles.includes(id),
    [visibleTiles],
  )

  const hideTile = useCallback(
    async (id: TileId) => {
      if (ALWAYS_VISIBLE.includes(id)) return
      const current: string[] = preferences.dashboard_layout?.hidden_tiles || []
      if (current.includes(id)) return
      await updatePreferences({
        dashboard_layout: {
          ...preferences.dashboard_layout,
          hidden_tiles: [...current, id],
        },
      })
    },
    [preferences.dashboard_layout, updatePreferences],
  )

  const showTile = useCallback(
    async (id: TileId) => {
      const current: string[] = preferences.dashboard_layout?.hidden_tiles || []
      await updatePreferences({
        dashboard_layout: {
          ...preferences.dashboard_layout,
          hidden_tiles: current.filter((t) => t !== id),
        },
      })
    },
    [preferences.dashboard_layout, updatePreferences],
  )

  const resetToDefaults = useCallback(async () => {
    await updatePreferences({
      dashboard_layout: {
        ...preferences.dashboard_layout,
        hidden_tiles: [],
      },
    })
  }, [preferences.dashboard_layout, updatePreferences])

  return {
    visibleTiles,
    customizableTiles,
    hiddenTiles,
    isVisible,
    hideTile,
    showTile,
    resetToDefaults,
  }
}
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /opt/l30 && docker-compose exec frontend npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: No errors related to `useDashboardTiles`

- [ ] **Step 3: Commit**

```bash
cd /opt/l30
git add frontend/src/hooks/useDashboardTiles.ts
git commit -m "feat: add useDashboardTiles hook with role-based visibility"
```

---

## Task 2: Wire hideable tiles into LibraryDashboardPage

**Files:**
- Modify: `frontend/src/pages/staff/LibraryDashboardPage.tsx`

Depends on Task 1.

- [ ] **Step 1: Add imports and hook call**

At the top of `LibraryDashboardPage.tsx`, add these imports:

```typescript
import { Settings, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useDashboardTiles, DASHBOARD_TILES, TileId } from '@/hooks/useDashboardTiles';
import DashboardSection from '@/components/staff/dashboard/DashboardSection';
```

Inside the component, after the existing `useDashboardWebSocket` call, add:

```typescript
const { isVisible, hideTile, showTile, customizableTiles, hiddenTiles, resetToDefaults } = useDashboardTiles();
const [customizeOpen, setCustomizeOpen] = useState(false);
const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

const toggleSectionCollapse = (id: string) => {
  setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }));
};
```

- [ ] **Step 2: Add customize button to the header bar**

In the header `<div className="flex items-center gap-3">` section, add a customize button before the refresh button:

```tsx
{/* Customize button */}
<div className="relative">
  <button
    onClick={() => setCustomizeOpen(!customizeOpen)}
    className="flex items-center gap-2 px-4 py-2 bg-earth-100 hover:bg-earth-200 dark:bg-earth-700 dark:hover:bg-earth-600 text-earth-700 dark:text-earth-200 rounded-lg font-medium transition-colors"
    aria-label="Customize dashboard"
    aria-expanded={customizeOpen}
  >
    <Settings className="h-4 w-4" />
    <span className="hidden sm:inline">Customize</span>
  </button>

  {customizeOpen && (
    <>
      <div
        className="fixed inset-0 z-30"
        onClick={() => setCustomizeOpen(false)}
      />
      <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-earth-800 rounded-lg shadow-xl border border-earth-200 dark:border-earth-700 z-40 p-4">
        <h3 className="text-sm font-semibold text-earth-900 dark:text-white mb-3">
          Show/Hide Tiles
        </h3>
        <div className="space-y-2">
          {customizableTiles.map((tile) => {
            const isHidden = hiddenTiles.includes(tile.id);
            return (
              <button
                key={tile.id}
                onClick={() => isHidden ? showTile(tile.id as TileId) : hideTile(tile.id as TileId)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 transition-colors"
              >
                <span className="text-sm text-earth-700 dark:text-earth-200">
                  {tile.label}
                </span>
                {isHidden ? (
                  <EyeOff className="h-4 w-4 text-earth-400" />
                ) : (
                  <Eye className="h-4 w-4 text-green-600 dark:text-green-400" />
                )}
              </button>
            );
          })}
        </div>
        {hiddenTiles.length > 0 && (
          <button
            onClick={() => { resetToDefaults(); setCustomizeOpen(false); }}
            className="w-full flex items-center justify-center gap-2 mt-3 pt-3 border-t border-earth-200 dark:border-earth-700 text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to defaults
          </button>
        )}
      </div>
    </>
  )}
</div>
```

- [ ] **Step 3: Wrap each tile section with visibility checks**

Replace the main content grid (`<div className="space-y-8" key={refreshKey}>`) contents with visibility-gated sections. `kpi_metrics` renders unconditionally. All others use `isVisible()` + `DashboardSection` wrapper:

```tsx
<div className="space-y-8" key={refreshKey}>
  {/* KPI Cards — always visible */}
  {metrics && (
    <DashboardMetrics
      metrics={metrics.circulation_snapshot}
      health={metrics.collection_health}
      holds={metrics.holds_queue}
    />
  )}

  {/* Two-column: Overdue + Popular */}
  {(isVisible('overdue_mgmt') || isVisible('popular_items')) && (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {isVisible('overdue_mgmt') && (
        <DashboardSection
          id="overdue_mgmt"
          title="Overdue Management"
          collapsed={collapsedSections['overdue_mgmt']}
          onToggleCollapse={toggleSectionCollapse}
          onHide={hideTile}
        >
          <div className="-m-6">
            <div className="px-6 py-2">
              <p className="text-sm text-earth-600 dark:text-earth-300">
                {metrics?.overdue_count} items currently overdue
              </p>
            </div>
            <OverdueManagementPanel />
          </div>
        </DashboardSection>
      )}

      {isVisible('popular_items') && (
        <DashboardSection
          id="popular_items"
          title="Popular Items (90 days)"
          collapsed={collapsedSections['popular_items']}
          onToggleCollapse={toggleSectionCollapse}
          onHide={hideTile}
        >
          <div className="-m-6">
            <PopularItemsRanking days={90} limit={10} />
          </div>
        </DashboardSection>
      )}
    </div>
  )}

  {/* Theme Velocity */}
  {isVisible('theme_velocity') && (
    <DashboardSection
      id="theme_velocity"
      title="Theme Circulation Velocity"
      collapsed={collapsedSections['theme_velocity']}
      onToggleCollapse={toggleSectionCollapse}
      onHide={hideTile}
    >
      <ThemeVelocityChart days={90} />
    </DashboardSection>
  )}

  {/* Two-column: Hold Queue + System Alerts */}
  {(isVisible('hold_queue') || isVisible('system_alerts')) && (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {isVisible('hold_queue') && (
        <DashboardSection
          id="hold_queue"
          title="Hold Queue Status"
          collapsed={collapsedSections['hold_queue']}
          onToggleCollapse={toggleSectionCollapse}
          onHide={hideTile}
        >
          <div className="-m-6">
            <HoldQueueStatus />
          </div>
        </DashboardSection>
      )}

      {isVisible('system_alerts') && (
        <DashboardSection
          id="system_alerts"
          title="System Alerts"
          collapsed={collapsedSections['system_alerts']}
          onToggleCollapse={toggleSectionCollapse}
          onHide={hideTile}
        >
          <div className="-m-6">
            <SystemAlertsPanel />
          </div>
        </DashboardSection>
      )}
    </div>
  )}

  {/* Staff Wellness */}
  {isVisible('emotional_support') && (
    <DashboardSection
      id="emotional_support"
      title="Staff Wellness"
      collapsed={collapsedSections['emotional_support']}
      onToggleCollapse={toggleSectionCollapse}
      onHide={hideTile}
      transparent
    >
      <EmotionalSupportPanel />
    </DashboardSection>
  )}

  {/* Footer info */}
  <div className="text-center text-sm text-earth-600 dark:text-earth-300">
    <p>
      Last updated: {metrics?.timestamp ? new Date(metrics.timestamp).toLocaleString() : 'N/A'}
    </p>
    <p className="mt-1">
      Dashboard refreshes automatically every minute • WebSocket connection{' '}
      <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
        {isConnected ? 'active' : 'inactive'}
      </span>
    </p>
  </div>
</div>
```

- [ ] **Step 4: Verify it compiles and renders**

Run: `cd /opt/l30 && docker-compose exec frontend npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: No type errors

Then visually verify the dashboard loads at `https://littleschitt.com/staff` — tiles should render with hide (X) and collapse controls. Customize popover should toggle tiles on/off.

- [ ] **Step 5: Commit**

```bash
cd /opt/l30
git add frontend/src/pages/staff/LibraryDashboardPage.tsx
git commit -m "feat: wire role-based hideable tiles into staff dashboard"
```

---

## Task 3: Add collapsible sidebar to StaffLayout + UnifiedStaffSidebar

**Files:**
- Modify: `frontend/src/components/staff/StaffLayout.tsx`
- Modify: `frontend/src/components/staff/UnifiedStaffSidebar.tsx`

This task is **independent** and can run in parallel with Task 1.

- [ ] **Step 1: Update StaffLayout to pass collapse state**

In `StaffLayout.tsx`, add the preferences import and read collapsed state:

Add import at top:
```typescript
import { usePreferences } from '../../contexts/PreferencesContext'
```

Inside the component, after the existing `useAuth` call, add:
```typescript
const { preferences, updatePreferences } = usePreferences()
const sidebarCollapsed = preferences.sidebar_collapsed ?? false

const toggleSidebarCollapse = async () => {
  await updatePreferences({ sidebar_collapsed: !sidebarCollapsed })
}
```

Replace the desktop sidebar container (the `<div className="hidden lg:flex ...">` block) with:

```tsx
{/* Desktop sidebar - fixed left */}
<div
  className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:self-start lg:max-h-screen lg:overflow-y-auto transition-all duration-200 ${
    sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
  }`}
>
  <UnifiedStaffSidebar
    collapsed={sidebarCollapsed}
    onToggleCollapse={toggleSidebarCollapse}
  />
</div>
```

The mobile sidebar stays unchanged — no `collapsed` prop passed.

- [ ] **Step 2: Update UnifiedStaffSidebar props interface**

In `UnifiedStaffSidebar.tsx`, update the props interface:

```typescript
interface UnifiedStaffSidebarProps {
  isOpen?: boolean
  onClose?: () => void
  isMobile?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
}
```

Update the destructuring:

```typescript
export const UnifiedStaffSidebar: React.FC<UnifiedStaffSidebarProps> = ({
  isOpen = true,
  onClose,
  isMobile = false,
  collapsed = false,
  onToggleCollapse,
}) => {
```

- [ ] **Step 3: Add ChevronsLeft/ChevronsRight to imports**

Add to the existing lucide-react import line:

```typescript
import {
  // ... existing imports ...
  ChevronsLeft, ChevronsRight,
} from 'lucide-react'
```

- [ ] **Step 4: Update the aside element width**

Replace the `<aside>` className logic:

```tsx
<aside
  className={clsx(
    'bg-lsc-white dark:bg-earth-800 overflow-y-auto transition-all duration-200',
    isMobile
      ? 'fixed inset-0 top-0 z-50 w-72 shadow-xl'
      : collapsed
        ? 'w-16 flex-shrink-0 hidden lg:block'
        : 'w-64 flex-shrink-0 hidden lg:block',
  )}
>
```

- [ ] **Step 5: Update sidebar header for collapsed mode**

Replace the sidebar header block with:

```tsx
{/* Sidebar header */}
<div className="p-4 bg-earth-900 dark:bg-earth-950 text-white">
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-white/10 dark:bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
        <Shield aria-hidden="true" className="w-6 h-6 text-lsc-cream dark:text-lsc-cream" />
      </div>
      {!collapsed && (
        <div>
          <p className="font-semibold">Staff Portal</p>
          <p className="text-sm text-lsc-cream">{roleLabel}</p>
        </div>
      )}
    </div>
    {isMobile && onClose && (
      <button
        onClick={onClose}
        className="p-2 hover:bg-white/20 rounded-lg transition-colors"
        aria-label="Close sidebar"
      >
        <X className="w-5 h-5" />
      </button>
    )}
  </div>
</div>
```

- [ ] **Step 6: Update category headers for collapsed mode**

Replace the category button inside the `.map()`:

```tsx
<button
  onClick={() => toggleCategory(category.id)}
  className={clsx(
    'w-full flex items-center px-3 py-2 rounded-xl transition-colors',
    collapsed ? 'justify-center' : 'justify-between',
    hasActiveItem
      ? 'bg-lsc-orange/10 dark:bg-lsc-orange/15'
      : 'hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10',
  )}
  aria-expanded={isExpanded}
  title={collapsed ? category.label : undefined}
>
  <span className={clsx(
    'flex items-center text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70',
    collapsed ? '' : 'gap-2',
  )}>
    <CatIcon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
    {!collapsed && category.label}
  </span>
  {!collapsed && (
    isExpanded ? (
      <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
    ) : (
      <ChevronRight aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
    )
  )}
</button>
```

- [ ] **Step 7: Update nav items for collapsed mode**

Replace the `<Link>` inside the items map:

```tsx
<Link
  key={item.path}
  to={item.path}
  onClick={isMobile && onClose ? () => setTimeout(onClose, 0) : undefined}
  className={clsx(
    'flex items-center rounded-xl text-sm font-medium transition-colors',
    collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2',
    active
      ? 'bg-lsc-orange/10 dark:bg-lsc-orange/15 text-lsc-orange dark:text-lsc-cream font-semibold'
      : 'text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 hover:text-lsc-orange',
  )}
  title={collapsed ? item.label : undefined}
>
  <ItemIcon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
  {!collapsed && <span className="truncate">{item.label}</span>}
</Link>
```

- [ ] **Step 8: Add the collapse toggle button at sidebar bottom**

Just before the closing `</aside>` tag, after the `</nav>`, add:

```tsx
{/* Collapse toggle — desktop only */}
{!isMobile && onToggleCollapse && (
  <div className="mt-auto p-2 border-t border-earth-200 dark:border-earth-700">
    <button
      onClick={onToggleCollapse}
      className={clsx(
        'w-full flex items-center rounded-xl px-3 py-2 text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 transition-colors',
        collapsed ? 'justify-center' : 'gap-2',
      )}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {collapsed ? (
        <ChevronsRight className="w-4 h-4" />
      ) : (
        <>
          <ChevronsLeft className="w-4 h-4" />
          <span>Collapse</span>
        </>
      )}
    </button>
  </div>
)}
```

Also ensure the `<aside>` uses flex column layout so `mt-auto` works on the toggle. Update the aside to include `flex flex-col`:

```tsx
<aside
  className={clsx(
    'bg-lsc-white dark:bg-earth-800 overflow-y-auto transition-all duration-200 flex flex-col',
    // ... rest of classes
  )}
>
```

And wrap `<nav>` content in a flex-grow container by adding `className="p-2 flex-1"` to the nav element.

- [ ] **Step 9: Verify it compiles and renders**

Run: `cd /opt/l30 && docker-compose exec frontend npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: No type errors

Then visually verify at `https://littleschitt.com/staff`:
- Sidebar shows collapse button at bottom
- Clicking it collapses to icon-only (64px/w-16)
- Hovering icons shows tooltip labels
- Clicking collapsed category expands its items as icons
- Active item still highlighted
- Refreshing page preserves collapsed state

- [ ] **Step 10: Commit**

```bash
cd /opt/l30
git add frontend/src/components/staff/StaffLayout.tsx frontend/src/components/staff/UnifiedStaffSidebar.tsx
git commit -m "feat: add collapsible icon-only sidebar with preference persistence"
```

---

## Task 4: Integration test — verify both features work together

**Files:** None (manual verification only)

Depends on Tasks 2 and 3.

- [ ] **Step 1: Test tile hiding flow**

1. Load `https://littleschitt.com/staff` as an admin user
2. Verify all 7 tiles render
3. Click Customize gear → toggle off "Theme Velocity"
4. Confirm tile disappears
5. Refresh page → tile should still be hidden (preference persisted)
6. Click Customize → "Reset to defaults" → tile reappears

- [ ] **Step 2: Test role-based defaults**

If testable: log in as a STAFF-role user and verify only `kpi_metrics`, `overdue_mgmt`, `hold_queue`, `system_alerts` render. The customize dropdown should only list those minus KPI.

- [ ] **Step 3: Test sidebar collapse**

1. Click "Collapse" at sidebar bottom
2. Sidebar narrows to icon-only width
3. Hover icons → tooltips appear
4. Click a category icon → items expand as icons
5. Click a nav icon → navigates correctly
6. Refresh page → sidebar stays collapsed
7. Click expand (ChevronsRight) → sidebar returns to full width

- [ ] **Step 4: Test dark mode**

Toggle dark mode and verify both features render correctly — customize popover, hidden tiles, collapsed sidebar all use dark: variants.

- [ ] **Step 5: Test mobile**

Resize to mobile width:
- Sidebar should use hamburger overlay (no collapse toggle visible)
- Dashboard tiles should respect hidden preferences
- Customize popover should work on mobile viewport

- [ ] **Step 6: Commit (if any fixes needed)**

```bash
cd /opt/l30
git add -u
git commit -m "fix: integration fixes for dashboard customization"
```

---

## Parallelism Guide

```
Task 1 (useDashboardTiles hook) ──→ Task 2 (wire into dashboard page) ──→ Task 4 (integration)
Task 3 (collapsible sidebar)     ─────────────────────────────────────────→ Task 4 (integration)
```

**Task 1 and Task 3 can run in parallel** — they touch completely different files.
Task 2 depends on Task 1. Task 4 depends on Tasks 2 and 3.
