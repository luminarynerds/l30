# Library Operations Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consolidate library operations admin pages into unified dashboard(s).
**Architecture:** Same pattern as AI Settings and Compliance dashboards.
**Tech Stack:** React, TypeScript, React Router (hash routing), SectionShell, lucide-react.

**Spec:** `docs/superpowers/specs/2026-04-21-library-operations-dashboard-design.md`

**Split:** 2 dashboards, built in order:
1. **Circulation & Policy** at `/staff/admin/circulation-policy` (6 cards) -- Phase 1
2. **Library Configuration** at `/staff/admin/library-config` (3 cards) -- Phase 2

User Management and Staff Management stay as standalone pages linked from Settings Hub.

---

## Shared Component Extraction (Pre-Phase)

Before building either dashboard, extract shared DashboardCard and DashboardGrid so both dashboards (and future ones) use the same base components.

---

## Phase 1: Circulation & Policy Dashboard

### File Map

#### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/shared/DashboardCard.tsx` | Reusable status card (extracted from AIStatusCard/ComplianceStatusCard pattern) |
| `frontend/src/components/admin/shared/DashboardGrid.tsx` | Reusable card grid wrapper with skeleton loading |
| `frontend/src/components/admin/circulation-policy/CirculationPolicyDashboard.tsx` | Card grid landing with status fetching for 6 cards |
| `frontend/src/components/admin/circulation-policy/CirculationRulesSection.tsx` | Wraps AdminCirculationRulesPage content |
| `frontend/src/components/admin/circulation-policy/FinancialSection.tsx` | Wraps AdminFinancialConfigPage content |
| `frontend/src/components/admin/circulation-policy/PatronSettingsSection.tsx` | Wraps AdminPatronSettingsPage content |
| `frontend/src/components/admin/circulation-policy/StaffSettingsSection.tsx` | Wraps AdminStaffSettingsPage content |
| `frontend/src/components/admin/circulation-policy/SystemLimitsSection.tsx` | Wraps AdminSystemLimitsPage content |
| `frontend/src/components/admin/circulation-policy/MaterialCostsSection.tsx` | Wraps AdminMaterialCostsPage content |
| `frontend/src/pages/AdminCirculationPolicyDashboardPage.tsx` | Unified page: dashboard + hash routing + lazy loading |

#### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Replace 11 Library Operations items with 4 (2 dashboards + 2 CRUD) |
| `frontend/src/routes/AdminRoutes.tsx` | Add circulation-policy route, add redirects for old routes |
| `frontend/src/routes/StaffRoutes.tsx` | Add circulation-policy route, add redirects for old routes |

#### Deleted Files (Task 8, after verification)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/AdminCirculationRulesPage.tsx` | CirculationRulesSection |
| `frontend/src/pages/AdminFinancialConfigPage.tsx` | FinancialSection |
| `frontend/src/pages/AdminPatronSettingsPage.tsx` | PatronSettingsSection |
| `frontend/src/pages/AdminStaffSettingsPage.tsx` | StaffSettingsSection |
| `frontend/src/pages/AdminSystemLimitsPage.tsx` | SystemLimitsSection |
| `frontend/src/pages/AdminMaterialCostsPage.tsx` | MaterialCostsSection |

---

## Task 1: Extract Shared DashboardCard Component

**Files:**
- Create: `frontend/src/components/admin/shared/DashboardCard.tsx`
- Create: `frontend/src/components/admin/shared/DashboardGrid.tsx`

DashboardCard is a generic version of AIStatusCard/ComplianceStatusCard. No locality badge, no compliance status badge -- just icon, title, description, status items, and click handler. Both dashboards will use it.

- [ ] **Step 1: Create DashboardCard**

