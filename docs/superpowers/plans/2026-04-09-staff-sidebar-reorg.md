# Staff Sidebar Reorganization — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the staff sidebar from 9 bloated categories / 104 items to 7 task-based categories with collapsible sub-groups, optimized for neurodivergent accessibility and a solo director-librarian.

**Architecture:** Single-file refactor of `UnifiedStaffSidebar.tsx`. The menu data structure gains a `subGroups` concept — categories can contain either flat `items` or nested `subGroups` (each with a label and items). The rendering logic adds a second nesting level with collapsed-by-default sub-groups. Role profiles are remapped to new category IDs.

**Tech Stack:** React, TypeScript, Tailwind CSS, localStorage (sub-group collapse persistence)

**Spec:** `docs/superpowers/specs/2026-04-09-staff-sidebar-reorg-design.md`

---

### Task 1: Update types and role profiles

**Files:**
- Modify: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx:19-58`

- [ ] **Step 1: Update the `MenuCategory` interface to support sub-groups**

Add a `SubGroup` interface and update `MenuCategory` to support either flat items or sub-groups:

```typescript
interface SubGroup {
  label: string
  items: MenuItem[]
  /** If set, sub-group collapses by default */
  defaultCollapsed?: boolean
}

interface MenuCategory {
  id: string
  label: string
  icon: React.ElementType
  /** Flat items (use for simple categories like Front Desk, Reports) */
  items?: MenuItem[]
  /** Sub-groups (use for Collection, Library, Admin) */
  subGroups?: SubGroup[]
  /** Which profile abilities grant access to this category */
  access: string[]
  /** If set, entire category is gated behind this feature flag */
  featureFlag?: string
}
```

- [ ] **Step 2: Update ROLE_PROFILES with new category IDs**

Replace the existing `ROLE_PROFILES` constant:

```typescript
const ROLE_PROFILES: Record<string, string[]> = {
  front_desk:    ['dashboard', 'front_desk'],
  cataloger:     ['dashboard', 'front_desk', 'collection'],
  youth_services:['dashboard', 'library'],
  manager:       ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
  admin:         ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  board_member:  ['dashboard', 'board'],
}
```

- [ ] **Step 3: Update roleLabel map**

Find the `roleLabel` useMemo (around line 358) and add the new role:

```typescript
const labels: Record<string, string> = {
  front_desk: 'Front Desk',
  cataloger: 'Cataloger',
  youth_services: 'Youth Services',
  manager: 'Manager',
  admin: 'Administrator',
  board_member: 'Board Member',
}
```

- [ ] **Step 4: Remove TEAM_ELEVATED_ITEMS**

Delete line 246:
```typescript
const TEAM_ELEVATED_ITEMS = new Set(['/staff/marketing-hub', '/staff/reports', '/staff/analytics'])
```

This is no longer needed — the items move to appropriate categories with proper access controls.

### Task 2: Replace MENU_CATEGORIES data

**Files:**
- Modify: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx:60-243`

- [ ] **Step 1: Replace the entire MENU_CATEGORIES array**

Delete everything from the `// Category definitions` comment through the end of the array (lines 60-243) and replace with:

```typescript
// ---------------------------------------------------------------------------
// Category definitions — 7 task-based categories
// Neurodivergent-first: max 7 top-level, sub-groups collapsed by default
// ---------------------------------------------------------------------------

const MENU_CATEGORIES: MenuCategory[] = [
  // 1. Dashboard — always visible, single link
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    access: ['dashboard'],
    items: [
      { label: 'Dashboard', path: '/staff', icon: LayoutDashboard },
    ],
  },

  // 2. Front Desk — panic-button section, zero scrolling
  {
    id: 'front_desk',
    label: 'Front Desk',
    icon: Zap,
    access: ['front_desk'],
    items: [
      { label: 'Circulation', path: '/staff/circulation', icon: ArrowRightLeft },
      { label: 'Fast Checkout', path: '/staff/checkout/streamlined', icon: Zap },
      { label: 'Patrons', path: '/staff/patrons', icon: Users },
      { label: 'Holds Shelf', path: '/staff/holds/shelf', icon: Package },
      { label: 'Book Drop', path: '/staff/book-drop', icon: ArrowRightLeft },
      { label: 'Cash Drawer', path: '/staff/cash-drawer', icon: Wallet },
      { label: 'Panic Alert', path: '/staff/panic-alerts', icon: Shield, featureFlag: 'emergency_services_enabled' },
    ],
  },

  // 3. Collection — stuff we have
  {
    id: 'collection',
    label: 'Collection',
    icon: Library,
    access: ['collection'],
    subGroups: [
      {
        label: 'Catalog',
        items: [
          { label: 'Cataloging', path: '/staff/cataloging', icon: BookPlus },
          { label: 'Acquisitions', path: '/staff/acquisition', icon: ShoppingCart, featureFlag: 'acquisition_enabled' },
          { label: 'Inventory', path: '/staff/inventory', icon: Package },
          { label: 'Item Lifecycle', path: '/staff/lifecycle', icon: History },
        ],
      },
      {
        label: 'Management',
        items: [
          { label: 'Staff Picks', path: '/staff/picks', icon: ListChecks },
          { label: 'Processing Queue', path: '/staff/processing', icon: ClipboardCheck, featureFlag: 'processing_queue_enabled' },
          { label: 'Weeding', path: '/staff/weeding', icon: Leaf },
        ],
      },
      {
        label: 'Indie Platform',
        defaultCollapsed: true,
        items: [
          { label: 'Author Applications', path: '/staff/author-applications', icon: Users, featureFlag: 'indie_platform_enabled' },
          { label: 'Settings', path: '/staff/indie-settings', icon: Settings, featureFlag: 'indie_platform_enabled' },
          { label: 'Authors', path: '/staff/indie-authors', icon: Users, featureFlag: 'indie_platform_enabled' },
          { label: 'Content', path: '/staff/indie-content', icon: BookOpen, featureFlag: 'indie_platform_enabled' },
          { label: 'Collectible Cards', path: '/staff/indie-cards', icon: CreditCard, featureFlag: 'indie_platform_enabled' },
          { label: 'Financials', path: '/staff/indie-financials', icon: BarChart3, featureFlag: 'indie_platform_enabled' },
          { label: 'Analytics', path: '/staff/indie-analytics', icon: BarChart3, featureFlag: 'indie_platform_enabled' },
          { label: 'Audit Log', path: '/staff/indie-audit', icon: Shield, featureFlag: 'indie_platform_enabled' },
          { label: 'DMCA Review', path: '/staff/indie-dmca', icon: Shield, featureFlag: 'indie_platform_enabled' },
          { label: 'Verification Queue', path: '/staff/indie-verification', icon: ShieldCheck, featureFlag: 'indie_platform_enabled' },
          { label: 'Download Monitor', path: '/staff/indie-downloads', icon: BarChart3, featureFlag: 'indie_platform_enabled' },
          { label: 'Curation', path: '/staff/indie-curation', icon: Star, featureFlag: 'indie_platform_enabled' },
        ],
      },
    ],
  },

  // 4. Library — stuff we do
  {
    id: 'library',
    label: 'Library',
    icon: Heart,
    access: ['library'],
    subGroups: [
      {
        label: 'Programs',
        items: [
          { label: 'Events', path: '/staff/events', icon: Calendar, featureFlag: 'events_enabled' },
          { label: 'Reading Programs', path: '/staff/admin/reading-programs', icon: BookMarked, featureFlag: 'reading_programs_enabled' },
          { label: 'Author AMAs', path: '/staff/admin/amas', icon: MessageSquare, featureFlag: 'ama_enabled' },
          { label: 'Storytime', path: '/staff/storytime', icon: BookOpen, featureFlag: 'storytime_enabled' },
          { label: 'Program Planning', path: '/staff/program-planning', icon: ClipboardCheck, featureFlag: 'events_enabled' },
          { label: 'Partnership Tiers', path: '/staff/admin/partnership-tiers', icon: Handshake },
          { label: 'Reading Ambassadors', path: '/staff/admin/reading-ambassadors', icon: Award },
          { label: 'Reading Bundles', path: '/staff/admin/reading-bundles', icon: BookOpen },
        ],
      },
      {
        label: 'Services',
        items: [
          { label: 'Home Delivery', path: '/staff/home-delivery', icon: Home, featureFlag: 'home_delivery_enabled' },
          { label: 'Interlibrary Loan', path: '/staff/interlibrary-loan', icon: ArrowRightLeft, featureFlag: 'ill_enabled' },
          { label: 'Makerspace', path: '/staff/makerspace', icon: Package, featureFlag: 'makerspace_enabled' },
          { label: 'Rooms', path: '/staff/rooms', icon: DoorOpen, featureFlag: 'meeting_rooms_enabled' },
          { label: 'Legal Help', path: '/staff/admin/legal', icon: Scale, featureFlag: 'legal_services_enabled' },
        ],
      },
      {
        label: 'Team',
        items: [
          { label: 'Training', path: '/staff/training', icon: GraduationCap, featureFlag: 'training_modules_enabled' },
          { label: 'My Goals', path: '/staff/strategic', icon: Target, featureFlag: 'board_features_enabled' },
          { label: 'Message Board', path: '/staff/message-board', icon: ScrollText },
          { label: 'Marketing Hub', path: '/staff/marketing-hub', icon: Sparkles, featureFlag: 'ai_tools_enabled' },
          { label: 'Shift Swap', path: '/staff/shift-swap', icon: Clock, featureFlag: 'staff_scheduling_enabled' },
        ],
      },
    ],
  },

  // 5. Board — director/admin only
  {
    id: 'board',
    label: 'Board',
    icon: Building2,
    access: ['board'],
    featureFlag: 'board_features_enabled',
    items: [
      { label: 'Meetings', path: '/staff/admin/board', icon: Building2 },
      { label: 'Treasurer', path: '/staff/admin/board-treasurer', icon: Wallet },
      { label: 'Strategic Planning', path: '/staff/admin/strategic', icon: Target },
      { label: 'Financial Reports', path: '/staff/admin/financial', icon: FileText },
      { label: 'Annual Reports', path: '/staff/admin/annual-reports', icon: FileText },
      { label: 'Public Comments', path: '/staff/admin/board/public-comments', icon: MessageSquare },
    ],
  },

  // 6. Reports — flat list
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    access: ['reports'],
    items: [
      { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
      { label: 'Unified Reports', path: '/staff/reports/unified', icon: FileText },
      { label: 'Circulation', path: '/staff/reports', icon: ArrowRightLeft },
      { label: 'Usage Stats', path: '/staff/usage-statistics', icon: Activity },
      { label: 'Attendance', path: '/staff/attendance', icon: ClipboardCheck, featureFlag: 'events_enabled' },
      { label: 'School Impact', path: '/staff/admin/school-impact', icon: GraduationCap },
    ],
  },

  // 7. Admin — all collapsed sub-groups, admin only
  {
    id: 'admin',
    label: 'Admin',
    icon: Settings,
    access: ['admin'],
    subGroups: [
      {
        label: 'Config',
        defaultCollapsed: true,
        items: [
          { label: 'Site Settings', path: '/staff/admin/settings', icon: Settings },
          { label: 'Feature Flags', path: '/staff/admin/features', icon: ToggleRight },
          { label: 'Personalization', path: '/staff/admin/personalization', icon: Palette },
          { label: 'System Limits', path: '/staff/admin/system-limits', icon: Target },
          { label: 'Circulation Rules', path: '/staff/admin/circulation-rules', icon: BookOpen },
          { label: 'Security', path: '/staff/admin/security', icon: Lock },
          { label: 'Material Costs', path: '/staff/admin/material-costs', icon: Wallet },
          { label: 'Financial Config', path: '/staff/admin/financial-config', icon: Wallet, featureFlag: 'board_features_enabled' },
          { label: 'About Us', path: '/staff/admin/about', icon: Building2 },
          { label: 'Databases', path: '/staff/admin/databases', icon: Database },
          { label: 'Recommendations', path: '/staff/admin/recommendations', icon: Sparkles },
          { label: 'Semantic Search', path: '/staff/admin/semantic-search', icon: Search },
          { label: 'Scheduler', path: '/staff/admin/scheduler', icon: Clock, featureFlag: 'staff_scheduling_enabled' },
        ],
      },
      {
        label: 'People',
        defaultCollapsed: true,
        items: [
          { label: 'Users', path: '/staff/admin/users', icon: Users },
          { label: 'Staff Management', path: '/staff/admin/staff', icon: Users },
          { label: 'Patron Settings', path: '/staff/admin/patron-settings', icon: Users },
          { label: 'Staff Settings', path: '/staff/admin/staff-settings', icon: Users },
        ],
      },
      {
        label: 'Communications',
        defaultCollapsed: true,
        items: [
          { label: 'Email & Comms', path: '/staff/admin/email-notifications', icon: Mail, featureFlag: 'email_notifications_enabled' },
          { label: 'SMS Settings', path: '/staff/admin/sms', icon: MessageSquare, featureFlag: 'notifications_enabled' },
          { label: 'Email Marketing', path: '/staff/admin/email-marketing', icon: Mail, featureFlag: 'marketing_enabled' },
          { label: 'Social Sharing', path: '/staff/admin/social-sharing', icon: Globe },
          { label: 'Meta Tags', path: '/staff/admin/meta-tags', icon: Globe },
        ],
      },
      {
        label: 'System',
        defaultCollapsed: true,
        items: [
          { label: 'System Health', path: '/staff/admin/system-health', icon: Activity },
          { label: 'Monitoring', path: '/staff/admin/monitoring', icon: Monitor },
          { label: 'API Status', path: '/staff/admin/api-status', icon: Server },
          { label: 'Cache Metrics', path: '/staff/admin/cache', icon: Database },
          { label: 'Storage', path: '/staff/admin/storage', icon: HardDrive },
          { label: 'Search Engine', path: '/staff/admin/search-engine', icon: Search },
          { label: 'Virus Scanning', path: '/staff/admin/virus-scan', icon: ShieldCheck },
          { label: 'Link Health', path: '/staff/admin/link-health', icon: Globe },
          { label: 'AI Controls', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
          { label: 'Seed Library', path: '/staff/admin/seed-library', icon: Leaf, featureFlag: 'seed_library_enabled' },
        ],
      },
      {
        label: 'Compliance',
        defaultCollapsed: true,
        items: [
          { label: 'CIPA Compliance', path: '/staff/admin/cipa', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'State Compliance', path: '/staff/admin/state-compliance', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'Law Enforcement', path: '/staff/admin/law-enforcement', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'Public Records', path: '/staff/admin/public-records', icon: FileText, featureFlag: 'compliance_enabled' },
          { label: 'Unified Compliance', path: '/staff/admin/unified-compliance', icon: ShieldCheck, featureFlag: 'compliance_enabled' },
          { label: 'Ban Tracker', path: '/staff/admin/ban-tracker', icon: Shield, featureFlag: 'banned_books_tracking_enabled' },
        ],
      },
      {
        label: 'Integrations',
        defaultCollapsed: true,
        items: [
          { label: 'SIP2 Self-Checkout', path: '/staff/admin/sip2', icon: Monitor, featureFlag: 'sip2_rfid_enabled' },
          { label: 'EDI', path: '/staff/admin/edi', icon: Plug, featureFlag: 'acquisition_enabled' },
          { label: 'Z39.50', path: '/staff/admin/z3950', icon: Server },
          { label: 'Library Migration', path: '/staff/admin/migration-project', icon: Upload, featureFlag: 'migration_enabled' },
          { label: 'Quick Import', path: '/staff/admin/migration', icon: Upload, featureFlag: 'migration_enabled' },
        ],
      },
      {
        label: 'Emergency',
        defaultCollapsed: true,
        items: [
          { label: 'Operations Dashboard', path: '/emergency-operations', icon: Shield, featureFlag: 'emergency_services_enabled' },
          { label: 'Closures', path: '/emergency-operations/closures', icon: Shield, featureFlag: 'emergency_services_enabled' },
          { label: 'Recovery', path: '/emergency-operations/recovery', icon: Shield, featureFlag: 'emergency_services_enabled' },
          { label: 'Insurance', path: '/emergency-operations/insurance', icon: Shield, featureFlag: 'emergency_services_enabled' },
          { label: 'Assessment', path: '/emergency-operations/assessment', icon: Shield, featureFlag: 'emergency_services_enabled' },
          { label: 'Community Hubs', path: '/emergency-operations/community-hubs', icon: Heart, featureFlag: 'emergency_services_enabled' },
        ],
      },
    ],
  },
]
```

