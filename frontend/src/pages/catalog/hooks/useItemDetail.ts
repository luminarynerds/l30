/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { getCatalogItem } from '@/api/api'

/**
 * Hook for loading catalog item details
 * Handles fetching and auto-refreshing item data
 */
export function useItemDetail(id: number | undefined) {
  const {
    data: item,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['catalog-item', id],
    queryFn: () => getCatalogItem(Number(id)),
    enabled: !!id,
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
  })

  return { item, isLoading, error, refetch }
}