```tsx
// frontend/src/components/admin/shared/DashboardCard.tsx
import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

interface StatusItem {
  label: string
  value: string | number
}

interface DashboardCardProps {
  id: string
  icon: ReactNode
  title: string
  description: string
  statusItems: StatusItem[]
  onClick: (id: string) => void
}

export function DashboardCard({ id, icon, title, description, statusItems, onClick }: DashboardCardProps) {
  return (
    <button
      onClick={() => onClick(id)}
      className="w-full text-left bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-lsc-orange/50 dark:hover:border-lsc-orange/50 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 focus:ring-offset-2 dark:focus:ring-offset-earth-900 group"
      aria-label={`${title}. ${description}. Click to configure.`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg" aria-hidden="true">
            {icon}
          </div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3>
        </div>
        <ChevronRight
          className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30 group-hover:text-lsc-orange transition-colors flex-shrink-0 mt-1"
          aria-hidden="true"
        />
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">{description}</p>
      {statusItems.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {statusItems.map((item) => (
            <div key={item.label} className="text-xs">
              <span className="text-lsc-dark/50 dark:text-lsc-cream/50">{item.label}: </span>
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Create DashboardGrid**

```tsx
// frontend/src/components/admin/shared/DashboardGrid.tsx
import type { ReactNode } from 'react'

interface DashboardGridProps {
  label: string
  loading?: boolean
  skeletonCount?: number
  children: ReactNode
}

export function DashboardGrid({ label, loading, skeletonCount = 6, children }: DashboardGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true" aria-label={`Loading ${label}`}>
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <div key={i} className="h-44 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <nav aria-label={label}>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {children}
      </div>
    </nav>
  )
}
```

- [ ] **Step 3: Verify TypeScript**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 4: Commit**
```
feat: add shared DashboardCard and DashboardGrid components
```

---

## Task 2: CirculationPolicyDashboard Component

**Files:**
- Create: `frontend/src/components/admin/circulation-policy/CirculationPolicyDashboard.tsx`

Card grid landing view with 6 cards. Fetches summary status for each card using their respective API patterns.

- [ ] **Step 1: Create CirculationPolicyDashboard**

Build the card grid with these 6 cards:

| Card | Icon | Hash | Status items to fetch |
|------|------|------|----------------------|
| Circulation Rules | `RefreshCcw` | `#circulation-rules` | Material types configured, special rules active |
| Financial Policies | `DollarSign` | `#financial` | Daily fine rate, max fine, grace period |
| Patron Types & Policies | `Users` | `#patron-settings` | Patron types count, self-registration on/off, card expiry |
| Staff Roles & Policies | `UserCog` | `#staff-settings` | Roles defined, departments, 2FA status |
| System Limits | `Gauge` | `#system-limits` | COPPA threshold, age transition, card grace period |
| Material Costs | `Package` | `#material-costs` | Cost entries count, categories count |

Use `DashboardCard` and `DashboardGrid` from shared components. Each card calls `onSelectSection(id)` on click.

Status fetching pattern: Use `Promise.allSettled` to fetch data from existing API endpoints in parallel. If an endpoint fails, show the card with empty status items (graceful degradation). Follow the same pattern as `ComplianceDashboard.tsx`.

API calls per card:
- Circulation Rules: `useConfigurationSection('circulation_rules')` data or equivalent fetch
- Financial Policies: `useConfigurationSection('financial')` data or equivalent fetch
- Patron Settings: `useConfigurationSection('patron_settings')` data or equivalent fetch
- Staff Settings: direct `api.get` calls (same as AdminStaffSettingsPage)
- System Limits: `useOrganizationFeaturesFields` data or equivalent fetch
- Material Costs: material-costs API endpoints

Note: The dashboard only needs summary counts/values for the cards, not full data. If the existing hooks pull too much data, a simpler fetch to grab counts is fine. The section wrappers will do the full data loading.

- [ ] **Step 2: Verify TypeScript**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Commit**
```
feat: add CirculationPolicyDashboard card grid component
```

---

## Task 3: Build 6 Section Wrappers (Circulation & Policy)

