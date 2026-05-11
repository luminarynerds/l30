/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Search,
  X,
  BookMarked,
  Zap,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { t } from '@/i18n'

interface ReadingOrder {
  id: string
  eventName: string
  eventType: 'crossover' | 'mega_event' | 'mini_event' | 'annual_crossover' | 'universe_wide' | 'line_wide'
  primarySeries: string[]
  crossoverSeries: string[]
  totalIssues: number
  startDate: string
  endDate: string
  description: string
}

export default function BrowseReadingOrdersPage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 300)

  // Sample reading order events - would come from API in full implementation
  const READING_ORDERS: ReadingOrder[] = [
    {
      id: '1',
      eventName: 'Crisis on Infinite Earths',
      eventType: 'mega_event',
      primarySeries: ['Crisis on Infinite Earths'],
      crossoverSeries: ['Action Comics', 'Superman', 'Batman', 'Wonder Woman', 'The Flash', 'Green Lantern'],
      totalIssues: 48,
      startDate: '1985-04',
      endDate: '1986-03',
      description: 'The definitive DC multiverse event that reshaped the universe.',
    },
    {
      id: '2',
      eventName: 'Infinity War',
      eventType: 'universe_wide',
      primarySeries: ['The Infinity War'],
      crossoverSeries: ['The Avengers', 'Fantastic Four', 'Spider-Man', 'X-Men', 'Thor', 'Iron Man'],
      totalIssues: 32,
      startDate: '1992-06',
      endDate: '1992-09',
      description: 'Thanos threatens all of existence in this universe-altering event.',
    },
    {
      id: '3',
      eventName: 'Zero Hour',
      eventType: 'line_wide',
      primarySeries: ['Zero Hour'],
      crossoverSeries: ['Justice League', 'Superman', 'Batman', 'Green Arrow', 'The Flash'],
      totalIssues: 24,
      startDate: '1994-09',
      endDate: '1994-10',
      description: 'Time itself fractures in this epic DC event.',
    },
    {
      id: '4',
      eventName: 'Clone Saga',
      eventType: 'crossover',
      primarySeries: ['The Amazing Spider-Man'],
      crossoverSeries: ['Spider-Man 2099', 'Scarlet Spider', 'Spider-Man Blue'],
      totalIssues: 20,
      startDate: '1994-11',
      endDate: '1997-06',
      description: 'Spider-Man discovers shocking truths about his past.',
    },
    {
      id: '5',
      eventName: 'House of X/Powers of X',
      eventType: 'mega_event',
      primarySeries: ['House of X', 'Powers of X'],
      crossoverSeries: ['X-Men', 'Excalibur', 'X-Force', 'New Mutants'],
      totalIssues: 12,
      startDate: '2019-07',
      endDate: '2019-11',
      description: 'The X-Men rise to unprecedented power with a new status quo.',
    },
  ]

  const filteredOrders = READING_ORDERS.filter(order =>
    order.eventName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    order.description.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    order.primarySeries.some(s => s.toLowerCase().includes(debouncedSearch.toLowerCase())) ||
    order.crossoverSeries.some(s => s.toLowerCase().includes(debouncedSearch.toLowerCase()))
  )

  const eventTypeLabels: Record<string, string> = {
    crossover: 'Crossover',
    mega_event: 'Mega Event',
    mini_event: 'Mini Event',
    annual_crossover: 'Annual Crossover',
    universe_wide: 'Universe-Wide',
    line_wide: 'Line-Wide',
  }

  const eventTypeColors: Record<string, string> = {
    crossover: 'bg-earth-100 text-lsc-rose dark:bg-earth-800/30 dark:text-lsc-rose-light',
    mega_event: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-300',
    mini_event: 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-300',
    annual_crossover: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-300',
    universe_wide: 'bg-category-100 text-category-700 dark:bg-category-900/30 dark:text-category-300',
    line_wide: 'bg-lsc-rose/10 text-lsc-rose dark:bg-lsc-rose/20 dark:text-lsc-rose-light',
  }

  const handleClearSearch = () => {
    setSearchQuery('')
  }

  return (
    <div className={clsx('space-y-8 px-4 py-8 bg-lsc-cream dark:bg-lsc-dark min-h-screen')}>
      <div className="text-center space-y-4 max-w-4xl mx-auto">
        <p className="inline-flex items-center rounded-full bg-lsc-rose/10 dark:bg-lsc-rose/20 px-4 py-1.5 text-xs font-semibold tracking-wide text-earth-600 dark:text-lsc-cream/80">
          Reading orders
        </p>
        <h1 className="text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-relaxed">
          Crossover & Event Reading Orders
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-lg leading-relaxed max-w-3xl mx-auto">
          Use this page to find where to start and then open matching items in the catalog.
        </p>
      </div>

      {/* Search Bar */}
      <form className="max-w-3xl mx-auto w-full" onSubmit={(e) => e.preventDefault()}>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
          How to use this page: search by event or series, then open results in the main catalog.
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              maxLength={1000}
              placeholder={t('placeholder.browseReadingOrders.searchByEventName')}
              aria-label={t('aria.browseReadingOrders.searchReadingOrders')}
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
      {filteredOrders.length > 0 ? (
        <div className="max-w-5xl mx-auto">
          <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-4 mb-6" role="status" aria-live="polite" aria-atomic="true">
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 font-medium">
              Found {filteredOrders.length} reading order{filteredOrders.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <Link
                key={order.id}
                to={`/catalog?q=${encodeURIComponent(order.eventName)}`}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6 hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-lsc-dark"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <h3 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
                      {order.eventName}
                    </h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {order.startDate} – {order.endDate}
                    </p>
                  </div>

                  {/* Event Type Badge */}
                  <span className={clsx(
                    'text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap flex-shrink-0 flex items-center gap-1',
                    eventTypeColors[order.eventType]
                  )}>
                    <Zap className="w-3 h-3" aria-hidden="true" />
                    {eventTypeLabels[order.eventType]}
                  </span>
                </div>

                {/* Description */}
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  {order.description}
                </p>

                {/* Series Lists */}
                <div className="grid gap-4 md:grid-cols-2 mb-4">
                  {/* Primary Series */}
                  <div>
                    <h4 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide mb-2">
                      Primary Series
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {order.primarySeries.map(series => (
                        <span
                          key={series}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-lsc-rose/10 text-lsc-rose rounded text-xs"
                        >
                          <BookMarked className="w-3 h-3" aria-hidden="true" />
                          {series}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Crossover Series */}
                  <div>
                    <h4 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide mb-2">
                      Crossover Series ({order.crossoverSeries.length})
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {order.crossoverSeries.slice(0, 3).map(series => (
                        <span
                          key={series}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded text-xs"
                        >
                          {series}
                        </span>
                      ))}
                      {order.crossoverSeries.length > 3 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded text-xs">
                          +{order.crossoverSeries.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 pt-4 border-t border-lsc-border dark:border-earth-700">
                  <span className="flex items-center gap-1">
                    <BookMarked className="w-4 h-4" aria-hidden="true" />
                    {order.totalIssues} Issues
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-4 text-lg">No reading orders found</p>
          <p className="text-sm mb-3">Try adjusting your search terms.</p>
          <Link to="/catalog" className="text-sm font-medium text-lsc-rose hover:underline">
            Browse all comics in catalog
          </Link>
        </div>
      )}
    </div>
  )
}
