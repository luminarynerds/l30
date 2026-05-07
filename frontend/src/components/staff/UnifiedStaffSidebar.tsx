/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Shield, LayoutDashboard, ArrowRightLeft, Zap, Users, DoorOpen,
  Library, BookPlus, ShoppingCart, Package, History,
  Heart, BookOpen, Home, ListChecks, ClipboardCheck,
  GraduationCap, Target, ScrollText, Sparkles, BarChart3, FileText,
  Settings, Activity, Server, Upload, Clock,
  ChevronDown, ChevronUp, ChevronRight, ChevronsLeft, ChevronsRight, X, Calendar,
  Wallet, MessageSquare, Plug,
  Scale, Leaf, BookMarked, Handshake, Award, Building2,
  UserCog, Megaphone,
  ScanLine, AlertTriangle, CloudOff, LifeBuoy, FileCheck, Gavel,
  FolderInput, RefreshCw, Newspaper, TrendingUp,
  Search, Star, Info, Palette,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganizationFeatures, OrganizationFeatures } from '../../contexts/OrganizationFeaturesContext'
import { clsx } from '../../utils/helpers'
import { usePersistedState } from '@/hooks/usePersistedState'
import { filterMenuItems } from '@/hooks/useStaffSidebarSearch'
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
      { label: 'Blog', path: '/staff/blog', icon: FileText },
      { label: 'Lost & Found', path: '/staff/found-items', icon: Package },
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
          { label: 'Shelf Reading', path: '/staff/shelf-reading', icon: ScanLine },
          { label: 'Item Lifecycle', path: '/staff/lifecycle', icon: History },
          { label: 'Serials', path: '/staff/admin/serials', icon: Newspaper, featureFlag: 'serials_enabled' },
        ],
      },
      {
        label: 'Management',
        items: [
          { label: 'Staff Picks', path: '/staff/picks', icon: ListChecks },
          { label: 'Reading Lists', path: '/staff/reading-lists', icon: BookMarked },
          { label: 'Curated Shelves', path: '/staff/curated-shelves', icon: BookOpen },
          { label: 'Processing Queue', path: '/staff/processing', icon: ClipboardCheck, featureFlag: 'processing_queue_enabled' },
          { label: 'Weeding', path: '/staff/weeding', icon: Leaf },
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
          { label: 'Event Management', path: '/staff/admin/events', icon: Calendar, featureFlag: 'events_enabled' },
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
          { label: 'Shift Swap', path: '/staff/shift-swap', icon: Clock, featureFlag: 'staff_scheduling_enabled' },
        ],
      },
      {
        label: 'Learning',
        items: [
          { label: 'Learning Paths', path: '/staff/admin/learning-paths', icon: GraduationCap, featureFlag: 'learning_platform_enabled' },
          { label: 'Courses', path: '/staff/admin/courses', icon: BookOpen, featureFlag: 'learning_platform_enabled' },
          { label: 'Sessions', path: '/staff/admin/sessions', icon: Clock, featureFlag: 'learning_platform_enabled' },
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
    id: 'marketing',
    label: 'Marketing',
    icon: Megaphone,
    access: ['reports'],
    subGroups: [
      {
        label: 'Campaigns',
        items: [
          { label: 'Marketing Hub', path: '/staff/marketing-hub', icon: Sparkles, featureFlag: 'ai_tools_enabled' },
          { label: 'Campaigns', path: '/staff/marketing', icon: Megaphone, featureFlag: 'outreach_enabled' },
          { label: 'Outreach', path: '/staff/outreach', icon: Heart, featureFlag: 'outreach_enabled' },
          { label: 'Social Sharing', path: '/staff/admin/social-sharing', icon: Users },
        ],
      },
      {
        label: 'Analytics',
        items: [
          { label: 'Sharing Analytics', path: '/staff/admin/analytics/sharing', icon: BarChart3 },
          { label: 'Journey Analytics', path: '/staff/admin/analytics/journeys', icon: TrendingUp, featureFlag: 'outreach_enabled' },
        ],
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: Settings,
    access: ['admin'],
    subGroups: [
      {
        label: 'Dashboards',
        defaultCollapsed: false,
        items: [
          { label: 'Settings Hub', path: '/staff/admin/settings', icon: Settings },
          { label: 'AI Settings', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
          { label: 'Compliance', path: '/staff/admin/compliance', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'System', path: '/staff/admin/system', icon: Activity },
          { label: 'Outreach', path: '/staff/admin/outreach', icon: Megaphone },
          { label: 'Circulation & Policy', path: '/staff/admin/circulation-policy', icon: BookOpen },
          { label: 'Library Config', path: '/staff/admin/library-config', icon: Building2 },
          { label: 'About Page', path: '/staff/admin/about', icon: Info },
          { label: 'Personalization', path: '/staff/admin/personalization', icon: Palette },
        ],
      },
      {
        label: 'People',
        defaultCollapsed: true,
        items: [
          { label: 'Users', path: '/staff/admin/users', icon: Users },
          { label: 'Beta Invites', path: '/staff/admin/beta-invites', icon: Sparkles },
          { label: 'Staff Management', path: '/staff/admin/staff', icon: UserCog },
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
      {
        label: 'Reports',
        defaultCollapsed: true,
        items: [
          { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
          { label: 'Unified Reports', path: '/staff/reports/unified', icon: FileText },
          { label: 'Financial', path: '/staff/admin/financial', icon: Wallet, featureFlag: 'financial_reports_enabled' },
          { label: 'Circulation', path: '/staff/reports', icon: ArrowRightLeft },
          { label: 'Usage Stats', path: '/staff/usage-statistics', icon: Activity },
          { label: 'Attendance', path: '/staff/attendance', icon: ClipboardCheck, featureFlag: 'events_enabled' },
          { label: 'School Impact', path: '/staff/admin/school-impact', icon: GraduationCap },
          { label: 'Community Outcomes', path: '/staff/admin/community-outcomes', icon: TrendingUp, featureFlag: 'community_outcomes_enabled' },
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
  const searchInputRef = React.useRef<HTMLInputElement>(null)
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

  const [searchQuery, setSearchQuery] = useState('')
  const searchResults = useMemo(
    () => searchQuery ? filterMenuItems(filteredCategories, searchQuery) : null,
    [filteredCategories, searchQuery],
  )

  const [favoritePaths, setFavoritePaths] = usePersistedState<string[]>(
    'staff-sidebar-favorites',
    [],
  )

  const toggleFavorite = useCallback((path: string) => {
    setFavoritePaths((prev) => {
      if (prev.includes(path)) return prev.filter((p) => p !== path)
      if (prev.length >= 8) return prev
      return [...prev, path]
    })
  }, [setFavoritePaths])

  const moveFavorite = useCallback((path: string, direction: 'up' | 'down') => {
    setFavoritePaths((prev) => {
      const index = prev.indexOf(path)
      if (index < 0) return prev
      const target = direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }, [setFavoritePaths])

  const favoriteItems = useMemo(() => {
    if (favoritePaths.length === 0) return []
    const allItems = filteredCategories.flatMap((cat) => {
      if (cat.items) return cat.items
      if (cat.subGroups) return cat.subGroups.flatMap((sg) => sg.items)
      return []
    })
    return favoritePaths
      .map((path) => allItems.find((item) => item.path === path))
      .filter(Boolean) as MenuItem[]
  }, [favoritePaths, filteredCategories])

  const [showFullNav, setShowFullNav] = usePersistedState<boolean>(
    'staff-sidebar-show-full-nav',
    true,
  )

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

  // Auto-expand sub-group containing active route, collapse others in same category
  useEffect(() => {
    for (const cat of filteredCategories) {
      if (!cat.subGroups || cat.id !== expandedId) continue
      for (const sg of cat.subGroups) {
        const key = `${cat.id}:${sg.label}`
        const hasActive = sg.items.some(item => isActive(item.path))
        if (hasActive) {
          setCollapsedSubGroupsList(prev => {
            const s = new Set(prev)
            s.delete(key)
            for (const otherSg of cat.subGroups!) {
              const otherKey = `${cat.id}:${otherSg.label}`
              if (otherKey !== key) s.add(otherKey)
            }
            return [...s]
          })
          return
        }
      }
    }
  }, [location.pathname, expandedId]) // eslint-disable-line react-hooks/exhaustive-deps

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
      if (e.key === 'Escape' && searchQuery) {
        setSearchQuery('')
        searchInputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [searchQuery])

  const renderItem = (item: MenuItem, showStar = false) => {
    const ItemIcon = item.icon
    const active = isActive(item.path)
    const isFav = favoritePaths.includes(item.path)
    return (
      <div key={item.path} className="flex items-center group">
        <Link
          to={item.path}
          onClick={isMobile && onClose ? () => setTimeout(onClose, 0) : undefined}
          className={clsx(
            'flex-1 flex items-center rounded-xl text-sm font-medium transition-colors',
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
        {showStar && !collapsed && (
          <button
            onClick={() => toggleFavorite(item.path)}
            className={clsx(
              'p-1 rounded transition-colors flex-shrink-0',
              isFav
                ? 'text-lsc-orange'
                : 'text-lsc-dark/20 dark:text-lsc-cream/20 opacity-0 group-hover:opacity-100 focus:opacity-100',
            )}
            aria-label={isFav ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
            title={isFav ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className={clsx('w-3.5 h-3.5', isFav && 'fill-current')} />
          </button>
        )}
      </div>
    )
  }

  if (isMobile && !isOpen) return null

  return (
    <aside
      id={isMobile ? 'mobile-staff-sidebar' : undefined}
      className={clsx(
        'bg-lsc-white dark:bg-earth-800 overflow-y-auto overflow-x-hidden scrollbar-thin transition-all duration-200 flex flex-col',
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
            <div className="w-10 h-10 bg-lsc-white/10 dark:bg-lsc-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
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
              className="p-2 hover:bg-lsc-white/20 rounded-lg transition-colors"
              aria-label={t('aria.staff.closeSidebar')}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-2 flex-1">
        {!collapsed && (
          <div className="px-2 pb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/40" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find a page... (⌘K)"
                className="w-full pl-9 pr-3 py-2 text-sm bg-lsc-white dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              />
            </div>
          </div>
        )}
        {!collapsed && searchResults === null && favoriteItems.length > 0 && (
          <div className="px-1 pb-2 mb-1 border-b border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 px-3 py-1.5">
              <Star className="w-3.5 h-3.5 text-lsc-orange fill-current" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wider text-lsc-dark/70 dark:text-lsc-cream/60">
                Favorites
              </span>
            </div>
            <div className="space-y-0.5">
              {favoriteItems.map((item, index) => (
                <div key={item.path} className="flex items-center group/fav">
                  <div className="flex-1 min-w-0">
                    {renderItem(item)}
                  </div>
                  <div className="flex-shrink-0 flex flex-col opacity-0 group-hover/fav:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => moveFavorite(item.path, 'up')}
                      disabled={index === 0}
                      className="p-0.5 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-orange disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={`Move ${item.label} up`}
                    >
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFavorite(item.path, 'down')}
                      disabled={index === favoriteItems.length - 1}
                      className="p-0.5 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-orange disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={`Move ${item.label} down`}
                    >
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {searchResults !== null ? (
          <div className="space-y-0.5 px-1">
            {searchResults.length === 0 ? (
              <p className="px-3 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/60">No results</p>
            ) : (
              searchResults.map((result) => {
                const ResultIcon = result.icon
                const active = isActive(result.path)
                return (
                  <Link
                    key={result.path}
                    to={result.path}
                    onClick={() => {
                      setSearchQuery('')
                      if (isMobile && onClose) setTimeout(onClose, 0)
                    }}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                      active
                        ? 'bg-lsc-orange/10 dark:bg-lsc-orange/15 text-lsc-orange dark:text-lsc-cream font-semibold'
                        : 'text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 hover:text-lsc-orange',
                    )}
                  >
                    <ResultIcon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                    <div className="flex flex-col min-w-0">
                      <span className="whitespace-normal">{result.label}</span>
                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/40">{result.categoryLabel}</span>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        ) : (
        <>
        {!collapsed && favoriteItems.length > 0 && (
          <button
            onClick={() => setShowFullNav((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70"
            aria-expanded={showFullNav}
          >
            <span>Browse All</span>
            {showFullNav ? (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        )}
        <div className={clsx(
          'overflow-hidden motion-safe:transition-all motion-safe:duration-200',
          favoriteItems.length > 0 && !showFullNav ? 'max-h-0 opacity-0' : 'max-h-[5000px] opacity-100',
        )}>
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
                    <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  )
                )}
              </button>
              <div
                {...(!isExpanded && { inert: "" })}
                className={clsx(
                  'ml-2 mt-1 space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200',
                  isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0',
                )}
              >
                {/* Render flat items */}
                {category.items?.map((item) => renderItem(item, true))}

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
                            : 'text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70',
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
                        {...(sgCollapsed && { inert: "" })}
                        className={clsx(
                          'space-y-0.5 overflow-hidden motion-safe:transition-all motion-safe:duration-200',
                          sgCollapsed ? 'max-h-0 opacity-0' : 'max-h-[800px] opacity-100',
                        )}
                      >
                        {sg.items.map((item) => renderItem(item, true))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
        </div>
        </>
        )}
      </nav>

      {/* Collapse toggle — desktop only */}
      {!isMobile && onToggleCollapse && (
        <div className="mt-auto p-2 border-t border-lsc-border dark:border-earth-700 rounded-b-2xl">
          <button
            onClick={onToggleCollapse}
            className={clsx(
              'w-full flex items-center rounded-xl px-3 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/60 hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 transition-colors',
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