**Files:**
- Create: `frontend/src/components/admin/circulation-policy/CirculationRulesSection.tsx`
- Create: `frontend/src/components/admin/circulation-policy/FinancialSection.tsx`
- Create: `frontend/src/components/admin/circulation-policy/PatronSettingsSection.tsx`
- Create: `frontend/src/components/admin/circulation-policy/StaffSettingsSection.tsx`
- Create: `frontend/src/components/admin/circulation-policy/SystemLimitsSection.tsx`
- Create: `frontend/src/components/admin/circulation-policy/MaterialCostsSection.tsx`

Each section wrapper follows the AuditSection pattern from the Compliance dashboard:
1. Import `SectionShell` from `../ai-settings/SectionShell`
2. Accept `onBack: () => void` prop
3. Define tabs matching the existing page's sections/tabs
4. Render SectionShell with `backLabel="Back to Circulation & Policy"`
5. Extract the inner content from the existing standalone page (everything inside the AdminShell wrapper) and render it within the SectionShell tabs

- [ ] **Step 1: Create CirculationRulesSection.tsx**

Tabs: Default Rules, Patron/Material Matrix, Special Rules, Material Types
Source: AdminCirculationRulesPage (797 lines) -- extract content from AdminShell wrapper
API: `useConfigurationSection('circulation_rules')`
`backLabel`: "Back to Circulation & Policy"

- [ ] **Step 2: Create FinancialSection.tsx**

Tabs: Fine Policies, Damage Charges, Lost Items, Claims & Limits
Source: AdminFinancialConfigPage (241 lines) -- uses SettingsFormPage pattern
API: `useConfigurationSection('financial')`
`backLabel`: "Back to Circulation & Policy"

Include audit trail accordion below tabs if the original page has one.

- [ ] **Step 3: Create PatronSettingsSection.tsx**

Tabs: Patron Types, Registration, Card Policies, Privacy & Data, Communications
Source: AdminPatronSettingsPage (470 lines)
API: `useConfigurationSection('patron_settings')`
`backLabel`: "Back to Circulation & Policy"

Add info banner in the tab that shows per-type fine rates: "Per-type fine rates override the global rate set in Financial Policies."

- [ ] **Step 4: Create StaffSettingsSection.tsx**

Tabs: Roles & Permissions, Departments, Staff Policies, Scheduling, Training
Source: AdminStaffSettingsPage (667 lines) -- uses direct api calls, not useConfigurationSection
API: Direct `api.get/patch` calls (same as current page)
`backLabel`: "Back to Circulation & Policy"

- [ ] **Step 5: Create SystemLimitsSection.tsx**

Tabs: Age & Compliance, Circulation Limits, Inactive Accounts, Content Limits
Source: AdminSystemLimitsPage (452 lines) -- has collapsible sections with impact panels
API: `useOrganizationFeaturesFields`
`backLabel`: "Back to Circulation & Policy"

- [ ] **Step 6: Create MaterialCostsSection.tsx**

Tabs: Dashboard, Cost Entries, Categories, Reports
Source: AdminMaterialCostsPage (72 lines) -- thin wrapper, delegates to 4 tab components
API: Dedicated material-costs API via react-query
`backLabel`: "Back to Circulation & Policy"

This is the simplest wrapper since the existing page already uses a tab structure. Re-use the tab components directly.

- [ ] **Step 7: Verify the build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -30
```

- [ ] **Step 8: Commit**
```
feat: add 6 section wrappers for Circulation & Policy dashboard
```

---

## Task 4: AdminCirculationPolicyDashboardPage

**Files:**
- Create: `frontend/src/pages/AdminCirculationPolicyDashboardPage.tsx`

Follow the exact pattern from `AdminComplianceDashboardPage.tsx` / `AdminAISettingsPage.tsx`:

1. Lazy-load all 6 section components
2. Define `VALID_SECTIONS` array with section IDs
3. Parse hash from URL (`parseSectionFromHash`)
4. Show `CirculationPolicyDashboard` when no section is active
5. Show the active section component (lazy-loaded with Suspense fallback) when a hash is present
6. Wrap in `AdminShell` with title "Circulation & Policy" and icon from lucide-react
7. Handle back navigation (clear hash), section selection (set hash), browser back/forward (sync from location.hash)

- [ ] **Step 1: Create AdminCirculationPolicyDashboardPage**

```tsx
// frontend/src/pages/AdminCirculationPolicyDashboardPage.tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ScrollText, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { CirculationPolicyDashboard } from '../components/admin/circulation-policy/CirculationPolicyDashboard'

