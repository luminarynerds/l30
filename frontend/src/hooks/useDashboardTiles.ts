/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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
  const roleDefaults: TileId[] = useMemo(() => {
    return TILE_ROLE_DEFAULTS[effectiveRole] ?? TILE_ROLE_DEFAULTS['front_desk']!
  }, [effectiveRole])

  // User's hidden tile overrides
  const hiddenTiles: string[] = useMemo(() => {
    return (preferences.dashboard_layout?.hidden_tiles as string[] | undefined) || []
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
      const current: string[] = (preferences.dashboard_layout?.hidden_tiles as string[] | undefined) || []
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
      const current: string[] = (preferences.dashboard_layout?.hidden_tiles as string[] | undefined) || []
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
