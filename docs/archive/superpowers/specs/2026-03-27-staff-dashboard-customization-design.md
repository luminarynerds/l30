# Staff Dashboard Customization — Design Spec

**Date:** 2026-03-27
**Scope:** Two features for the L30 staff dashboard — role-based hideable tiles and collapsible sidebar

---

## Feature 1: Hideable Dashboard Tiles

### Overview

Dashboard tiles are shown based on staff role, with personal overrides to hide tiles. No backend changes — purely frontend using existing preferences infrastructure.

### Tile Registry

| ID                 | Component                | Description                          |
|--------------------|--------------------------|--------------------------------------|
| `kpi_metrics`      | `DashboardMetrics`       | KPI cards (always visible, non-hideable) |
| `overdue_mgmt`     | `OverdueManagementPanel` | Overdue items table with actions     |
| `popular_items`    | `PopularItemsRanking`    | Top borrowing titles (90 days)       |
| `theme_velocity`   | `ThemeVelocityChart`     | Subject circulation velocity         |
| `hold_queue`       | `HoldQueueStatus`        | Hold queue analytics                 |
| `system_alerts`    | `SystemAlertsPanel`      | Operational alerts                   |
| `emotional_support`| `EmotionalSupportPanel`  | Staff wellness                       |

### Role Defaults

| Role            | Visible Tiles                                                     |
|-----------------|-------------------------------------------------------------------|
| `front_desk`    | `kpi_metrics`, `overdue_mgmt`, `hold_queue`, `system_alerts`      |
| `cataloger`     | `kpi_metrics`, `popular_items`, `theme_velocity`, `hold_queue`    |
| `youth_services`| `kpi_metrics`, `popular_items`, `hold_queue`, `emotional_support` |
| `manager`       | All 7                                                             |
| `admin`         | All 7                                                             |

### User Overrides

- Stored in `preferences.dashboard_layout.hidden_tiles: string[]`
- Visible tiles = role defaults minus `hidden_tiles`
- `kpi_metrics` is always visible and excluded from the customize UI

### New Hook: `useDashboardTiles`

**File:** `frontend/src/hooks/useDashboardTiles.ts`

- Reads user's staff role from `AuthContext`
- Maps role to default tile set using `TILE_ROLE_DEFAULTS`
- Reads `hidden_tiles` from `PreferencesContext`
- Returns `{ visibleTiles: string[], hideTile(id), showTile(id), resetToDefaults(), availableTiles }`
- `availableTiles` = role defaults minus `kpi_metrics` (tiles that appear in customize UI)

### Customize UI

- Gear icon button added to `LibraryDashboardPage` header bar (next to Refresh/Export)
- Opens a dropdown/popover listing `availableTiles` with toggle switches
- Each toggle: on = visible, off = hidden
- "Reset to defaults" link at bottom clears `hidden_tiles` array
- Changes persist immediately via `updatePreferences()`

### Dashboard Rendering Changes

`LibraryDashboardPage.tsx`:
- Import and call `useDashboardTiles()`
- Wrap each tile section in a visibility check: `{visibleTiles.includes('tile_id') && <Component />}`
- KPI metrics section renders unconditionally (always visible)

---

## Feature 2: Collapsible Sidebar

### Overview

Desktop sidebar collapses to icon-only mode (64px). State persists via existing `sidebar_collapsed` preference field. Mobile behavior unchanged.

### State Management

- `sidebar_collapsed` boolean from `PreferencesContext` (already in schema, default: `false`)
- `StaffLayout` reads preference and passes to `UnifiedStaffSidebar`
- Toggle calls `updatePreferences({ sidebar_collapsed: !current })`

### Layout Changes (`StaffLayout.tsx`)

- Desktop sidebar container: `w-64` expanded, `w-16` collapsed
- `transition-all duration-200` for smooth width animation
- Main content reflows via existing `flex-1 min-w-0`
- Passes `collapsed` and `onToggleCollapse` props to `UnifiedStaffSidebar`

### Sidebar Changes (`UnifiedStaffSidebar.tsx`)

**Expanded (current behavior):** No changes.

**Collapsed mode:**
- Width: 64px
- Header: branded icon only (no "Staff Portal" text, no role label)
- Category headers: icon only, centered, no label, no chevron
- Nav items: icon only, centered
- Tooltips on hover for all icons (item/category labels)
- Clicking a category still expands its items (shown as icons)
- Active item retains highlight background

**Toggle button:**
- Pinned at sidebar bottom
- Expanded state: left-pointing `ChevronsLeft` icon + "Collapse" text
- Collapsed state: right-pointing `ChevronsRight` icon only, centered
- Consistent styling with sidebar elements

### Mobile

- No changes. Hamburger overlay pattern is desktop-only (`lg:hidden`)
- Collapse toggle hidden on mobile via `hidden lg:block`

---

## Files Modified

| File | Changes |
|------|---------|
| `frontend/src/hooks/useDashboardTiles.ts` | **New** — role defaults, visibility logic, hide/show/reset |
| `frontend/src/pages/staff/LibraryDashboardPage.tsx` | Wire up `useDashboardTiles`, add customize gear button + popover, conditional tile rendering |
| `frontend/src/components/staff/StaffLayout.tsx` | Read `sidebar_collapsed` pref, pass to sidebar, dynamic width classes |
| `frontend/src/components/staff/UnifiedStaffSidebar.tsx` | Accept `collapsed`/`onToggleCollapse` props, icon-only mode, tooltips, toggle button |

## Files NOT Modified

- `PreferencesContext.tsx` — `sidebar_collapsed` and `dashboard_layout` already exist
- `useDashboardLayout.ts` — not used; `useDashboardTiles` is simpler and purpose-built
- Backend — no migrations, no new endpoints, no schema changes
