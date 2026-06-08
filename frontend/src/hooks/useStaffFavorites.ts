/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect } from 'react'
import { usePersistedState } from '@/hooks/usePersistedState'
import { DEFAULT_FAVORITES_BY_ROLE } from '@/components/staff/staffSidebarMenu'

const MAX_FAVORITES = 8

export interface StaffFavorites {
  favoritePaths: string[]
  isFavorite: (path: string) => boolean
  toggleFavorite: (path: string) => void
  moveFavorite: (path: string, direction: 'up' | 'down') => void
  pruneFavorites: (validPaths: Set<string>) => void
  setFavoritePaths: (next: string[] | ((prev: string[]) => string[])) => void
}

export function useStaffFavorites(role: string): StaffFavorites {
  const normalizedRole = (role || '').toLowerCase()
  const roleKey = normalizedRole || 'anon'
  const [favoritePaths, setFavoritePaths] = usePersistedState<string[]>(
    `staff-sidebar-favorites-${roleKey}`, [],
  )
  const [seeded, setSeeded] = usePersistedState<boolean>(
    `staff-sidebar-favorites-seeded-${roleKey}`, false,
  )

  useEffect(() => {
    if (seeded || !normalizedRole) return
    const defaults = DEFAULT_FAVORITES_BY_ROLE[normalizedRole]
    if (defaults && favoritePaths.length === 0) setFavoritePaths(defaults)
    setSeeded(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot seed once role is known; setters stable
  }, [normalizedRole, seeded])

  const isFavorite = useCallback(
    (path: string) => favoritePaths.includes(path), [favoritePaths],
  )

  const toggleFavorite = useCallback((path: string) => {
    setFavoritePaths((prev) => {
      if (prev.includes(path)) return prev.filter((p) => p !== path)
      if (prev.length >= MAX_FAVORITES) return prev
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
      const a = next[index], b = next[target]
      if (a === undefined || b === undefined) return prev
      next[index] = b; next[target] = a
      return next
    })
  }, [setFavoritePaths])

  const pruneFavorites = useCallback((validPaths: Set<string>) => {
    if (validPaths.size === 0) return
    setFavoritePaths((prev) => {
      const cleaned = prev.filter((p) => validPaths.has(p))
      return cleaned.length === prev.length ? prev : cleaned
    })
  }, [setFavoritePaths])

  return { favoritePaths, isFavorite, toggleFavorite, moveFavorite, pruneFavorites, setFavoritePaths }
}
