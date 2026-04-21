import React, { useState, useMemo, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Shield, LayoutDashboard, ArrowRightLeft, Zap, Users, DoorOpen,
  Library, BookPlus, ShoppingCart, Package, History,
  Heart, BookOpen, Home, ListChecks, ClipboardCheck,
  GraduationCap, Target, ScrollText, Sparkles, BarChart3, FileText,
  Settings, ToggleRight, ShieldCheck, Monitor, Activity, Server, Database, HardDrive, Upload,
  ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, X, Calendar, CreditCard,
  Palette, Lock, Mail, MessageSquare, Wallet, Search, Clock, Plug,
  Scale, Leaf, BookMarked, Handshake, Award, Building2, Star,
  UserCog, UserCheck, BadgeCheck, Send, Megaphone, Share2, Tag, Eye,
  Gauge, Wifi, ScanLine, AlertTriangle, CloudOff, LifeBuoy, FileCheck, Gavel,
  Ban, FolderInput, RefreshCw, Newspaper,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganizationFeatures, OrganizationFeatures } from '../../contexts/OrganizationFeaturesContext'
import { clsx } from '../../utils/helpers'
import { usePersistedState } from '@/hooks/usePersistedState'
import { t } from '@/i18n'

type FeatureFlag = keyof OrganizationFeatures

// ---------------------------------------------------------------------------
// Role profile mapping
// ---------------------------------------------------------------------------

const ROLE_PROFILES: Record<string, string[]> = {
  front_desk:    ['dashboard', 'front_desk'],
  cataloger:     ['dashboard', 'front_desk', 'collection'],
  youth_services:['dashboard', 'library'],
  manager:       ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
  admin:         ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  board_member:  ['dashboard', 'board'],
}

// Keys are lowercased before lookup — backend serializes UserRole as lowercase
// strings ("admin", "staff", ...). Without normalization, ADMIN users got the
// front_desk profile and the entire admin sidebar disappeared.
const USER_ROLE_MAP: Record<string, string> = {
  staff: 'front_desk',
  admin: 'admin',
  super_admin: 'admin',
  director: 'manager',
}

// ---------------------------------------------------------------------------
// Menu item / category types
// ---------------------------------------------------------------------------

interface MenuItem {
  label: string
  path: string
  icon: React.ElementType
  featureFlag?: string
}

interface SubGroup {
  label: string
  items: MenuItem[]
  defaultCollapsed?: boolean
}

interface MenuCategory {
  id: string
  label: string
  icon: React.ElementType
  items?: MenuItem[]
  subGroups?: SubGroup[]
  access: string[]
  featureFlag?: string
}

// ---------------------------------------------------------------------------
// Category definitions
// ---------------------------------------------------------------------------

