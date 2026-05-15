/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { fetchApi } from '@/api/fetchApi'

export interface CuratedShelf {
  id: number
  title: string
  items: Array<{
    id: number
    title: string
    author: string | null
    item_type: string
    status: string
    cover_url: string | null
    page_count: number | null
  }>
}

export interface ReadingListSummary {
  id: number
  name: string
  description?: string
  item_count?: number
  creator?: { name: string }
}

/**
 * Fetches the curated shelves and public reading lists used by the catalog
 * landing page. Both are cached for 5 minutes.
 */
export function useCatalogLandingData() {
  const { data: curatedShelves } = useQuery({
    queryKey: ['curated-shelves'],
    queryFn: async () => {
      try {
        return (await fetchApi('/curated-shelves')) as CuratedShelf[]
      } catch {
        return []
      }
    },
    staleTime: 300_000,
  })

  const { data: readingLists } = useQuery({
    queryKey: ['public-reading-lists'],
    queryFn: async () => {
      try {
        const json = await fetchApi('/reading-lists/public?sort=alphabetical&per_page=10')
        return (json.data || json.lists || []) as ReadingListSummary[]
      } catch {
        return []
      }
    },
    staleTime: 300_000,
  })

  return { curatedShelves, readingLists }
}
