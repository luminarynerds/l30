/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown, ChevronUp, ChevronRight, ChevronsLeft, ChevronsRight, X,
  Search, Star, Shield, Clock, Accessibility,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganizationFeatures } from '../../contexts/OrganizationFeaturesContext'
import { clsx } from '../../utils/helpers'
import { usePersistedState } from '@/hooks/usePersistedState'
import { filterMenuItems } from '@/hooks/useStaffSidebarSearch'
import { t } from '@/i18n'
import { FeatureFlag, MenuItem, ROLE_SIDEBAR_ACCESS, MENU_CATEGORIES, isKnownCategoryId, DEFAULT_FAVORITES_BY_ROLE } from './staffSidebarMenu'
import { isActive as isActiveShared } from '../../utils/nav'

// ---------------------------------------------------------------------------

interface UnifiedStaffSidebarProps {
  isOpen?: boolean
  onClose?: () => void
  isMobile?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
  /** Opens the accessibility quick-settings panel (staff shell trigger). */
  onOpenAccessibility?: () => void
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
  onOpenAccessibility,
}) => {
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const location = useLocation()
  const { user } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()

  // Role-scoped key prefix so each role's persisted state is isolated
  const roleKey = user?.role ?? 'anon'

  // Resolve sidebar access from role + board membership
  const profileAbilities = useMemo(() => {
    const role = (user?.role || '').toLowerCase()
    const abilities = new Set(ROLE_SIDEBAR_ACCESS[role] || [])
    if (user?.is_board_member) {
      abilities.add('dashboard')
      abilities.add('board')
    }
    return abilities
  }, [user])

  // Build the filtered menu
  const filteredCategories = useMemo(() => {
    return MENU_CATEGORIES
      .filter((cat) => {
        if (!cat.access.some((a) => profileAbilities.has(a))) return false
        if (cat.featureFlag && !isFeatureEnabled(cat.featureFlag as FeatureFlag)) return false
        return true
      })
      .map((cat) => {
        return {
          ...cat,
          ...(cat.items && {
            items: cat.items.filter((item) =>
              !item.featureFlag || isFeatureEnabled(item.featureFlag as FeatureFlag)
            ),
          }),
          ...(cat.subGroups && {
            subGroups: cat.subGroups
              .map((sg) => ({
                ...sg,
                items: sg.items.filter((item) =>
                  !item.featureFlag || isFeatureEnabled(item.featureFlag as FeatureFlag)
                ),
              }))
              .filter((sg) => sg.items.length > 0),
          }),
        }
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
    `staff-sidebar-favorites-${roleKey}`,
    [],
  )

  const [favoritesSeeded, setFavoritesSeeded] = usePersistedState<boolean>(
    `staff-sidebar-favorites-seeded-${roleKey}`,
    false,
  )


  // One-time cleanup: remove legacy un-scoped keys left by earlier versions
  useEffect(() => {
    if (!roleKey || roleKey === 'anon') return
    const legacyKeys = [
      'staff-sidebar-favorites',
      'staff-sidebar-favorites-seeded',
      'staff-recents',
      'staff-sidebar-show-full-nav',
      'staff-sidebar-expanded-categories',
      'staff-sidebar-collapsed-subgroups',
    ]
    for (const k of legacyKeys) {
      localStorage.removeItem(k)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional one-shot on mount when role known
  }, [roleKey])

  useEffect(() => {
    if (favoritesSeeded) return
    if (!user) return // wait for auth to resolve
    const role = (user.role || '').toLowerCase()
    const defaults = DEFAULT_FAVORITES_BY_ROLE[role]
    if (defaults && favoritePaths.length === 0) {
      setFavoritePaths(defaults)
    }
    setFavoritesSeeded(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setters are stable from usePersistedState; favoritePaths intentionally not a dep
  }, [user, favoritesSeeded])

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
      const a = next[index]
      const b = next[target]
      if (a === undefined || b === undefined) return prev
      next[index] = b
      next[target] = a
      return next
    })
  }, [setFavoritePaths])

  const favoriteItems = useMemo(() => {
    if (favoritePaths.length === 0) return []
    const allItems = filteredCategories.flatMap((cat) => {
      const flat = cat.items ?? []
      const fromSubGroups = cat.subGroups?.flatMap((sg) => sg.items) ?? []
      return [...flat, ...fromSubGroups]
    })
    return favoritePaths
      .map((path) => allItems.find((item) => item.path === path))
      .filter(Boolean) as MenuItem[]
  }, [favoritePaths, filteredCategories])

  // Recents — last 5 visited staff paths, persisted
  const [recentPaths, setRecentPaths] = usePersistedState<string[]>(`staff-recents-${roleKey}`, [])
  useEffect(() => {
    const path = location.pathname
    // Only track staff routes; skip non-leaf hub paths if not in menu
    if (!path.startsWith('/staff') && !path.startsWith('/board')) return
    setRecentPaths((prev) => {
      const filtered = prev.filter((p) => p !== path)
      const next = [path, ...filtered].slice(0, 5)
      // Avoid trivial state change re-render
      if (next.length === prev.length && next.every((p, i) => p === prev[i])) return prev
      return next
    })
  }, [location.pathname, setRecentPaths])

  const recentItems = useMemo(() => {
    if (recentPaths.length === 0) return []
    const allItems = filteredCategories.flatMap((cat) => {
      const flat = cat.items ?? []
      const fromSubGroups = cat.subGroups?.flatMap((sg) => sg.items) ?? []
      return [...flat, ...fromSubGroups]
    })
    return recentPaths
      .map((path) => allItems.find((item) => item.path === path))
      .filter(Boolean) as MenuItem[]
  }, [recentPaths, filteredCategories])

  // Prune stale favorites that no longer exist in the menu
  useEffect(() => {
    if (favoritePaths.length === 0) return
    const validPaths = new Set(
      filteredCategories.flatMap((cat) => {
        const flat = cat.items?.map((i) => i.path) ?? []
        const fromSubGroups = cat.subGroups?.flatMap((sg) => sg.items.map((i) => i.path)) ?? []
        return [...flat, ...fromSubGroups]
      }),
    )
    if (validPaths.size === 0) return  // categories not yet loaded; do not prune
    const cleaned = favoritePaths.filter((p) => validPaths.has(p))
    if (cleaned.length < favoritePaths.length) {
      setFavoritePaths(cleaned)
    }
  }, [filteredCategories]) // eslint-disable-line react-hooks/exhaustive-deps

  const [showFullNav, setShowFullNav] = usePersistedState<boolean>(
    `staff-sidebar-show-full-nav-${roleKey}`,
    true,
  )

  // Collect all paths for precise active-route matching
  const allPaths = useMemo(
    () => filteredCategories.flatMap((c) => {
      const flat = c.items?.map((i) => i.path) ?? []
      const fromSubGroups = c.subGroups?.flatMap((sg) => sg.items.map((i) => i.path)) ?? []
      return [...flat, ...fromSubGroups]
    }),
    [filteredCategories],
  )

  const isActive = useCallback(
    (path: string): boolean => {
      // /staff is the dashboard landing — exact match only, never prefix.
      if (path === '/staff') return location.pathname === '/staff'
      return isActiveShared(location.pathname, path, { knownPaths: allPaths })
    },
    [location.pathname, allPaths],
  )

  // Multi-expand: any number of categories can be open at once, persisted
  const [expandedIdsList, setExpandedIdsList] = usePersistedState<string[]>(
    `staff-sidebar-expanded-categories-${roleKey}`,
    [],
  )
  // One-pass cleanup of retired category IDs in persisted state.
  useEffect(() => {
    setExpandedIdsList((prev) => {
      const cleaned = prev.filter(isKnownCategoryId)
      return cleaned.length === prev.length ? prev : cleaned
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- setExpandedIdsList is stable (useCallback in usePersistedState); cleanup runs once at mount
  }, [])
  const expandedIds = useMemo(() => new Set(expandedIdsList), [expandedIdsList])

  const toggleCategory = (catId: string) => {
    setExpandedIdsList((prev) => {
      const s = new Set(prev)
      if (s.has(catId)) s.delete(catId)
      else s.add(catId)
      return [...s]
    })
  }

  // Auto-expand the category containing the active route (without collapsing others)
  useEffect(() => {
    for (const cat of filteredCategories) {
      const catItems = cat.items || cat.subGroups?.flatMap(sg => sg.items) || []
      if (catItems.some(item => isActive(item.path))) {
        setExpandedIdsList((prev) => {
          if (prev.includes(cat.id)) return prev
          return [...prev, cat.id]
        })
        return
      }
    }
  }, [location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-expand sub-group containing active route, collapse others in same category
  useEffect(() => {
    for (const cat of filteredCategories) {
      if (!cat.subGroups || !expandedIds.has(cat.id)) continue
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
  }, [location.pathname, expandedIdsList]) // eslint-disable-line react-hooks/exhaustive-deps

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
    `staff-sidebar-collapsed-subgroups-${roleKey}`,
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
      super_admin: 'Administrator',
      admin: 'Administrator',
      director: 'Director',
      legal: 'Legal',
      staff: 'Staff',
      bookmobile: 'Bookmobile',
      homebond: 'Home Delivery',
    }
    const role = (user?.role || '').toLowerCase()
    const label = labels[role] || 'Staff'
    return user?.is_board_member ? label + ' / Board' : label
  }, [user])

  // Cmd/Ctrl+K is reserved for the global command palette (see Layout.tsx).
  // Local Escape still clears the filter when one is active.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
          aria-current={active ? 'page' : undefined}
          className={clsx(
            'flex-1 flex items-center rounded-xl text-sm font-medium transition-colors',
            collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2',
            active
              ? 'bg-lsc-rose/10 dark:bg-lsc-rose/15 text-lsc-rose dark:text-lsc-cream font-semibold'
              : 'text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 hover:text-lsc-rose',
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
                ? 'text-lsc-rose'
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
      role={isMobile ? 'dialog' : undefined}
      aria-modal={isMobile ? 'true' : undefined}
      aria-label={isMobile ? 'Staff navigation' : undefined}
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
                placeholder="Find a page..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-lsc-white dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40 focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
              />
            </div>
          </div>
        )}
        {!collapsed && searchResults === null && recentItems.length > 0 && (
          <div className="px-1 pb-2 mb-1 border-b border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 px-3 py-1.5">
              <Clock className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/60" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wider text-lsc-dark/70 dark:text-lsc-cream/60">
                Recent
              </span>
            </div>
            <div className="space-y-0.5">
              {recentItems.map((item) => renderItem(item))}
            </div>
          </div>
        )}
        {!collapsed && searchResults === null && favoriteItems.length > 0 && (
          <div className="px-1 pb-2 mb-1 border-b border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 px-3 py-1.5">
              <Star className="w-3.5 h-3.5 text-lsc-rose fill-current" aria-hidden="true" />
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
                      className="p-0.5 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-rose disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={`Move ${item.label} up`}
                    >
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFavorite(item.path, 'down')}
                      disabled={index === favoriteItems.length - 1}
                      className="p-0.5 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-rose disabled:opacity-30 disabled:cursor-not-allowed"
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
                        ? 'bg-lsc-rose/10 dark:bg-lsc-rose/15 text-lsc-rose dark:text-lsc-cream font-semibold'
                        : 'text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 hover:text-lsc-rose',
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
          const isExpanded = expandedIds.has(category.id)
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
                    ? 'bg-lsc-rose/10 dark:bg-lsc-rose/15'
                    : 'hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10',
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
                            ? 'text-lsc-rose dark:text-lsc-rose'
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

      {/* Accessibility quick-settings trigger — reachable from the staff shell */}
      {onOpenAccessibility && (
        <div className="p-2 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={onOpenAccessibility}
            className={clsx(
              'w-full flex items-center rounded-xl px-3 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/60 hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 transition-colors',
              collapsed ? 'justify-center' : 'gap-2',
            )}
            aria-label="Accessibility settings"
            title="Accessibility settings"
          >
            <Accessibility className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            {!collapsed && <span>Accessibility</span>}
          </button>
        </div>
      )}

      {/* Collapse toggle — desktop only */}
      {!isMobile && onToggleCollapse && (
        <div className="mt-auto p-2 border-t border-lsc-border dark:border-earth-700 rounded-b-2xl">
          <button
            onClick={onToggleCollapse}
            className={clsx(
              'w-full flex items-center rounded-xl px-3 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/60 hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 transition-colors',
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
