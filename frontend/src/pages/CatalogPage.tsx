import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, BookOpen, Loader2, Filter, X, Sparkles } from 'lucide-react'
import { searchCatalog, type CatalogItem } from '@/services/api'

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

function ItemCard({ item }: { item: CatalogItem }): React.ReactElement {
  const currentYear = new Date().getFullYear()
  const isNew = item.created_at ?
    (currentYear - new Date(item.created_at).getFullYear()) === 0 &&
    (new Date().getMonth() - new Date(item.created_at).getMonth()) === 0
    : false

  return (
    <Link
      to={`/catalog/${item.id}`}
      className="block bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-4 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark"
    >
      <div className="flex gap-4">
        {/* Cover Image */}
        <div className="w-16 h-24 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
          {item.cover_url ? (
            <img
              src={item.cover_url}
              alt={`${item.title} cover`}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : null}
          <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-dark/50" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                {item.title}
              </h3>
              {item.author && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.author}</p>
              )}
            </div>
            {isNew && (
              <span className="text-xs px-2 py-1 bg-lsc-orange text-white rounded-full font-medium flex-shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                New
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-orange dark:text-lsc-orange rounded">
              {item.item_type}
            </span>
            <span className={clsx(
              'text-xs px-2 py-1 rounded',
              item.status === 'available'
                ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                : 'bg-lsc-cream text-lsc-orange dark:bg-lsc-brown dark:text-lsc-orange'
            )}>
              {item.status.replace('_', ' ')}
            </span>
          </div>

          {item.description && (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-2 line-clamp-2">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

export default function CatalogPage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showNewArrivals, setShowNewArrivals] = useState(false)

  // Filter states
  const [filters, setFilters] = useState({
    item_type: '' as string | null,
    status: '' as string | null,
    year_min: '',
    year_max: '',
    location: '',
  })

  // Build query params
  const buildQueryParams = () => {
    const params = new URLSearchParams()
    if (submittedQuery) params.append('q', submittedQuery)
    if (filters.item_type) params.append('item_type', filters.item_type)
    if (filters.status) params.append('status', filters.status)
    if (filters.year_min) params.append('year_min', filters.year_min)
    if (filters.year_max) params.append('year_max', filters.year_max)
    if (filters.location) params.append('location', filters.location)
    if (showNewArrivals) params.append('is_new', 'true')
    return params.toString()
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', submittedQuery, filters, showNewArrivals],
    queryFn: async () => {
      const params = buildQueryParams()
      const url = `/api/v1/catalog${params ? '?' + params : ''}`
      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to load catalog')
      return res.json()
    },
    enabled: true,
  })

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
  }

  const hasActiveFilters = Object.values(filters).some(v => v) || showNewArrivals

  const handleClearFilters = () => {
    setFilters({
      item_type: '',
      status: '',
      year_min: '',
      year_max: '',
      location: '',
    })
    setShowNewArrivals(false)
    setSubmittedQuery('')
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Library Catalog
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Search our collection of books, audiobooks, DVDs, and more
        </p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, author, ISBN..."
              aria-label="Search catalog by title, author, or ISBN"
              className="w-full pl-10 pr-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-3 rounded-2xl bg-lsc-orange hover:bg-lsc-orange text-white font-medium transition-colors disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Loading" /> : 'Search'}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              'px-4 py-3 rounded-2xl border font-medium transition-colors flex items-center gap-2',
              showFilters
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown'
            )}
            aria-label="Toggle filters"
          >
            <Filter className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>
      </form>

      {/* Filters Panel */}
      {showFilters && (
        <div className="max-w-4xl mx-auto bg-lsc-cream dark:bg-lsc-dark/50 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Refine Results</h3>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Clear all
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Format Filter */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Format
              </label>
              <select
                value={filters.item_type || ''}
                onChange={(e) => setFilters({ ...filters, item_type: e.target.value || null })}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">Any Format</option>
                <option value="book">Book</option>
                <option value="audiobook">Audiobook</option>
                <option value="ebook">E-Book</option>
                <option value="dvd">DVD</option>
                <option value="cd">CD</option>
                <option value="magazine">Magazine</option>
                <option value="game">Game</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Availability
              </label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || null })}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">Any Status</option>
                <option value="available">Available</option>
                <option value="checked_out">Checked Out</option>
                <option value="on_hold">On Hold</option>
                <option value="in_transit">In Transit</option>
                <option value="lost">Lost</option>
                <option value="damaged">Damaged</option>
              </select>
            </div>

            {/* Publication Year */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Year From
              </label>
              <input
                type="number"
                value={filters.year_min}
                onChange={(e) => setFilters({ ...filters, year_min: e.target.value })}
                placeholder="e.g., 2020"
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Year To
              </label>
              <input
                type="number"
                value={filters.year_max}
                onChange={(e) => setFilters({ ...filters, year_max: e.target.value })}
                placeholder="e.g., 2025"
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            {/* Location Filter */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Location
              </label>
              <input
                type="text"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                placeholder="e.g., Main Library, Branch..."
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            {/* New Arrivals Toggle */}
            <div className="sm:col-span-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNewArrivals}
                  onChange={(e) => setShowNewArrivals(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
                  Show only new arrivals (last 30 days)
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      <div aria-live="polite" aria-atomic="true">
        {error && (
          <div className="text-center text-red-500 dark:text-red-400" role="alert">
            Failed to load results. Please try again.
          </div>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Found {data.total} result{data.total !== 1 ? 's' : ''}
            </p>
            <div className="grid gap-4">
              {data.items.map((item: CatalogItem) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {data && data.items.length === 0 && (submittedQuery || hasActiveFilters) && (
          <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
            <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>No results found{submittedQuery ? ` for "${submittedQuery}"` : ' with those filters'}</p>
          </div>
        )}
      </div>

      {!submittedQuery && !hasActiveFilters && !isLoading && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Enter a search term or use filters to find items in our catalog</p>
        </div>
      )}
    </div>
  )
}
