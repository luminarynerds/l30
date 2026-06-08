/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { useAuth } from '@/contexts/AuthContext'

interface HubFavoriteResponse {
  id: string
  hub_slug: string
  item_path: string
  created_at: string
}

/**
 * Server-backed favorites across ALL hubs for the current user. `/hub-favorites`
 * returns every favorite when no `hub_slug` filter is passed. The store is shared
 * with the Star toggles on hub-page item cards (see useHubFavorites), so starring
 * on a hub page surfaces the item here. Pass a changing `refreshKey` (e.g. the
 * current pathname) to refetch on navigation.
 */
export function useAllHubFavorites(refreshKey?: unknown): { favoritePaths: string[]; isLoading: boolean } {
  const { isAuthenticated } = useAuth()
  const [favoritePaths, setFavoritePaths] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated)

  useEffect(() => {
    let cancelled = false
    if (!isAuthenticated) {
      setFavoritePaths([])
      setIsLoading(false)
      return () => { cancelled = true }
    }
    setIsLoading(true)
    apiClient<HubFavoriteResponse[]>('/hub-favorites', { method: 'GET' })
      .then((rows) => {
        if (cancelled) return
        const seen = new Set<string>()
        const paths: string[] = []
        for (const r of rows ?? []) {
          if (!seen.has(r.item_path)) { seen.add(r.item_path); paths.push(r.item_path) }
        }
        setFavoritePaths(paths)
      })
      .catch(() => { if (!cancelled) setFavoritePaths([]) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch on auth change or explicit refreshKey
  }, [isAuthenticated, refreshKey])

  return { favoritePaths, isLoading }
}
