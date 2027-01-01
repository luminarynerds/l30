/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery, type QueryClient } from '@tanstack/react-query'
import { getMyHolds } from '@/api/api'
import { useAuth } from '@/contexts/AuthContext'

function activeByItem(holds: Awaited<ReturnType<typeof getMyHolds>>) {
  return new Map(holds
    .filter(hold => hold.status === 'pending' || hold.status === 'ready')
    .map(hold => [hold.item_id, hold]))
}

/** One patron-specific lookup shared by the results, detail page and hold dialog. */
export function useActiveHolds(enabled = true) {
  const { token, user } = useAuth()
  return useQuery({
    queryKey: ['my-holds', user?.id],
    queryFn: () => getMyHolds(token!),
    enabled: enabled && !!token && !!user,
    staleTime: 30_000,
    select: activeByItem,
  })
}

/** Both reserving and releasing a copy change the catalog and the patron's queue. */
export function refreshHoldQueries(client: QueryClient, itemId: number | undefined) {
  for (const key of ['catalog-unified', 'batch-availability', 'my-holds', 'related-formats']) {
    void client.invalidateQueries({ queryKey: [key] })
  }
  for (const key of ['catalog-item', 'item-branch-availability', 'hold-queue']) {
    void client.invalidateQueries({ queryKey: itemId === undefined ? [key] : [key, itemId] })
  }
}
