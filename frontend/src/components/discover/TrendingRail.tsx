/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Loader2 } from 'lucide-react'
import { fetchApi } from '@/api/fetchApi'

export interface TrendingItem {
  catalog_id: number
  title: string
  author: string | null
  cover_url: string | null
  format: string | null
  status: string | null
  count: number
}

interface TrendingRailProps {
  kind: 'borrowed' | 'returned'
  heading: string
  caption: string
  limit?: number
}

// TODO: replace inline <img> card with the <Cover> primitive from PR #992
// once that lands. Kept inline here to avoid stacking dependencies.
function TrendingCard({ item }: { item: TrendingItem }): React.ReactElement {
  return (
    <Link
      to={`/catalog/${item.catalog_id}`}
      className="group bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm hover:shadow-soft-md transition-all overflow-hidden flex flex-col focus-ring"
      aria-label={`${item.title}${item.author ? ` by ${item.author}` : ''}, borrowed by ${item.count} patrons`}
    >
      <div className="relative aspect-[2/3] bg-lsc-cream dark:bg-earth-900 overflow-hidden">
        {item.cover_url ? (
          <img
            src={item.cover_url}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-lsc-rose/30" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="p-3 flex flex-col flex-1">
        <h4 className="font-serif font-semibold text-sm text-lsc-dark dark:text-lsc-cream leading-tight truncate group-hover:text-lsc-rose transition-colors">
          {item.title}
        </h4>
        {item.author && (
          <p className="text-xs text-earth-500 dark:text-cream-400 mt-0.5 truncate">{item.author}</p>
        )}
      </div>
    </Link>
  )
}

export function TrendingRail({ kind, heading, caption, limit = 8 }: TrendingRailProps): React.ReactElement | null {
  const { data, isLoading, isError } = useQuery<TrendingItem[]>({
    queryKey: ['discover-trending', kind, limit],
    queryFn: async () => {
      try {
        return await fetchApi(`/discover/trending?kind=${kind}&window=30d&limit=${limit}`)
      } catch {
        // 404 (feature flag off) and other failures hide the rail rather
        // than breaking the page.
        return []
      }
    },
    staleTime: 60 * 1000,
  })

  // Hide entirely when there's nothing to show (k-anonymity floor not met,
  // flag off, or empty corpus). The promise in the page subhead is honored
  // only when there's real data behind it.
  if (isError) return null
  if (!isLoading && (!data || data.length === 0)) return null

  return (
    <section aria-label={heading}>
      <div className="mb-4">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {heading}
        </h2>
        <p className="text-sm text-earth-500 dark:text-cream-400 mt-0.5">{caption}</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48 text-earth-400">
          <Loader2 className="w-6 h-6 animate-spin" aria-label={`Loading ${heading}`} />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {data!.map((item) => (
            <TrendingCard key={item.catalog_id} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}
