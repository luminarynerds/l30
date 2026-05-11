/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Loader2,
  Search,
  X,
  BookText,
} from 'lucide-react'
import { searchCatalog, type CatalogItem } from '@/api/api'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { clean } from '@/lib/utils'

interface SeriesInfo {
  series: string
  issueCount: number
  publisher: string | null
  firstIssueYear: number | null
  isOngoing: boolean
  cover_url: string | null
  items: CatalogItem[]
}

export default function BrowseSeriesPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 300)

  // Fetch all items to extract unique series
  const { data: allItems, isLoading } = useQuery({
    queryKey: ['catalog-all-series', debouncedSearch],
    queryFn: () => searchCatalog(clean({
      query: debouncedSearch || undefined,
      item_type: 'book',
      per_page: 1000,
    })),
    enabled: true,
  })

  // Extract and group by series
  const seriesList: SeriesInfo[] = []
  if (allItems?.items) {
    const seriesMap = new Map<string, SeriesInfo>()

    allItems.items.forEach(item => {
      // Extract series name from title or use full title
      const seriesName = item.title?.split('|')[0]?.trim() || item.title

      if (!seriesMap.has(seriesName)) {
        seriesMap.set(seriesName, {
          series: seriesName,
          issueCount: 0,
          publisher: item.publisher,
          firstIssueYear: item.publication_year,
          isOngoing: true,
          cover_url: item.cover_url,
          items: [],
        })
      }

      const series = seriesMap.get(seriesName)!
      series.issueCount += 1
      series.items.push(item)
      if (item.publication_year && item.publication_year < (series.firstIssueYear || Infinity)) {
        series.firstIssueYear = item.publication_year
      }
    })

    seriesList.push(...seriesMap.values())
  }

  const handleClearSearch = () => {
    setSearchQuery('')
  }

  return (
    <div className={clsx('space-y-8 px-4 py-8 bg-lsc-cream dark:bg-lsc-dark min-h-screen')}>
      <div className="text-center space-y-4 max-w-4xl mx-auto">
        <p className="inline-flex items-center rounded-full bg-lsc-rose/10 dark:bg-lsc-rose/20 px-4 py-1.5 text-xs font-semibold tracking-wide text-earth-600 dark:text-lsc-cream/80">
          Comic series browser
        </p>
        <h1 className="text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-relaxed">
          Explore Comic Series
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-lg leading-relaxed max-w-3xl mx-auto">
          Use this page to find where to start and then open matching items in the catalog.
        </p>
      </div>

      {/* Search Bar */}
      <form className="max-w-3xl mx-auto w-full" onSubmit={(e) => e.preventDefault()}>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
          How to use this page: search by series or publisher, then open results in the main catalog.
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              maxLength={1000}
              placeholder={t('placeholder.browseSeries.searchSeriesByTitle')}
              aria-label={t('aria.browseSeries.searchSeries')}
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            />
            {searchQuery && (
              <Button variant="secondary" size="sm"
                type="button"
                onClick={handleClearSearch}
                aria-label={t('aria.advancedStaffSearchModal.clearSearch')}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </form>

      {/* Results */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isLoading ? 'Loading comic series…' : `Found ${seriesList.length} comic series`}
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center py-12" aria-busy="true">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" aria-hidden="true" />
        </div>
      ) : seriesList.length > 0 ? (
        <div className="max-w-6xl mx-auto">
          <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-4 mb-6">
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 font-medium">
              Found {seriesList.length} comic series
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {seriesList.map((series) => (
              <article
                key={series.series}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 hover:shadow-md transition-all duration-200"
              >
                {/* Cover Image */}
                <div className="w-full h-40 rounded-lg flex-shrink-0 overflow-hidden shadow-sm mb-4 bg-gradient-to-br from-blue-700 to-category-700">
                  {series.cover_url ? (
                    <img
                      src={series.cover_url}
                      alt={`${series.series} cover`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-700 to-category-700">
                      <BookOpen aria-hidden="true" className="w-12 h-12 text-white/70" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="space-y-2">
                  <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream line-clamp-2" title={series.series}>
                    <Link
                      to={`/catalog?q=${encodeURIComponent(series.series)}`}
                      className="hover:underline focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-lsc-dark rounded-sm"
                      aria-label={`Browse books in the ${series.series} series`}
                    >
                      {series.series}
                    </Link>
                  </h3>

                  {series.publisher && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {series.publisher}
                    </p>
                  )}

                  {/* Issue Count Badge */}
                  <div className="flex items-center gap-2 pt-2 border-t border-lsc-border dark:border-earth-700">
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-lsc-rose/10 text-lsc-rose rounded-full text-sm font-medium">
                      <BookText className="w-4 h-4" aria-hidden="true" />
                      {series.issueCount} {series.issueCount === 1 ? 'Issue' : 'Issues'}
                    </span>

                    {series.firstIssueYear && (
                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        Since {series.firstIssueYear}
                      </span>
                    )}
                  </div>

                  {series.isOngoing && (
                    <span className="inline-block text-xs px-2 py-1 bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200 rounded-full mt-2">
                      Ongoing
                    </span>
                  )}

                  <div className="pt-2 border-t border-lsc-border dark:border-earth-700 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/catalog?q=${encodeURIComponent(series.series)}`}
                      className="text-sm font-medium text-lsc-rose hover:underline focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-lsc-dark rounded-sm"
                      aria-label={`See books in the ${series.series} series`}
                    >
                      See books in this series
                    </Link>
                    {series.publisher && (
                      <Link
                        to={`/catalog?publisher=${encodeURIComponent(series.publisher)}`}
                        className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 hover:underline focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-lsc-dark rounded-sm"
                        aria-label={`Filter catalog by publisher ${series.publisher}`}
                      >
                        More from {series.publisher}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-4 text-lg">No series found</p>
          <p className="text-sm mb-3">Try adjusting your search terms.</p>
          <Link to="/catalog" className="text-sm font-medium text-lsc-rose hover:underline">
            Browse all comics in catalog
          </Link>
        </div>
      )}
    </div>
  )
}
