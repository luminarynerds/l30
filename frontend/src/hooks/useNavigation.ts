/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * Hook for role-based navigation filtering.
 *
 * Returns navigation items filtered by the current user's role.
 * Also provides methods to check access to specific routes.
 */

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { API_BASE } from '@/api/types'

export interface NavigationItem {
  id: string
  label: string
  path: string
  icon?: string
  description?: string
  children?: NavigationItem[]
  requiresAuth: boolean
  roles: string[]
}

export interface NavigationSection {
  id: string
  label: string
  items: NavigationItem[]
}

export interface NavigationResponse {
  sections: NavigationSection[]
  role: string
  canAccessAdmin: boolean
  canAccessStaff: boolean
}

export interface AccessCheckResponse {
  allowed: boolean
  role: string
  path: string
  canAccessStaff: boolean
  canAccessAdmin: boolean
  requiredAdmin: boolean
  requiredStaff: boolean
}

export function useNavigation() {
  const { isAuthenticated, token } = useAuth()
  const [navigation, setNavigation] = useState<NavigationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch navigation structure from API
  const fetchNavigation = useCallback(async () => {
    if (!isAuthenticated || !token) {
      setNavigation(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_BASE}/navigation`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Navigation fetch failed: ${response.status}`)
      }

      const data: NavigationResponse = await response.json()
      setNavigation(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load navigation'
      setError(message)
      Sentry.captureMessage('Navigation fetch error: ' + message, 'error')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, token])

  // Fetch navigation on auth state change
  useEffect(() => {
    fetchNavigation()
  }, [fetchNavigation])

  // Check if user can access a specific path
  const checkAccess = useCallback(
    async (path: string): Promise<AccessCheckResponse | null> => {
      if (!isAuthenticated || !token) {
        return null
      }

      try {
        const response = await fetch(`${API_BASE}/navigation/check-access/${path}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          if (response.status === 401) {
            return null
          }
          throw new Error(`Access check failed: ${response.status}`)
        }

        return await response.json()
      } catch (err) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
        return null
      }
    },
    [isAuthenticated, token]
  )

  // Flatten navigation items for easier searching
  const getAllItems = useCallback((): NavigationItem[] => {
    if (!navigation) return []
    const items: NavigationItem[] = []
    navigation.sections.forEach((section) => {
      items.push(...section.items)
    })
    return items
  }, [navigation])

  // Find a navigation item by path
  const findItemByPath = useCallback(
    (path: string): NavigationItem | undefined => {
      return getAllItems().find((item) => item.path === path)
    },
    [getAllItems]
  )

  // Check if user can access a role
  const canAccessRole = useCallback(
    (requiredRole: string): boolean => {
      if (!navigation) return false

      const roleHierarchy: Record<string, number> = {
        PATRON: 0,
        STAFF: 1,
        ADMIN: 2,
        SUPER_ADMIN: 3,
      }

      const userLevel = roleHierarchy[navigation.role] ?? -1
      const requiredLevel = roleHierarchy[requiredRole] ?? -1

      return userLevel >= requiredLevel
    },
    [navigation]
  )

  // Get all available paths for the current user
  const getAvailablePaths = useCallback((): string[] => {
    return getAllItems().map((item) => item.path)
  }, [getAllItems])

  return {
    // Data
    navigation,
    loading,
    error,

    // Methods
    checkAccess,
    findItemByPath,
    canAccessRole,
    getAvailablePaths,
    getAllItems,
    refetch: fetchNavigation,

    // Helpers
    canAccessStaff: navigation?.canAccessStaff ?? false,
    canAccessAdmin: navigation?.canAccessAdmin ?? false,
    userRole: navigation?.role ?? 'patron',
  }
}

/**
 * Custom hook for protecting routes based on user role.
 *
 * Usage:
 *   const { canAccess } = useRouteProtection()
 *   if (!canAccess('/admin/features')) return <Unauthorized />
 */
export function useRouteProtection() {
  const nav = useNavigation()

  const canAccess = useCallback(
    (path: string): boolean => {
      // Allow if navigation not loaded yet
      if (!nav.navigation) return true

      const item = nav.findItemByPath(path)
      if (!item) {
        // Path not in navigation, check if it requires admin/staff access
        if (path.startsWith('/admin') || path.startsWith('/staff/admin')) {
          return nav.canAccessAdmin
        }
        if (path.startsWith('/staff')) {
          return nav.canAccessStaff
        }
        return true
      }

      // Check if user's role is in the allowed roles
      if (item.roles.length === 0) {
        // No role restriction
        return !item.requiresAuth || nav.navigation?.role !== 'patron'
      }

      return item.roles.includes(nav.userRole)
    },
    [nav]
  )

  return {
    ...nav,
    canAccess,
  }
}

/**
 * Custom hook for building navigation UI.
 *
 * Returns sections with filtered items based on user role.
 *
 * Usage:
 *   const sections = useNavigationStructure()
 *   sections.forEach(section => {
 *     console.log(section.label, section.items)
 *   })
 */
export function useNavigationStructure() {
  const nav = useNavigation()

  return nav.navigation?.sections ?? []
}