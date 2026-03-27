import React, { useState, useMemo, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Shield, Briefcase, LayoutDashboard, ArrowRightLeft, Zap, Users, DoorOpen,
  Library, BookPlus, ShoppingCart, Package, History,
  Heart, BookOpen, Home, ListChecks, PenTool, ClipboardCheck,
  GraduationCap, Target, ScrollText, Sparkles, BarChart3, FileText,
  Settings, ToggleRight, ShieldCheck, Monitor, Activity, Server, Database, HardDrive, Upload,
  ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, X, Calendar, CreditCard, Brain, Bot,
  Palette, Lock, Mail, MessageSquare, Wallet, Search, Truck, Clock, Plug,
  Scale, Leaf, BookMarked, Handshake, Award, Globe, Building2, Star,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganizationFeatures, OrganizationFeatures } from '../../contexts/OrganizationFeaturesContext'
import { clsx } from '../../utils/helpers'

type FeatureFlag = keyof OrganizationFeatures

// ---------------------------------------------------------------------------
// Role profile mapping
// ---------------------------------------------------------------------------

const ROLE_PROFILES: Record<string, string[]> = {
  front_desk: ['operations', 'team_basic'],
  cataloger: ['operations', 'collections', 'team_basic'],
  youth_services: ['operations_basic', 'programs', 'team'],
  manager: ['operations', 'collections', 'programs', 'indie', 'team', 'reports'],
  admin: ['operations', 'collections', 'programs', 'indie', 'team', 'reports', 'admin_settings', 'admin_content', 'admin_reports', 'admin_system'],
}