type SectionId = 'circulation-rules' | 'financial' | 'patron-settings' | 'staff-settings' | 'system-limits' | 'material-costs'

const CirculationRulesSection = lazy(() =>
  import('../components/admin/circulation-policy/CirculationRulesSection').then(m => ({ default: m.CirculationRulesSection }))
)
const FinancialSection = lazy(() =>
  import('../components/admin/circulation-policy/FinancialSection').then(m => ({ default: m.FinancialSection }))
)
const PatronSettingsSection = lazy(() =>
  import('../components/admin/circulation-policy/PatronSettingsSection').then(m => ({ default: m.PatronSettingsSection }))
)
const StaffSettingsSection = lazy(() =>
  import('../components/admin/circulation-policy/StaffSettingsSection').then(m => ({ default: m.StaffSettingsSection }))
)
const SystemLimitsSection = lazy(() =>
  import('../components/admin/circulation-policy/SystemLimitsSection').then(m => ({ default: m.SystemLimitsSection }))
)
const MaterialCostsSection = lazy(() =>
  import('../components/admin/circulation-policy/MaterialCostsSection').then(m => ({ default: m.MaterialCostsSection }))
)

const VALID_SECTIONS: SectionId[] = ['circulation-rules', 'financial', 'patron-settings', 'staff-settings', 'system-limits', 'material-costs']

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminCirculationPolicyDashboardPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState<SectionId | null>(
    parseSectionFromHash(location.hash)
  )

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  useEffect(() => {
    setActiveSection(parseSectionFromHash(location.hash))
  }, [location.hash])

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSection(id)
    navigate(`#${id}`, { replace: false })
  }, [navigate])

  const handleBack = useCallback(() => {
    setActiveSection(null)
    navigate('#', { replace: false })
  }, [navigate])

  const sectionMap: Record<SectionId, React.ReactNode> = {
    'circulation-rules': <CirculationRulesSection onBack={handleBack} />,
    financial: <FinancialSection onBack={handleBack} />,
    'patron-settings': <PatronSettingsSection onBack={handleBack} />,
    'staff-settings': <StaffSettingsSection onBack={handleBack} />,
    'system-limits': <SystemLimitsSection onBack={handleBack} />,
    'material-costs': <MaterialCostsSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="Circulation & Policy"
      icon={<ScrollText className="w-5 h-5" />}
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <CirculationPolicyDashboard onSelectSection={handleSelectSection as (id: string) => void} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Commit**
```
feat: add AdminCirculationPolicyDashboardPage with hash routing
```

---

## Task 5: Update Routes for Circulation & Policy

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Add at top with other lazy imports:
```tsx
const AdminCirculationPolicyDashboardPage = lazy(() => import("../pages/AdminCirculationPolicyDashboardPage"))
```

Add new route:
```tsx
<Route path="circulation-policy" element={<AdminAuth><AdminCirculationPolicyDashboardPage /></AdminAuth>} />
```

Replace old standalone routes with redirects:
```tsx
<Route path="financial-config" element={<Navigate to="/staff/admin/circulation-policy#financial" replace />} />
<Route path="system-limits" element={<Navigate to="/staff/admin/circulation-policy#system-limits" replace />} />
<Route path="material-costs" element={<Navigate to="/staff/admin/circulation-policy#material-costs" replace />} />
```

Remove the old lazy imports for AdminFinancialConfigPage, AdminSystemLimitsPage, AdminMaterialCostsPage once redirects are in place.

- [ ] **Step 2: Update StaffRoutes.tsx**

Add at top with other lazy imports:
```tsx
const AdminCirculationPolicyDashboardPage = lazy(() => import("../pages/AdminCirculationPolicyDashboardPage"))
```

Add new route:
```tsx
<Route path="admin/circulation-policy" element={<AdminAuth><AdminCirculationPolicyDashboardPage /></AdminAuth>} />
```

Replace old standalone routes with redirects:
```tsx
<Route path="admin/patron-settings" element={<Navigate to="/staff/admin/circulation-policy#patron-settings" replace />} />
<Route path="admin/staff-settings" element={<Navigate to="/staff/admin/circulation-policy#staff-settings" replace />} />
<Route path="admin/circulation-rules" element={<Navigate to="/staff/admin/circulation-policy#circulation-rules" replace />} />
```

Remove the old lazy imports for AdminPatronSettingsPage, AdminStaffSettingsPage, AdminCirculationRulesPage once redirects are in place.

Also add redirects in StaffRoutes for routes that lived in AdminRoutes (financial-config, system-limits, material-costs):
```tsx
<Route path="admin/financial-config" element={<Navigate to="/staff/admin/circulation-policy#financial" replace />} />
<Route path="admin/system-limits" element={<Navigate to="/staff/admin/circulation-policy#system-limits" replace />} />
<Route path="admin/material-costs" element={<Navigate to="/staff/admin/circulation-policy#material-costs" replace />} />
```

- [ ] **Step 3: Verify the build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 4: Commit**
```
feat: add circulation-policy route and redirect old library operations routes
```

---

## Task 6: Update Settings Hub (Partial -- Circulation & Policy only)

**Files:**
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`

- [ ] **Step 1: Update AdminSettingsHubPage.tsx**

In the "Library Operations" category (line ~34), replace the 11 items with 6 (keeping Library Configuration items as direct links until Phase 2):

```tsx
{
  title: "Library Operations",
  items: [
    { label: "Circulation & Policy", path: "/staff/admin/circulation-policy", description: "Borrowing rules, fines, patron and staff policies, limits, and costs" },
    { label: "Site Settings", path: "/staff/admin/site-settings", description: "General library configuration" },
    { label: "Organization Features", path: "/staff/admin/features", description: "Enable or disable system features" },
    { label: "Community Resources", path: "/staff/admin/community-resources", description: "Manage community resource links shown on public pages" },
    { label: "User Management", path: "/staff/admin/users", description: "Patron accounts and roles" },
    { label: "Staff Management", path: "/staff/admin/staff", description: "Staff accounts and permissions" },
  ],
}
```

The 3 Library Configuration items (Site Settings, Organization Features, Community Resources) keep their direct links until Phase 2 replaces them with a single "Library Configuration" dashboard link.

- [ ] **Step 2: Verify the build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Commit**
```
feat: update Settings Hub to use Circulation & Policy dashboard link
```

---

## Task 7: Deploy and Verify Circulation & Policy

- [ ] **Step 1: Full build**
```bash
cd /opt/l30/frontend && npm run build 2>&1 | tail -10
```

- [ ] **Step 2: Deploy and verify**
```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Manual checks:
- Navigate to `/staff/admin/circulation-policy` -- should see 6 cards
- Click each card -- should open section with tabs and back button
- Test back button -- returns to card grid
- Test browser back -- returns to card grid
- Test old URLs redirect: `/staff/admin/circulation-rules`, `/staff/admin/financial-config`, etc.
- Test Settings Hub -- "Circulation & Policy" link works

- [ ] **Step 3: Accessibility spot-check**
- Keyboard: Tab through cards, Enter to select, Escape to go back
- Screen reader: Cards have aria-labels, sections have aria-label, tab panels have proper ARIA roles
- Focus: Visible focus rings on all interactive elements

- [ ] **Step 4: Commit any fixes**

---

## Task 8: Delete Old Standalone Pages (Circulation & Policy)

Only do this after Task 7 verification passes.

- [ ] **Step 1: Delete old pages**

Delete these standalone page files:
- `frontend/src/pages/AdminCirculationRulesPage.tsx`
- `frontend/src/pages/AdminFinancialConfigPage.tsx`
- `frontend/src/pages/AdminPatronSettingsPage.tsx`
- `frontend/src/pages/AdminStaffSettingsPage.tsx`
- `frontend/src/pages/AdminSystemLimitsPage.tsx`
- `frontend/src/pages/AdminMaterialCostsPage.tsx`

Remove any remaining imports of these pages from route files (should already be replaced with redirects, but verify no dangling imports).

- [ ] **Step 2: Verify build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Deploy and verify redirects still work**
```bash
cd /opt/l30 && docker compose up -d --build frontend
```

- [ ] **Step 4: Commit**
```
refactor: delete standalone pages replaced by Circulation & Policy dashboard
```

---

## Phase 2: Library Configuration Dashboard

### File Map

#### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/library-config/LibraryConfigDashboard.tsx` | Card grid landing with 3 cards |
| `frontend/src/components/admin/library-config/SiteSettingsSection.tsx` | Wraps AdminSiteSettingsPage content |
| `frontend/src/components/admin/library-config/OrganizationFeaturesSection.tsx` | Wraps AdminOrganizationFeaturesPage content |
| `frontend/src/components/admin/library-config/CommunityResourcesSection.tsx` | Wraps AdminCommunityResourcesPage content |
| `frontend/src/pages/AdminLibraryConfigDashboardPage.tsx` | Unified page: dashboard + hash routing + lazy loading |

#### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Replace 3 remaining direct links with Library Configuration dashboard link |
| `frontend/src/routes/AdminRoutes.tsx` | Add library-config route, redirect 3 old routes |
| `frontend/src/routes/StaffRoutes.tsx` | Add library-config route, redirect old routes |

#### Deleted Files (Task 13, after verification)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/AdminSiteSettingsPage.tsx` | SiteSettingsSection |
| `frontend/src/pages/AdminOrganizationFeaturesPage.tsx` | OrganizationFeaturesSection |
| `frontend/src/pages/AdminCommunityResourcesPage.tsx` | CommunityResourcesSection |

---

## Task 9: LibraryConfigDashboard Component

**Files:**
- Create: `frontend/src/components/admin/library-config/LibraryConfigDashboard.tsx`

Card grid with 3 cards. Uses `DashboardCard` and `DashboardGrid` from shared components.

| Card | Icon | Hash | Status items |
|------|------|------|-------------|
| Site Settings | `Settings` | `#site-settings` | Library system name, default loan period, checkout limit |
| Organization Features | `ToggleLeft` | `#features` | Features enabled count out of total |
| Community Resources | `Globe` | `#community-resources` | Resource count, category count, AI-suggested count |

- [ ] **Step 1: Create LibraryConfigDashboard**

Same pattern as CirculationPolicyDashboard. Fetch summary data via `Promise.allSettled`. Use `DashboardGrid` with `skeletonCount={3}`.

- [ ] **Step 2: Verify TypeScript**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Commit**
```
feat: add LibraryConfigDashboard card grid component
```

---

## Task 10: Build 3 Section Wrappers (Library Configuration)

**Files:**
- Create: `frontend/src/components/admin/library-config/SiteSettingsSection.tsx`
- Create: `frontend/src/components/admin/library-config/OrganizationFeaturesSection.tsx`
- Create: `frontend/src/components/admin/library-config/CommunityResourcesSection.tsx`

Same wrapper pattern as Task 3. All use `backLabel="Back to Library Configuration"`.

- [ ] **Step 1: Create SiteSettingsSection.tsx**

Source: AdminSiteSettingsPage (713 lines) -- oldest code, manual state management
API: `api.get/patch` on `/branches/systems/{id}/settings`
Note: Multi-system selector stays in the section header (above tabs).

SectionShell supports max 5 tabs comfortably. This page has 8 form sections. Options:
- Group into fewer tabs (e.g., "Circulation" = Circulation + Fine + Lost, "Operations" = Hold + Transit, "Patrons" = Patron Policies, "Communications" = Notifications, "Features" = Features)
- Or render as a single scrollable form with section headers inside one tab (matching current behavior)
- Recommend: Keep as a single scrollable view with collapsible sections, no tabs. Use SectionShell with a single "Settings" tab, or skip the tab bar and just use the back button + title from SectionShell with one default tab.

`backLabel`: "Back to Library Configuration"

- [ ] **Step 2: Create OrganizationFeaturesSection.tsx**

Tabs: Feature Toggles, Limits & Defaults, Age-Group Limits, Reason for Changes
Source: AdminOrganizationFeaturesPage (338 lines)
API: `useOrganizationFeaturesFields`
`backLabel`: "Back to Library Configuration"

- [ ] **Step 3: Create CommunityResourcesSection.tsx**

Tabs: Resources (category groups with inline editing), AI Discovery
Source: AdminCommunityResourcesPage (546 lines)
API: react-query community-resources endpoints
`backLabel`: "Back to Library Configuration"

Note: The AI discovery modal can stay as-is. No need to make it a separate tab if it is currently a modal triggered from the main view.

- [ ] **Step 4: Verify the build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -30
```

- [ ] **Step 5: Commit**
```
feat: add 3 section wrappers for Library Configuration dashboard
```

---

## Task 11: AdminLibraryConfigDashboardPage

**Files:**
- Create: `frontend/src/pages/AdminLibraryConfigDashboardPage.tsx`

Same pattern as AdminCirculationPolicyDashboardPage. 3 sections: `site-settings`, `features`, `community-resources`.

- [ ] **Step 1: Create AdminLibraryConfigDashboardPage**

```tsx
// frontend/src/pages/AdminLibraryConfigDashboardPage.tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Building2, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { LibraryConfigDashboard } from '../components/admin/library-config/LibraryConfigDashboard'

type SectionId = 'site-settings' | 'features' | 'community-resources'

const SiteSettingsSection = lazy(() =>
  import('../components/admin/library-config/SiteSettingsSection').then(m => ({ default: m.SiteSettingsSection }))
)
const OrganizationFeaturesSection = lazy(() =>
  import('../components/admin/library-config/OrganizationFeaturesSection').then(m => ({ default: m.OrganizationFeaturesSection }))
)
const CommunityResourcesSection = lazy(() =>
  import('../components/admin/library-config/CommunityResourcesSection').then(m => ({ default: m.CommunityResourcesSection }))
)

const VALID_SECTIONS: SectionId[] = ['site-settings', 'features', 'community-resources']

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminLibraryConfigDashboardPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState<SectionId | null>(
    parseSectionFromHash(location.hash)
  )

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  useEffect(() => {
    setActiveSection(parseSectionFromHash(location.hash))
  }, [location.hash])

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSection(id)
    navigate(`#${id}`, { replace: false })
  }, [navigate])

  const handleBack = useCallback(() => {
    setActiveSection(null)
    navigate('#', { replace: false })
  }, [navigate])

  const sectionMap: Record<SectionId, React.ReactNode> = {
    'site-settings': <SiteSettingsSection onBack={handleBack} />,
    features: <OrganizationFeaturesSection onBack={handleBack} />,
    'community-resources': <CommunityResourcesSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="Library Configuration"
      icon={<Building2 className="w-5 h-5" />}
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <LibraryConfigDashboard onSelectSection={handleSelectSection as (id: string) => void} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Commit**
```
feat: add AdminLibraryConfigDashboardPage with hash routing
```

---

## Task 12: Update Routes and Settings Hub for Library Configuration

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Add lazy import:
```tsx
const AdminLibraryConfigDashboardPage = lazy(() => import("../pages/AdminLibraryConfigDashboardPage"))
```

Add new route:
```tsx
<Route path="library-config" element={<AdminAuth><AdminLibraryConfigDashboardPage /></AdminAuth>} />
```

Replace old routes with redirects:
```tsx
<Route path="site-settings" element={<Navigate to="/staff/admin/library-config#site-settings" replace />} />
<Route path="features" element={<Navigate to="/staff/admin/library-config#features" replace />} />
<Route path="community-resources" element={<Navigate to="/staff/admin/library-config#community-resources" replace />} />
```

- [ ] **Step 2: Update StaffRoutes.tsx**

Add lazy import and new route:
```tsx
const AdminLibraryConfigDashboardPage = lazy(() => import("../pages/AdminLibraryConfigDashboardPage"))
// ...
<Route path="admin/library-config" element={<AdminAuth><AdminLibraryConfigDashboardPage /></AdminAuth>} />
```

Add redirects for old routes:
```tsx
<Route path="admin/site-settings" element={<Navigate to="/staff/admin/library-config#site-settings" replace />} />
<Route path="admin/features" element={<Navigate to="/staff/admin/library-config#features" replace />} />
<Route path="admin/community-resources" element={<Navigate to="/staff/admin/library-config#community-resources" replace />} />
```

- [ ] **Step 3: Update AdminSettingsHubPage.tsx**

Replace the Library Operations category with the final 4 items:
```tsx
{
  title: "Library Operations",
  items: [
    { label: "Circulation & Policy", path: "/staff/admin/circulation-policy", description: "Borrowing rules, fines, patron and staff policies, limits, and costs" },
    { label: "Library Configuration", path: "/staff/admin/library-config", description: "Site settings, feature toggles, and community resources" },
    { label: "User Management", path: "/staff/admin/users", description: "Patron accounts and roles" },
    { label: "Staff Management", path: "/staff/admin/staff", description: "Staff accounts and permissions" },
  ],
}
```

- [ ] **Step 4: Verify the build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 5: Commit**
```
feat: add library-config route, redirects, and update Settings Hub to final 4 items
```

---

## Task 13: Delete Old Standalone Pages (Library Configuration)

Only do this after Task 12 verification passes.

- [ ] **Step 1: Delete old pages**

Delete:
- `frontend/src/pages/AdminSiteSettingsPage.tsx`
- `frontend/src/pages/AdminOrganizationFeaturesPage.tsx`
- `frontend/src/pages/AdminCommunityResourcesPage.tsx`

Remove dangling imports from route files.

- [ ] **Step 2: Verify build**
```bash
cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | head -20
```

- [ ] **Step 3: Deploy and verify**
```bash
cd /opt/l30 && docker compose up -d --build frontend
```

- [ ] **Step 4: Commit**
```
refactor: delete standalone pages replaced by Library Configuration dashboard
```

---

## Task 14: Final Verification

- [ ] **Step 1: Full build**
```bash
cd /opt/l30/frontend && npm run build 2>&1 | tail -10
```

- [ ] **Step 2: Deploy and verify both dashboards**
```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Manual checks:
- `/staff/admin/circulation-policy` -- 6 cards, all sections open and back-navigate
- `/staff/admin/library-config` -- 3 cards, all sections open and back-navigate
- All 9 old URLs redirect correctly
- Settings Hub shows 4 items under Library Operations
- User Management and Staff Management still work as standalone pages

- [ ] **Step 3: Accessibility spot-check**
- Keyboard navigation through both dashboards
- Screen reader landmarks and labels
- Focus management on section open/close
- Escape key returns to dashboard
- Arrow keys work in tab bars

- [ ] **Step 4: Commit any final fixes**

---

## Summary

| Phase | Tasks | New Files | Modified Files | Deleted Files |
|-------|-------|-----------|----------------|---------------|
| Shared | 1 | 2 | 0 | 0 |
| Phase 1 (Circulation & Policy) | 2-8 | 8 | 3 | 6 |
| Phase 2 (Library Configuration) | 9-13 | 5 | 3 | 3 |
| Final | 14 | 0 | 0 | 0 |
| **Total** | **14** | **15** | **6** | **9** |
