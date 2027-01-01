/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'

export interface ItemAvailabilityInfo {
  item_id: number
  total_copies: number
  available_copies: number
  on_loan: number
  status: 'available' | 'limited' | 'unavailable'
  next_available_date?: string | null
}

const BATCH_SIZE = 50

function combineBatches(results: { data?: ItemAvailabilityInfo[] | undefined }[]) {
  return results.flatMap(({ data }) => data ?? [])
}

/** Look up each batch independently so a failed request only affects its own items. */
export function useAvailabilityMap(itemIds: number[]): Map<number, ItemAvailabilityInfo> {
  const ids = [...new Set(itemIds)].sort((a, b) => a - b)
  const batches = []
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    batches.push(ids.slice(start, start + BATCH_SIZE))
  }

  const data = useQueries({
    queries: batches.map(batch => ({
      queryKey: ['batch-availability', batch],
      queryFn: () =>
        fetchApi<ItemAvailabilityInfo[]>('/catalog/batch-availability', {
          method: 'POST',
          body: { item_ids: batch },
        }),
      staleTime: 60 * 1000,
    })),
    combine: combineBatches,
  })

  return useMemo(() => {
    const map = new Map<number, ItemAvailabilityInfo>()
    for (const info of data) {
      map.set(info.item_id, info)
    }
    return map
  }, [data])
}