const USER_ROLE_MAP: Record<string, string> = {
  STAFF: 'front_desk',
  ADMIN: 'admin',
  SUPER_ADMIN: 'admin',
  DIRECTOR: 'manager',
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

interface MenuCategory {
  id: string
  label: string
  icon: React.ElementType
  items: MenuItem[]
  /** Which profile abilities grant access to this category */
  access: string[]
  /** If set, entire category is gated behind this feature flag */
  featureFlag?: string
}

// ---------------------------------------------------------------------------
// Category definitions
// ---------------------------------------------------------------------------

const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'operations',
    label: 'Daily Operations',
    icon: Briefcase,
    access: ['operations', 'operations_basic'],
    items: [
      { label: 'Dashboard', path: '/staff', icon: LayoutDashboard },
      { label: 'Circulation', path: '/staff/circulation', icon: ArrowRightLeft },
      { label: 'Fast Checkout', path: '/staff/checkout/streamlined', icon: Zap },
      { label: 'Patrons', path: '/staff/patrons', icon: Users },
      { label: 'Rooms', path: '/staff/rooms', icon: DoorOpen },
    ],
  },
  {
    id: 'collections',
    label: 'Collections',
    icon: Library,
    access: ['collections'],
    items: [
      { label: 'Cataloging', path: '/staff/cataloging', icon: BookPlus },
      { label: 'Acquisitions', path: '/staff/acquisition', icon: ShoppingCart },
      { label: 'Inventory', path: '/staff/inventory', icon: Package },
      { label: 'Item Lifecycle', path: '/staff/lifecycle', icon: History },
    ],
  },
  {
    id: 'programs',
    label: 'Programs & Services',
    icon: Heart,
    access: ['programs'],
    items: [
      { label: 'Events', path: '/staff/events', icon: Calendar, featureFlag: 'events_enabled' },
      { label: 'Reading Review', path: '/staff/reading-review', icon: BookOpen },
      { label: 'Home Delivery', path: '/staff/home-delivery', icon: Home, featureFlag: 'home_delivery_enabled' },
      { label: 'Interlibrary Loan', path: '/staff/interlibrary-loan', icon: ArrowRightLeft, featureFlag: 'ill_enabled' },
      { label: 'Staff Picks', path: '/staff/picks', icon: ListChecks },
      { label: 'Indie Review', path: '/staff/indie-review', icon: PenTool },
      { label: 'Program Planning', path: '/staff/program-planning', icon: ClipboardCheck },
      { label: 'Author AMAs', path: '/staff/admin/amas', icon: MessageSquare, featureFlag: 'ama_enabled' },
    ],
  },
  {
    id: 'indie',
    label: 'Indie Platform',
    icon: PenTool,
    access: ['indie'],
    featureFlag: 'indie_platform_enabled',
    items: [
      { label: 'Author Applications', path: '/staff/author-applications', icon: Users },
      { label: 'Settings', path: '/staff/indie-settings', icon: Settings },
      { label: 'Authors', path: '/staff/indie-authors', icon: Users },
      { label: 'Content', path: '/staff/indie-content', icon: BookOpen },
      { label: 'Collectible Cards', path: '/staff/indie-cards', icon: CreditCard },
      { label: 'Financials', path: '/staff/indie-financials', icon: BarChart3 },
      { label: 'Analytics', path: '/staff/indie-analytics', icon: BarChart3 },
      { label: 'Audit Log', path: '/staff/indie-audit', icon: Shield },
      { label: 'DMCA Review', path: '/staff/indie-dmca', icon: Shield },
      { label: 'Verification Queue', path: '/staff/indie-verification', icon: ShieldCheck },
      { label: 'Download Monitor', path: '/staff/indie-downloads', icon: BarChart3 },
      { label: 'Curation', path: '/staff/indie-curation', icon: Star },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    icon: GraduationCap,
    access: ['team', 'team_basic'],
    items: [
      { label: 'Training', path: '/staff/training', icon: GraduationCap },
      { label: 'My Goals', path: '/staff/strategic', icon: Target },
      { label: 'Message Board', path: '/staff/message-board', icon: ScrollText },
      { label: 'Marketing Hub', path: '/staff/marketing-hub', icon: Sparkles },
      { label: 'Reports', path: '/staff/reports', icon: FileText },
      { label: 'Unified Reports', path: '/staff/reports/unified', icon: FileText },
      { label: 'Analytics', path: '/staff/analytics', icon: BarChart3 },
    ],
  },
  {
    id: 'admin_settings',
    label: 'Admin Settings',
    icon: Settings,
    access: ['admin_settings'],
    items: [
      { label: 'Site Settings', path: '/staff/admin/settings', icon: Settings },
      { label: 'Feature Flags', path: '/staff/admin/features', icon: ToggleRight },
      { label: 'Personalization', path: '/staff/admin/personalization', icon: Palette },
      { label: 'System Limits', path: '/staff/admin/system-limits', icon: Target },
      { label: 'Circulation Rules', path: '/staff/admin/circulation-rules', icon: BookOpen },
      { label: 'Patron Settings', path: '/staff/admin/patron-settings', icon: Users },
      { label: 'Staff Settings', path: '/staff/admin/staff-settings', icon: Users },
      { label: 'Material Costs', path: '/staff/admin/material-costs', icon: Wallet },
      { label: 'Security', path: '/staff/admin/security', icon: Lock },
      { label: 'Email & Communications', path: '/staff/admin/email-notifications', icon: Mail, featureFlag: 'email_notifications_enabled' },
      { label: 'SMS Settings', path: '/staff/admin/sms', icon: MessageSquare },
      { label: 'Email Marketing', path: '/staff/admin/email-marketing', icon: Mail },
      { label: 'Meta Tags', path: '/staff/admin/meta-tags', icon: Globe },
      { label: 'Social Sharing', path: '/staff/admin/social-sharing', icon: Globe },
      { label: 'Financial Config', path: '/staff/admin/financial-config', icon: Wallet, featureFlag: 'board_features_enabled' },
      { label: 'Users', path: '/staff/admin/users', icon: Users },
      { label: 'Staff Management', path: '/staff/admin/staff', icon: Users },
    ],
  },
  {
    id: 'admin_content',
    label: 'Admin Content & Programs',
    icon: BookOpen,
    access: ['admin_content'],
    items: [
      { label: 'AI Controls', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
      { label: 'Databases', path: '/staff/admin/databases', icon: Database },
      { label: 'About Us', path: '/staff/admin/about', icon: Building2 },
      { label: 'Audiobooks', path: '/staff/admin/audiobooks', icon: BookOpen },
      { label: 'Recommendations', path: '/staff/admin/recommendations', icon: Sparkles },
      { label: 'Semantic Search', path: '/staff/admin/semantic-search', icon: Search },
      { label: 'Seed Library', path: '/staff/admin/seed-library', icon: Leaf, featureFlag: 'seed_library_enabled' },
      { label: 'Cannabis Library', path: '/staff/admin/cannabis', icon: Leaf },
      { label: 'Learning Paths', path: '/staff/admin/learning-paths', icon: GraduationCap, featureFlag: 'learning_platform_enabled' },
      { label: 'Courses', path: '/staff/admin/courses', icon: GraduationCap, featureFlag: 'learning_platform_enabled' },
      { label: 'Reading Programs', path: '/staff/admin/reading-programs', icon: BookMarked, featureFlag: 'reading_programs_enabled' },
      { label: 'Events Admin', path: '/staff/admin/events', icon: Calendar, featureFlag: 'events_enabled' },
      { label: 'Event Marketing', path: '/staff/admin/event-marketing', icon: Sparkles, featureFlag: 'events_enabled' },
      { label: 'Attendance', path: '/staff/admin/attendance', icon: ClipboardCheck, featureFlag: 'events_enabled' },
      { label: 'Acquisitions', path: '/staff/admin/acquisition', icon: ShoppingCart, featureFlag: 'acquisition_enabled' },
      { label: 'Releases', path: '/staff/admin/releases', icon: Package, featureFlag: 'acquisition_enabled' },
      { label: 'Partnership Tiers', path: '/staff/admin/partnership-tiers', icon: Handshake },
      { label: 'Reading Ambassadors', path: '/staff/admin/reading-ambassadors', icon: Award },
      { label: 'Reading Bundles', path: '/staff/admin/reading-bundles', icon: BookOpen },
      { label: 'Consortium', path: '/staff/admin/consortium', icon: Globe, featureFlag: 'outreach_enabled' },
      { label: 'School Impact', path: '/staff/admin/school-impact', icon: GraduationCap },
    ],
  },
  {
    id: 'admin_reports',
    label: 'Admin Reports & Compliance',
    icon: BarChart3,
    access: ['admin_reports'],
    items: [
      { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
      { label: 'Financial Reports', path: '/staff/admin/financial', icon: Wallet, featureFlag: 'board_features_enabled' },
      { label: 'Annual Reports', path: '/staff/admin/annual-reports', icon: FileText, featureFlag: 'board_features_enabled' },
      { label: 'Treasury', path: '/staff/admin/treasurer', icon: Wallet },
      { label: 'Strategic Planning', path: '/staff/admin/strategic', icon: Target, featureFlag: 'board_features_enabled' },
      { label: 'Board Management', path: '/staff/admin/board', icon: Building2, featureFlag: 'board_features_enabled' },
      { label: 'Board Treasurer', path: '/staff/admin/board-treasurer', icon: Wallet, featureFlag: 'board_features_enabled' },
      { label: 'Legal', path: '/staff/admin/legal', icon: Scale },
      { label: 'CIPA Compliance', path: '/staff/admin/cipa', icon: Shield },
      { label: 'State Compliance', path: '/staff/admin/state-compliance', icon: Shield },
      { label: 'Law Enforcement', path: '/staff/admin/law-enforcement', icon: Shield },
      { label: 'Public Records', path: '/staff/admin/public-records', icon: FileText },
      { label: 'Unified Compliance', path: '/staff/admin/unified-compliance', icon: ShieldCheck },
      { label: 'Ban Tracker', path: '/staff/admin/ban-tracker', icon: Shield },
    ],
  },
  {
    id: 'admin_system',
    label: 'Admin System',
    icon: Server,
    access: ['admin_system'],
    items: [
      { label: 'System Health', path: '/staff/admin/system-health', icon: Activity },
      { label: 'Monitoring', path: '/staff/admin/monitoring', icon: Monitor },
      { label: 'API Status', path: '/staff/admin/api-status', icon: Server },
      { label: 'Cache Metrics', path: '/staff/admin/cache', icon: Database },
      { label: 'Virus Scanning', path: '/staff/admin/virus-scan', icon: ShieldCheck },
      { label: 'AI Settings', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
      { label: 'AI Agents', path: '/staff/admin/ai/agents', icon: Bot, featureFlag: 'ai_tools_enabled' },
      { label: 'Training Pipeline', path: '/staff/admin/ai/training', icon: Brain, featureFlag: 'ai_tools_enabled' },
      { label: 'Storage', path: '/staff/admin/storage', icon: HardDrive },
      { label: 'Link Health', path: '/staff/admin/link-health', icon: Globe },
      { label: 'SIP2 Self-Checkout', path: '/staff/admin/sip2', icon: Monitor },
      { label: 'Home Delivery Settings', path: '/staff/admin/home-delivery-settings', icon: Truck, featureFlag: 'home_delivery_enabled' },
      { label: 'Search Engine', path: '/staff/admin/search-engine', icon: Search },
      { label: 'Scheduler', path: '/staff/admin/scheduler', icon: Clock },
      { label: 'EDI', path: '/staff/admin/edi', icon: Plug },
      { label: 'Z39.50', path: '/staff/admin/z3950', icon: Server },
      { label: 'Library Migration', path: '/staff/admin/migration-project', icon: Upload, featureFlag: 'migration_enabled' },
      { label: 'Quick Import', path: '/staff/admin/migration', icon: Upload, featureFlag: 'migration_enabled' },
    ],
  },
]

// Items in the Team category that require elevated access (manager/admin only)
const TEAM_ELEVATED_ITEMS = new Set(['/staff/marketing-hub', '/staff/reports', '/staff/analytics'])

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
    return USER_ROLE_MAP[user.role] || 'front_desk'
  }, [user])

  const profileAbilities = useMemo(() => {
    return new Set(ROLE_PROFILES[effectiveRole] || [])
  }, [effectiveRole])

  // Build the filtered menu
  const filteredCategories = useMemo(() => {
    return MENU_CATEGORIES
      .filter((cat) => {
        // Role check: user must have at least one of the category's access abilities
        if (!cat.access.some((a) => profileAbilities.has(a))) return false
        // Category-level feature flag
        if (cat.featureFlag && !isFeatureEnabled(cat.featureFlag as FeatureFlag)) {
          return false
        }
        return true
      })
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          // Item-level feature flag
          if (item.featureFlag && !isFeatureEnabled(item.featureFlag as FeatureFlag)) {
            return false
          }
          // Team category: elevated items only for team (not team_basic)
          if (cat.id === 'team' && TEAM_ELEVATED_ITEMS.has(item.path) && !profileAbilities.has('team') && !profileAbilities.has('reports')) {
            return false
          }
          return true
        }),
      }))
      .filter((cat) => cat.items.length > 0)
  }, [profileAbilities, isFeatureEnabled])

  // Collect all paths for precise active-route matching
  const allPaths = useMemo(
    () => filteredCategories.flatMap((c) => c.items.map((i) => i.path)),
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

  // Determine which category contains the active route
  const activeGroupId = useMemo(() => {
    for (const cat of filteredCategories) {
      if (cat.items.some((item) => isActive(item.path))) {
        return cat.id
      }
    }
    return filteredCategories[0]?.id || 'operations'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, filteredCategories])

  // Only one category expanded at a time
  const [expandedId, setExpandedId] = useState<string>(activeGroupId)

  // Keep active group expanded when route changes
  useEffect(() => {
    setExpandedId(activeGroupId)
  }, [activeGroupId])

  const toggleCategory = (catId: string) => {
    setExpandedId((prev) => (prev === catId ? '' : catId))
  }

  // Derive display label for staff role
  const roleLabel = useMemo(() => {
    const labels: Record<string, string> = {
      front_desk: 'Front Desk',
      cataloger: 'Cataloger',
      youth_services: 'Youth Services',
      manager: 'Manager',
      admin: 'Administrator',
    }
    return labels[effectiveRole] || 'Staff'
  }, [effectiveRole])

  if (isMobile && !isOpen) return null

  return (
    <aside
      className={clsx(
        'bg-lsc-white dark:bg-earth-800 overflow-y-auto transition-all duration-200 flex flex-col',
        isMobile
          ? 'fixed inset-0 top-0 z-50 w-72 shadow-xl'
          : collapsed
            ? 'w-16 flex-shrink-0 hidden lg:block'
            : 'w-64 flex-shrink-0 hidden lg:block',
      )}
    >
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

      {/* Navigation */}
      <nav className="p-2 flex-1">
        {filteredCategories.map((category) => {
          const CatIcon = category.icon
          const isExpanded = expandedId === category.id
          const hasActiveItem = category.items.some((item) => isActive(item.path))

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
                  isExpanded ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0',
                )}
              >
                {category.items.map((item) => {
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
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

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
    </aside>
  )
}

export default UnifiedStaffSidebar
