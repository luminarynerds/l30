/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'
import type { SharingConfig } from '@/api/utils/share-service'

/**
 * React Query hook for the global sharing config.
 *
 * Uses a single shared query key so that all ShareButton instances on a page
 * share one network request instead of each firing their own.
 * The config is treated as mostly-static (5 min staleTime, 10 min gcTime).
 */
export function useSharingConfig() {
  return useQuery<SharingConfig | null>({
    queryKey: ['sharing-config'],
    queryFn: async () => {
      try {
        return await fetchApi<SharingConfig>('/sharing/config', { method: 'GET' })
      } catch {
        return null
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,   // 10 minutes
    refetchOnWindowFocus: false,
  })
}
