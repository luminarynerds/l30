/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { getDiscoverShelves, type DiscoverShelfSummary } from '@/api/discover-shelves-api'

export default function ShelfChipRow(): React.ReactElement | null {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['discover-ra-shelves'],
    queryFn: () => getDiscoverShelves(),
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading || isError) return null
  const shelves = (data ?? []).filter((s): s is DiscoverShelfSummary => s.item_count > 0)
  if (shelves.length === 0) return null

  return (
    <section
      aria-label="Reader-recommended shelves"
      className="mb-8"
      data-testid="ra-shelf-chip-row"
    >
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-earth-600 dark:text-cream-400 mb-3">
        <Sparkles className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
        Reader-recommended shelves
      </h2>
      <ul className="flex gap-2 overflow-x-auto scrollbar-hide pb-2" role="list">
        {shelves.map((shelf) => (
          <li key={shelf.id} className="shrink-0">
            <Link
              to={`/catalog?shelf=${encodeURIComponent(shelf.slug)}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors focus-ring"
              aria-label={`${shelf.title} shelf, ${shelf.item_count} item${shelf.item_count === 1 ? '' : 's'}`}
            >
              <span>{shelf.title}</span>
              <span
                className="text-xs text-earth-600 dark:text-cream-400"
                aria-hidden="true"
              >
                {shelf.item_count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