const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    access: ['dashboard'],
    items: [
      { label: 'Dashboard', path: '/staff', icon: LayoutDashboard },
    ],
  },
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
          { label: 'Serials', path: '/staff/admin/serials', icon: Newspaper, featureFlag: 'serials_enabled' },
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
          { label: 'Review Queue', path: '/staff/indie-review', icon: ClipboardCheck, featureFlag: 'indie_platform_enabled' },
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
          { label: 'Book Clubs', path: '/staff/admin/book-clubs', icon: BookOpen, featureFlag: 'book_clubs_enabled' },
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
  {
    id: 'board',
    label: 'Board',
    icon: Building2,
    access: ['board'],
    featureFlag: 'board_features_enabled',
    subGroups: [
      {
        label: 'Public',
        items: [
          { label: 'Members', path: '/board/members', icon: Users },
          { label: 'Meetings', path: '/board/meetings', icon: Calendar },
          { label: 'Minutes', path: '/board/minutes', icon: ScrollText },
          { label: 'Motions', path: '/board/motions', icon: Gavel },
          { label: 'Committees', path: '/board/committees', icon: Building2 },
          { label: 'Documents', path: '/board/documents', icon: FileText },
          { label: 'Public Comments', path: '/board/public-comments', icon: MessageSquare },
        ],
      },
      {
        label: 'Administration',
        items: [
          { label: 'Management', path: '/staff/admin/board', icon: Building2 },
          { label: 'Treasurer', path: '/staff/admin/board-treasurer', icon: Wallet },
          { label: 'Strategic Planning', path: '/staff/admin/strategic', icon: Target },
          { label: 'Financial Reports', path: '/staff/admin/financial', icon: FileText },
          { label: 'Annual Reports', path: '/staff/admin/annual-reports', icon: FileText },
        ],
      },
      {
        label: 'Reports',
        defaultCollapsed: true,
        items: [
          { label: 'Report Generator', path: '/board/reports', icon: ClipboardCheck },
          { label: 'Templates', path: '/board/reports/templates', icon: FileText },
          { label: 'Schedules', path: '/board/reports/schedules', icon: Calendar },
        ],
      },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    access: ['reports'],
    items: [
      { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
      { label: 'Unified Reports', path: '/staff/reports/unified', icon: FileText },
      { label: 'Financial', path: '/staff/admin/financial', icon: Wallet, featureFlag: 'financial_reports_enabled' },
      { label: 'Circulation', path: '/staff/reports', icon: ArrowRightLeft },
      { label: 'Usage Stats', path: '/staff/usage-statistics', icon: Activity },
      { label: 'Attendance', path: '/staff/attendance', icon: ClipboardCheck, featureFlag: 'events_enabled' },
      { label: 'School Impact', path: '/staff/admin/school-impact', icon: GraduationCap },
    ],
  },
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
          { label: 'Financial Config', path: '/staff/admin/financial-config', icon: CreditCard, featureFlag: 'board_features_enabled' },
          { label: 'About Us', path: '/staff/admin/about', icon: Building2 },
          { label: 'Databases', path: '/staff/admin/databases', icon: Database },
          { label: 'Recommendations', path: '/staff/admin/recommendations', icon: Sparkles },
          { label: 'Semantic Search', path: '/staff/admin/semantic-search', icon: Eye },
          { label: 'Scheduler', path: '/staff/admin/scheduler', icon: Clock, featureFlag: 'staff_scheduling_enabled' },
        ],
      },
      {
        label: 'People',
        defaultCollapsed: true,
        items: [
          { label: 'Users', path: '/staff/admin/users', icon: Users },
          { label: 'Beta Invites', path: '/staff/admin/beta-invites', icon: Sparkles },
          { label: 'Staff Management', path: '/staff/admin/staff', icon: UserCog },
          { label: 'Patron Settings', path: '/staff/admin/patron-settings', icon: UserCheck },
          { label: 'Staff Settings', path: '/staff/admin/staff-settings', icon: BadgeCheck },
        ],
      },
      {
        label: 'Communications',
        defaultCollapsed: true,
        items: [
          { label: 'Email & Comms', path: '/staff/admin/email-notifications', icon: Mail, featureFlag: 'email_notifications_enabled' },
          { label: 'SMS Settings', path: '/staff/admin/sms', icon: Send, featureFlag: 'notifications_enabled' },
          { label: 'Email Marketing', path: '/staff/admin/email-marketing', icon: Megaphone, featureFlag: 'marketing_enabled' },
          { label: 'Social Sharing', path: '/staff/admin/social-sharing', icon: Share2 },
          { label: 'Meta Tags', path: '/staff/admin/meta-tags', icon: Tag },
        ],
      },
      {
        label: 'System',
        defaultCollapsed: true,
        items: [
          { label: 'System Health', path: '/staff/admin/system-health', icon: Activity },
          { label: 'Monitoring', path: '/staff/admin/monitoring', icon: Monitor },
          { label: 'API Status', path: '/staff/admin/api-status', icon: Server },
          { label: 'Cache Metrics', path: '/staff/admin/cache', icon: Gauge },
          { label: 'Storage', path: '/staff/admin/storage', icon: HardDrive },
          { label: 'Search Engine', path: '/staff/admin/search-engine', icon: Search },
          { label: 'Virus Scanning', path: '/staff/admin/virus-scan', icon: ScanLine },
          { label: 'Link Health', path: '/staff/admin/link-health', icon: Wifi },
          { label: 'AI Controls', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
        ],
      },
      {
        label: 'Compliance',
        defaultCollapsed: true,
        items: [
          { label: 'CIPA Compliance', path: '/staff/admin/cipa', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'State Compliance', path: '/staff/admin/state-compliance', icon: Scale, featureFlag: 'compliance_enabled' },
          { label: 'Law Enforcement', path: '/staff/admin/law-enforcement', icon: Gavel, featureFlag: 'compliance_enabled' },
          { label: 'Public Records', path: '/staff/admin/public-records', icon: FileCheck, featureFlag: 'compliance_enabled' },
          { label: 'Unified Compliance', path: '/staff/admin/unified-compliance', icon: ShieldCheck, featureFlag: 'compliance_enabled' },
          { label: 'Ban Tracker', path: '/staff/admin/ban-tracker', icon: Ban, featureFlag: 'banned_books_tracking_enabled' },
        ],
      },
      {
        label: 'Integrations',
        defaultCollapsed: true,
        items: [
          { label: 'SIP2 Self-Checkout', path: '/staff/admin/sip2', icon: ScanLine, featureFlag: 'sip2_rfid_enabled' },
          { label: 'EDI', path: '/staff/admin/edi', icon: Plug, featureFlag: 'acquisition_enabled' },
          { label: 'Z39.50', path: '/staff/admin/z3950', icon: Server },
          { label: 'Library Migration', path: '/staff/admin/migration-project', icon: FolderInput, featureFlag: 'migration_enabled' },
          { label: 'Quick Import', path: '/staff/admin/migration', icon: Upload, featureFlag: 'migration_enabled' },
        ],
      },
      {
        label: 'Emergency',
        defaultCollapsed: true,
        items: [
          { label: 'Operations Dashboard', path: '/emergency-operations', icon: AlertTriangle, featureFlag: 'emergency_services_enabled' },
          { label: 'Closures', path: '/emergency-operations/closures', icon: CloudOff, featureFlag: 'emergency_services_enabled' },
          { label: 'Recovery', path: '/emergency-operations/recovery', icon: RefreshCw, featureFlag: 'emergency_services_enabled' },
          { label: 'Insurance', path: '/emergency-operations/insurance', icon: FileCheck, featureFlag: 'emergency_services_enabled' },
          { label: 'Assessment', path: '/emergency-operations/assessment', icon: ClipboardCheck, featureFlag: 'emergency_services_enabled' },
          { label: 'Community Hubs', path: '/emergency-operations/community-hubs', icon: LifeBuoy, featureFlag: 'emergency_services_enabled' },
        ],
      },
    ],
  },
]

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface UnifiedStaffSidebarProps {
  isOpen?: boolean
  onClose?: () => void
  isMobile?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const UnifiedStaffSidebar: React.FC<UnifiedStaffSidebarProps> = ({
  isOpen = true,
  onClose,
  isMobile = false,
  collapsed = false,
  onToggleCollapse,
}) => {
  const location = useLocation()
  const { user } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()

  // Resolve effective staff role
  const effectiveRole = useMemo(() => {
    if (!user) return 'front_desk'
    // Prefer explicit staff_role if present on user object
    const staffRole = (user as unknown as Record<string, unknown>).staff_role as string | undefined
    if (staffRole && ROLE_PROFILES[staffRole]) return staffRole
    return USER_ROLE_MAP[(user.role || '').toLowerCase()] || 'front_desk'
  }, [user])

  const profileAbilities = useMemo(() => {
    return new Set(ROLE_PROFILES[effectiveRole] || [])
  }, [effectiveRole])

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
          return {
            ...cat,
            items: cat.items.filter((item) =>
              !item.featureFlag || isFeatureEnabled(item.featureFlag as FeatureFlag)
            ),
          }
        }
        if (cat.subGroups) {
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

  // Collect all paths for precise active-route matching
  const allPaths = useMemo(
    () => filteredCategories.flatMap((c) => {
      if (c.items) return c.items.map((i) => i.path)
      if (c.subGroups) return c.subGroups.flatMap((sg) => sg.items.map((i) => i.path))
      return []
    }),
    [filteredCategories],
  )

  const isActive = (path: string) => {
    if (location.pathname === path) return true
    if (path === '/staff' && location.pathname === '/staff') return true
    if (path === '/staff') return false // exact match only for dashboard
    if (!location.pathname.startsWith(path + '/') && location.pathname !== path) return false
    // Don't prefix-match if a more specific item exists
    return !allPaths.some(
      (p) => p !== path && p.length > path.length && (location.pathname === p || location.pathname.startsWith(p + '/')),
    )
  }

  // Only one category expanded at a time — start collapsed, let user choose
  const [expandedId, setExpandedId] = useState<string>('')

  const toggleCategory = (catId: string) => {
    setExpandedId((prev) => (prev === catId ? '' : catId))
  }

  // Auto-expand the category containing the active route
  useEffect(() => {
    for (const cat of filteredCategories) {
      const catItems = cat.items || cat.subGroups?.flatMap(sg => sg.items) || []
      if (catItems.some(item => isActive(item.path))) {
        setExpandedId(cat.id)
        return
      }
    }
  }, [location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sub-group collapse state — persisted via usePersistedState
  const defaultCollapsedKeys = useMemo(() => {
    const defaults: string[] = []
    for (const cat of MENU_CATEGORIES) {
      if (cat.subGroups) {
        for (const sg of cat.subGroups) {
          if (sg.defaultCollapsed) defaults.push(`${cat.id}:${sg.label}`)
        }
      }
    }
    return defaults
  }, [])

  const [collapsedSubGroupsList, setCollapsedSubGroupsList] = usePersistedState<string[]>(
    'staff-sidebar-collapsed-subgroups',
    defaultCollapsedKeys,
  )
  const collapsedSubGroups = useMemo(() => new Set(collapsedSubGroupsList), [collapsedSubGroupsList])

  const toggleSubGroup = (catId: string, sgLabel: string) => {
    setCollapsedSubGroupsList((prev) => {
      const key = `${catId}:${sgLabel}`
      const s = new Set(prev)
      if (s.has(key)) s.delete(key)
      else s.add(key)
      return [...s]
    })
  }

  const isSubGroupCollapsed = (catId: string, sgLabel: string) => {
    return collapsedSubGroups.has(`${catId}:${sgLabel}`)
  }

  // Derive display label for staff role
  const roleLabel = useMemo(() => {
    const labels: Record<string, string> = {
      front_desk: 'Front Desk',
      cataloger: 'Cataloger',
      youth_services: 'Youth Services',
      manager: 'Manager',
      admin: 'Administrator',
      board_member: 'Board Member',
    }
    return labels[effectiveRole] || 'Staff'
  }, [effectiveRole])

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

  if (isMobile && !isOpen) return null

  return (
    <aside
      className={clsx(
        'bg-lsc-white dark:bg-earth-800 overflow-y-auto transition-all duration-200 flex flex-col',
        isMobile
          ? 'fixed inset-0 top-0 z-50 w-72 shadow-lg'
          : collapsed
            ? 'w-16 flex-shrink-0 hidden lg:block rounded-2xl m-2'
            : 'w-64 flex-shrink-0 hidden lg:block rounded-2xl m-2',
      )}
    >
      {/* Sidebar header */}
      <div className="p-4 bg-earth-900 dark:bg-earth-950 text-white rounded-t-2xl">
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
              aria-label={t('aria.staff.closeSidebar')}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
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

      {/* Collapse toggle — desktop only */}
      {!isMobile && onToggleCollapse && (
        <div className="mt-auto p-2 border-t border-earth-200 dark:border-earth-700 rounded-b-2xl">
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
    </aside>
  )
}

export default UnifiedStaffSidebar