### Task 3: Update filtering logic for sub-groups

**Files:**
- Modify: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx:288-315`

- [ ] **Step 1: Rewrite filteredCategories to handle subGroups**

Replace the `filteredCategories` useMemo with logic that filters both flat items and sub-groups:

```typescript
// Helper: get all items from a category (flat or sub-grouped)
const getAllItems = (cat: MenuCategory): MenuItem[] => {
  if (cat.items) return cat.items
  if (cat.subGroups) return cat.subGroups.flatMap(sg => sg.items)
  return []
}

// Build the filtered menu
const filteredCategories = useMemo(() => {
  return MENU_CATEGORIES
    .filter((cat) => {
      if (!cat.access.some((a) => profileAbilities.has(a))) return false
      if (cat.featureFlag && !isFeatureEnabled(cat.featureFlag as FeatureFlag)) return false
      return true
    })
    .map((cat) => {
      if (cat.items) {
        // Flat category — filter items directly
        return {
          ...cat,
          items: cat.items.filter((item) =>
            !item.featureFlag || isFeatureEnabled(item.featureFlag as FeatureFlag)
          ),
        }
      }
      if (cat.subGroups) {
        // Sub-grouped category — filter items within each sub-group, drop empty sub-groups
        return {
          ...cat,
          subGroups: cat.subGroups
            .map((sg) => ({
              ...sg,
              items: sg.items.filter((item) =>
                !item.featureFlag || isFeatureEnabled(item.featureFlag as FeatureFlag)
              ),
            }))
            .filter((sg) => sg.items.length > 0),
        }
      }
      return cat
    })
    .filter((cat) => {
      const totalItems = cat.items?.length || cat.subGroups?.reduce((sum, sg) => sum + sg.items.length, 0) || 0
      return totalItems > 0
    })
}, [profileAbilities, isFeatureEnabled])
```

- [ ] **Step 2: Update allPaths to handle sub-groups**

Replace the `allPaths` useMemo:

```typescript
const allPaths = useMemo(
  () => filteredCategories.flatMap((c) => {
    if (c.items) return c.items.map((i) => i.path)
    if (c.subGroups) return c.subGroups.flatMap((sg) => sg.items.map((i) => i.path))
    return []
  }),
  [filteredCategories],
)
```

- [ ] **Step 3: Update activeGroupId to handle sub-groups**

Replace the `activeGroupId` useMemo:

```typescript
const activeGroupId = useMemo(() => {
  for (const cat of filteredCategories) {
    const items = cat.items || cat.subGroups?.flatMap(sg => sg.items) || []
    if (items.some((item) => isActive(item.path))) {
      return cat.id
    }
  }
  return filteredCategories[0]?.id || 'dashboard'
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [location.pathname, filteredCategories])
```

- [ ] **Step 4: Remove the TEAM_ELEVATED_ITEMS check from filtering**

The old filter had a special case for team elevated items (line 308). This is now removed since those items are in proper categories with access controls. The new filteredCategories logic above does not include this check — confirm it is gone.

### Task 4: Add sub-group collapse state management

**Files:**
- Modify: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx` (component body, after existing state)

- [ ] **Step 1: Add sub-group collapse state with localStorage persistence**

Add this after the existing `expandedId` state (around line 346):

```typescript
// Sub-group collapse state — persisted to localStorage
const [collapsedSubGroups, setCollapsedSubGroups] = useState<Set<string>>(() => {
  try {
    const stored = localStorage.getItem('staff-sidebar-collapsed-subgroups')
    if (stored) return new Set(JSON.parse(stored))
  } catch { /* ignore */ }
  // Default: collapse sub-groups marked defaultCollapsed
  const defaults = new Set<string>()
  for (const cat of MENU_CATEGORIES) {
    if (cat.subGroups) {
      for (const sg of cat.subGroups) {
        if (sg.defaultCollapsed) defaults.add(`${cat.id}:${sg.label}`)
      }
    }
  }
  return defaults
})

const toggleSubGroup = (catId: string, sgLabel: string) => {
  setCollapsedSubGroups((prev) => {
    const key = `${catId}:${sgLabel}`
    const next = new Set(prev)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    try { localStorage.setItem('staff-sidebar-collapsed-subgroups', JSON.stringify([...next])) } catch { /* ignore */ }
    return next
  })
}

const isSubGroupCollapsed = (catId: string, sgLabel: string) => {
  return collapsedSubGroups.has(`${catId}:${sgLabel}`)
}
```

### Task 5: Update rendering to support sub-groups

**Files:**
- Modify: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx:408-476`

- [ ] **Step 1: Extract a shared item renderer**

Add this helper function inside the component, before the return statement:

```typescript
const renderItem = (item: MenuItem) => {
  const ItemIcon = item.icon
  const active = isActive(item.path)
  return (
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
      {!collapsed && <span className="whitespace-normal">{item.label}</span>}
    </Link>
  )
}
```

- [ ] **Step 2: Replace the category rendering block**

Replace the inner content of the `filteredCategories.map` callback (the part inside the expanded `<div>`, lines ~444-471) with:

```typescript
{/* Render flat items */}
{category.items?.map(renderItem)}

{/* Render sub-groups */}
{category.subGroups?.map((sg) => {
  const sgCollapsed = isSubGroupCollapsed(category.id, sg.label)
  const sgHasActive = sg.items.some((item) => isActive(item.path))
  return (
    <div key={sg.label} className="mt-1">
      <button
        onClick={() => toggleSubGroup(category.id, sg.label)}
        className={clsx(
          'w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold uppercase tracking-wider',
          sgHasActive
            ? 'text-lsc-orange dark:text-lsc-orange'
            : 'text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70',
        )}
        aria-expanded={!sgCollapsed}
      >
        <span>{sg.label}</span>
        {sgCollapsed ? (
          <ChevronRight className="w-3 h-3" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-3 h-3" aria-hidden="true" />
        )}
      </button>
      <div
        className={clsx(
          'space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200',
          sgCollapsed ? 'max-h-0 opacity-0' : 'max-h-[800px] opacity-100',
        )}
      >
        {sg.items.map(renderItem)}
      </div>
    </div>
  )
})}
```

- [ ] **Step 3: Verify the full nav render block is correct**

The full `<nav>` section should now be:

```tsx
<nav className="p-2 flex-1">
  {filteredCategories.map((category) => {
    const CatIcon = category.icon
    const isExpanded = expandedId === category.id
    const allCatItems = category.items || category.subGroups?.flatMap(sg => sg.items) || []
    const hasActiveItem = allCatItems.some((item) => isActive(item.path))

    return (
      <div key={category.id} className="mb-1">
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
        <div
          className={clsx(
            'ml-2 mt-1 space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200',
            isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0',
          )}
        >
          {/* Render flat items */}
          {category.items?.map(renderItem)}

          {/* Render sub-groups */}
          {category.subGroups?.map((sg) => {
            const sgCollapsed = isSubGroupCollapsed(category.id, sg.label)
            const sgHasActive = sg.items.some((item) => isActive(item.path))
            return (
              <div key={sg.label} className="mt-1">
                <button
                  onClick={() => toggleSubGroup(category.id, sg.label)}
                  className={clsx(
                    'w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold uppercase tracking-wider',
                    sgHasActive
                      ? 'text-lsc-orange dark:text-lsc-orange'
                      : 'text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70',
                  )}
                  aria-expanded={!sgCollapsed}
                >
                  <span>{sg.label}</span>
                  {sgCollapsed ? (
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  )}
                </button>
                <div
                  className={clsx(
                    'space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200',
                    sgCollapsed ? 'max-h-0 opacity-0' : 'max-h-[800px] opacity-100',
                  )}
                >
                  {sg.items.map(renderItem)}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  })}
</nav>
```

### Task 6: Build and verify

**Files:**
- No file changes — build and deploy

- [ ] **Step 1: Build the frontend**

Run: `docker-compose -f docker-compose.prod.yml build --no-cache frontend`
Expected: Build succeeds with no TypeScript errors

- [ ] **Step 2: Deploy and verify health**

Run:
```bash
docker-compose -f docker-compose.prod.yml up -d frontend
sleep 3
docker-compose -f docker-compose.prod.yml ps frontend
curl -s http://localhost:8081/api/v1/health
```
Expected: Frontend healthy, health endpoint returns `{"status":"ok"}`

- [ ] **Step 3: Verify sidebar renders**

Navigate to `https://l30.org/staff` in browser. Confirm:
- 7 top-level categories visible (Dashboard, Front Desk, Collection, Library, Board, Reports, Admin)
- Sub-groups in Collection, Library, and Admin show as collapsible headers
- Indie Platform sub-group is collapsed by default
- All Admin sub-groups are collapsed by default
- Clicking sub-group headers toggles them open/closed
- Feature-gated items are hidden when their toggle is off
- Active route highlights correctly at both category and item level

- [ ] **Step 4: Verify collapse persistence**

1. Expand a collapsed sub-group (e.g., Admin > System)
2. Refresh the page
3. Confirm Admin > System is still expanded (localStorage persistence)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/staff/UnifiedStaffSidebar.tsx
git commit -m "refactor: reorganize staff sidebar — 7 categories with collapsible sub-groups

Reduces cognitive load from 104 items / 9 categories to 7 task-based
categories with collapsible sub-groups. Optimized for solo director-librarian.

- Dashboard, Front Desk (flat), Collection, Library (sub-grouped)
- Board (director-only), Reports (flat), Admin (7 collapsed sub-groups)
- Sub-group collapse state persisted to localStorage
- Added board_member role profile
- All items remain feature-flag gated"
```
