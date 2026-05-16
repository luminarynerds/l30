/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { Search, ChevronLeft, ChevronRight, AlertCircle, Loader } from 'lucide-react'
import { fetchApi } from '@/lib/api-client'
import { pgSearch, type PgSearchResponse } from '@/api/domains/catalog/pg-search-api'
import { getRandomLoadingMessageKey } from '@/constants/brandMessages'
import { Button } from '@/components/ui/Button'
import { CatalogCover } from '@/pages/catalog/components/CatalogItemThumbnail'
import { t } from '@/i18n'
import DOMPurify from 'dompurify'

// ==================== Types ====================

export interface CatalogItem {
  id: string
  title: string
  author: string
  isbn?: string
  publisher?: string
  publication_year?: number
  category?: string
  description?: string
  cover_url?: string | null
  language?: string
  pages?: number
  highlight_title?: string | null
  highlight_description?: string | null
  matched_by?: string
  relevance_score?: number
  lexile_measure?: string | null
  lexile_number?: number | null
}

interface AvailabilityInfo {
  item_id: string
  total_copies: number
  available_copies: number
  on_loan: number
  status: 'available' | 'limited' | 'unavailable'
  next_available_date?: string
}

interface SearchFilters {
  keyword: string
  author: string
  title: string
  category: string
  language: string
  year_from: string
  year_to: string
}

interface SearchResponse {
  items: CatalogItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

// ==================== Constants ====================

const DEBOUNCE_MS = 300
const ITEMS_PER_PAGE = 12
const CATEGORY_OPTIONS = [
  'All Categories',
  'Fiction',
  'Non-Fiction',
  'Science',
  'History',
  'Biography',
  'Mystery',
  'Romance',
  'Children',
  'Young Adult',
  'Reference',
]

const LANGUAGE_OPTIONS = ['All Languages', 'English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese']

const CATEGORY_COLORS: Record<string, string> = {
  fiction: 'bg-lsc-rose/90',
  'non-fiction': 'bg-lsc-rose',
  science: 'bg-earth-800',
  history: 'bg-lsc-rose',
  biography: 'bg-status-warning-700',
  mystery: 'bg-category-800',
  romance: 'bg-rose-400',
  children: 'bg-teal-600',
  'young-adult': 'bg-category-700',
  reference: 'bg-earth-600',
  default: 'bg-earth-600',
}

// ==================== Hooks ====================

/**
 * Custom hook for debounced search
 */
function useDebounce<T>(value: T, delayMs: number) {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  const timeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value)
    }, delayMs)

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [value, delayMs])

  return debouncedValue
}

// ==================== Helpers ====================

/**
 * Map PgSearchResponse to the SearchResponse format the widget expects.
 */
function mapPgSearchResponse(pgRes: PgSearchResponse, perPage: number): SearchResponse {
  return {
    items: pgRes.results.map((r) => ({
      id: String(r.id ?? ''),
      title: r.title,
      author: r.author ?? '',
      ...(r.isbn != null ? { isbn: r.isbn } : {}),
      ...(r.publisher != null ? { publisher: r.publisher } : {}),
      ...(r.publication_year != null ? { publication_year: r.publication_year } : {}),
      ...(r.description != null ? { description: r.description } : {}),
      cover_url: r.cover_url,
      highlight_title: r.highlight_title,
      highlight_description: r.highlight_description,
      matched_by: r.matched_by,
      relevance_score: r.relevance_score,
    })),
    total: pgRes.total_results,
    page: pgRes.page,
    page_size: perPage,
    total_pages: Math.max(1, Math.ceil(pgRes.total_results / perPage)),
  }
}

// ==================== Component ====================

export interface CatalogSearchWidgetProps {
  /** Callback when an item is selected */
  onSelectItem?: (item: CatalogItem) => void
  /** Initial search query */
  initialQuery?: string
  /** Show filters section */
  showFilters?: boolean
  /** Enable advanced filters */
  showAdvancedFilters?: boolean
  /** Custom page size */
  pageSize?: number
}

const CatalogSearchWidget: React.FC<CatalogSearchWidgetProps> = React.memo(
  ({
    onSelectItem,
    initialQuery = '',
    showFilters = true,
    showAdvancedFilters = true,
    pageSize = ITEMS_PER_PAGE,
  }) => {
    // ==================== State ====================

    const [filters, setFilters] = useState<SearchFilters>({
      keyword: initialQuery,
      author: '',
      title: '',
      category: 'All Categories',
      language: 'All Languages',
      year_from: '',
      year_to: new Date().getFullYear().toString(),
    })

    const [currentPage, setCurrentPage] = useState(1)
    const [searchResults, setSearchResults] = useState<SearchResponse | null>(null)
    const [availability, setAvailability] = useState<Record<string, AvailabilityInfo>>({})
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [expandedFilters, setExpandedFilters] = useState(false)

    const debouncedFilters = useDebounce(filters, DEBOUNCE_MS)

    // ==================== API Calls ====================

    /**
     * Perform search using PostgreSQL full-text search
     */
    const performSearch = useCallback(async (filtersToUse: SearchFilters, page: number) => {
      try {
        setLoading(true)
        setError(null)

        // Build combined query from keyword + title + author filters
        const queryParts: string[] = []
        if (filtersToUse.keyword.trim()) queryParts.push(filtersToUse.keyword.trim())
        if (filtersToUse.title.trim()) queryParts.push(filtersToUse.title.trim())
        if (filtersToUse.author.trim()) queryParts.push(filtersToUse.author.trim())

        const q = queryParts.join(' ')
        if (!q) {
          setSearchResults(null)
          return
        }

        const pgRes = await pgSearch({
          q,
          ...(filtersToUse.year_from ? { year_min: Number(filtersToUse.year_from) } : {}),
          ...(filtersToUse.year_to && filtersToUse.year_to !== new Date().getFullYear().toString()
            ? { year_max: Number(filtersToUse.year_to) } : {}),
          page,
          per_page: pageSize,
          include_facets: true,
        })

        const response = mapPgSearchResponse(pgRes, pageSize)
        setSearchResults(response)

        // Fetch availability for all items
        if (Array.isArray(response.items) && response.items.length > 0) {
          await fetchAvailability(response.items)
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to search catalog'
        setError(message)
        setSearchResults(null)
      } finally {
        setLoading(false)
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageSize])

    /**
     * Fetch availability information for items
     */
    const fetchAvailability = useCallback(async (items: CatalogItem[]) => {
      // Validate items is an array before processing
      if (!Array.isArray(items) || items.length === 0) {
        return
      }

      try {
        // Batch fetch availability in a single request instead of N parallel calls
        const itemIds = items.map((item) => Number(item.id))
        const batchResults = await fetchApi<AvailabilityInfo[]>(
          '/api/v1/catalog/batch-availability',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_ids: itemIds }),
          }
        )

        const availabilityData: Record<string, AvailabilityInfo> = {}
        if (Array.isArray(batchResults)) {
          for (const info of batchResults) {
            availabilityData[String(info.item_id)] = info
          }
        }

        // Fill in defaults for any items not in the response
        for (const item of items) {
          if (!availabilityData[item.id]) {
            availabilityData[item.id] = {
              item_id: item.id,
              total_copies: 0,
              available_copies: 0,
              on_loan: 0,
              status: 'unavailable',
            }
          }
        }

        setAvailability(availabilityData)
      } catch {
        // Availability fetch failed — don't block UI
      }
    }, [])

    // ==================== Effects ====================

    useEffect(() => {
      setCurrentPage(1)
      performSearch(debouncedFilters, 1)
    }, [debouncedFilters, performSearch])

    // ==================== Handlers ====================

    const handleFilterChange = useCallback((key: keyof SearchFilters, value: string) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }))
    }, [])

    const handleResetFilters = useCallback(() => {
      setFilters({
        keyword: '',
        author: '',
        title: '',
        category: 'All Categories',
        language: 'All Languages',
        year_from: '',
        year_to: new Date().getFullYear().toString(),
      })
      setCurrentPage(1)
    }, [])

    const handleNextPage = useCallback(() => {
      if (searchResults && currentPage < searchResults.total_pages) {
        const newPage = currentPage + 1
        setCurrentPage(newPage)
        performSearch(debouncedFilters, newPage)
      }
    }, [currentPage, searchResults, debouncedFilters, performSearch])

    const handlePrevPage = useCallback(() => {
      if (currentPage > 1) {
        const newPage = currentPage - 1
        setCurrentPage(newPage)
        performSearch(debouncedFilters, newPage)
      }
    }, [currentPage, debouncedFilters, performSearch])

    const handleSelectItem = useCallback(
      (item: CatalogItem) => {
        if (onSelectItem) {
          onSelectItem(item)
        }
      },
      [onSelectItem]
    )

    // ==================== Helpers ====================

    const getCategoryColor = (category?: string): string => {
      const fallback = CATEGORY_COLORS['default'] ?? 'bg-earth-600'
      if (!category) return fallback
      const key = category.toLowerCase().replace(/\s+/g, '-')
      return CATEGORY_COLORS[key] ?? fallback
    }

    const getAvailabilityColor = (status: string): string => {
      switch (status) {
        case 'available':
          return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
        case 'limited':
          return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
        case 'unavailable':
          return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300'
        default:
          return 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-100'
      }
    }

    const getAvailabilityLabel = (availInfo?: AvailabilityInfo): string => {
      if (!availInfo) return 'Unknown'
      if (availInfo.status === 'available') {
        return `${availInfo.available_copies} available`
      } else if (availInfo.status === 'limited') {
        return `${availInfo.available_copies} of ${availInfo.total_copies}`
      } else {
        return 'Not available'
      }
    }

    const parseAvailabilityDate = (dateString?: string): string | null => {
      if (!dateString) return null
      try {
        const date = new Date(dateString)
        // Validate the date is valid
        if (isNaN(date.getTime())) {
          return null
        }
        return date.toLocaleDateString()
      } catch {
        return null
      }
    }

    const hasActiveFilters = useMemo(() => {
      return (
        filters.keyword.trim() !== '' ||
        filters.author.trim() !== '' ||
        filters.title.trim() !== '' ||
        filters.category !== 'All Categories' ||
        filters.language !== 'All Languages' ||
        filters.year_from !== '' ||
        filters.year_to !== new Date().getFullYear().toString()
      )
    }, [filters])

    // ==================== Render ====================

    return (
      <div className="w-full space-y-6">
        {/* Search Header */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-border">
          {/* Main Search Box */}
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/60" />
              <input
                type="text"
                placeholder={t('placeholder.catalog.searchByTitleAuthor')}
                value={filters.keyword}
                onChange={(e) => handleFilterChange('keyword', e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors font-sans"
                aria-label={t('aria.catalog.searchCatalogByKeyword')}
              />
            </div>

            {/* Quick Filters */}
            {showFilters && (
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder={t('placeholder.catalog.title')}
                  value={filters.title}
                  onChange={(e) => handleFilterChange('title', e.target.value)}
                  className="flex-1 px-4 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                  aria-label={t('aria.catalog.filterByTitle')}
                />
                <input
                  type="text"
                  placeholder={t('placeholder.catalog.author')}
                  value={filters.author}
                  onChange={(e) => handleFilterChange('author', e.target.value)}
                  className="flex-1 px-4 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                  aria-label={t('aria.catalog.filterByAuthor')}
                />
              </div>
            )}

            {/* Filters Toolbar */}
            <div className="flex flex-wrap gap-2">
              {showAdvancedFilters && (
                <Button variant="primary"
                  onClick={() => setExpandedFilters(!expandedFilters)}
                  aria-expanded={expandedFilters}
                  aria-controls="catalog-advanced-filters"
                >
                  Advanced Filters
                </Button>
              )}
              {hasActiveFilters && (
                <Button variant="secondary"
                  onClick={handleResetFilters}
                  aria-label={t('aria.catalog.clearAllFilters')}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {/* Advanced Filters */}
          {expandedFilters && showAdvancedFilters && (
            <div id="catalog-advanced-filters" className="mt-6 pt-6 border-t border-lsc-border space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category Filter */}
                <div>
                  <label htmlFor="category-filter" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Category
                  </label>
                  <select
                    id="category-filter"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Language Filter */}
                <div>
                  <label htmlFor="language-filter" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Language
                  </label>
                  <select
                    id="language-filter"
                    value={filters.language}
                    onChange={(e) => handleFilterChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Year From Filter */}
                <div>
                  <label htmlFor="year-from" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Year From
                  </label>
                  <input
                    id="year-from"
                    type="number"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={filters.year_from}
                    onChange={(e) => handleFilterChange('year_from', e.target.value)}
                    placeholder={t('placeholder.catalog.1900')}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                    aria-label={t('aria.catalog.publicationYearFrom')}
                  />
                </div>

                {/* Year To Filter */}
                <div>
                  <label htmlFor="year-to" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Year To
                  </label>
                  <input
                    id="year-to"
                    type="number"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={filters.year_to}
                    onChange={(e) => handleFilterChange('year_to', e.target.value)}
                    placeholder={new Date().getFullYear().toString()}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-rose focus:ring-2 focus:ring-lsc-rose/20 transition-colors text-sm"
                    aria-label={t('aria.catalog.publicationYearTo')}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="flex gap-3 p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-900/50 rounded-lg" role="alert">
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-medium text-status-danger-800 dark:text-status-danger-300">Search Error</p>
              <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-3">
              <Loader className="w-8 h-8 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">{t(getRandomLoadingMessageKey())}</p>
            </div>
          </div>
        )}

        {/* Search Results */}
        {!loading && searchResults && searchResults.items.length > 0 && (
          <>
            {/* Results Info */}
            <div className="flex items-center justify-between px-2">
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Found <span className="font-bold text-lsc-rose">{searchResults.total}</span> result
                {searchResults.total !== 1 ? 's' : ''}
                {currentPage > 1 && ` - Page ${currentPage} of ${searchResults.total_pages}`}
              </p>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {searchResults.items.map((item) => {
                const itemAvailability = availability[item.id]
                const hasCover = item.cover_url
                const bgColor = getCategoryColor(item.category)

                return (
                  <Button variant="secondary"
                    key={item.id}
                    onClick={() => handleSelectItem(item)}
                    aria-label={`${item.title} by ${item.author}`}
                  >
                    {/* Book Cover */}
                    <div className="relative w-full aspect-[3/4] overflow-hidden bg-lsc-cream dark:bg-earth-800">
                      {hasCover ? (
                        <CatalogCover
                          coverUrl={item.cover_url ?? null}
                          alt={`Cover of ${item.title}`}
                          title={item.title}
                          size="md"
                          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div
                          className={`w-full h-full ${bgColor} flex flex-col items-center justify-center p-4`}
                          aria-hidden="true"
                        >
                          <div className="text-white/60 text-center">
                            <p className="text-xs uppercase tracking-widest font-semibold mb-2">
                              {item.category || 'Book'}
                            </p>
                            <p className="text-2xl font-serif opacity-40">Aa</p>
                          </div>
                        </div>
                      )}

                      {/* Availability Badge */}
                      {itemAvailability && (
                        <div
                          className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-semibold ${getAvailabilityColor(
                            itemAvailability.status
                          )}`}
                          role="status"
                        >
                          {itemAvailability.status === 'available'
                            ? 'Available'
                            : itemAvailability.status === 'limited'
                            ? 'Limited'
                            : 'Unavailable'}
                        </div>
                      )}
                    </div>

                    {/* Item Details */}
                    <div className="flex flex-col flex-1 p-4 gap-2">
                      {/* Title - use highlighted version if available */}
                      {item.highlight_title ? (
                        <h3
                          className="font-bold text-sm leading-tight text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors line-clamp-2"
                          title={item.title}
                          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(item.highlight_title) }}
                        />
                      ) : (
                        <h3
                          className="font-bold text-sm leading-tight text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors line-clamp-2"
                          title={item.title}
                        >
                          {item.title}
                        </h3>
                      )}

                      {/* Author */}
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={item.author || 'Unknown Author'}>{item.author || 'Unknown Author'}</p>

                      {/* Publication Year */}
                      {item.publication_year && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">Published {item.publication_year}</p>
                      )}

                      {/* Divider */}
                      <div className="flex-1" />

                      {/* Availability Info */}
                      {itemAvailability && (
                        <div className="pt-2 border-t border-lsc-border">
                          <p className="text-xs font-medium text-lsc-dark dark:text-lsc-cream">
                            {getAvailabilityLabel(itemAvailability)}
                          </p>
                          {itemAvailability.next_available_date && itemAvailability.status !== 'available' && (
                            (() => {
                              const nextDate = parseAvailabilityDate(itemAvailability.next_available_date)
                              return nextDate ? (
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">
                                  Next: {nextDate}
                                </p>
                              ) : null
                            })()
                          )}
                        </div>
                      )}

                      {/* CTA */}
                      <div className="pt-2">
                        <p className="text-xs font-bold text-lsc-rose group-hover:underline">
                          View Details
                        </p>
                      </div>
                    </div>
                  </Button>
                )
              })}
            </div>

            {/* Pagination */}
            {searchResults.total_pages > 1 && (
              <div className="flex items-center justify-between px-2 py-4">
                <Button variant="secondary"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  aria-label={t('aria.account.previousPage')}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline text-sm font-medium">Previous</span>
                </Button>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    Page <span className="font-bold">{currentPage}</span> of{' '}
                    <span className="font-bold">{searchResults.total_pages}</span>
                  </span>
                </div>

                <Button variant="secondary"
                  onClick={handleNextPage}
                  disabled={currentPage >= searchResults.total_pages}
                  aria-label={t('aria.account.nextPage')}
                >
                  <span className="hidden sm:inline text-sm font-medium">Next</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!loading && searchResults && searchResults.items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 bg-lsc-cream dark:bg-earth-800 rounded-lg border border-lsc-border">
            <Search className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" aria-hidden="true" />
            <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">No results yet - let's try again</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center max-w-sm mb-2">
              We didn't find a match, but here are some tips:
            </p>
            <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-left max-w-sm mb-6 space-y-1">
              <li>- Try fewer or different words (e.g., "garden" instead of "beginner's guide to gardening")</li>
              <li>- Check your spelling</li>
              <li>- Search by author's last name only</li>
              <li>- Clear the filters and try a broader search</li>
            </ul>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 text-center max-w-sm mb-4">
              Can't find it? Ask a librarian - we love helping track down books! Visit any service desk or call us.
            </p>
            {hasActiveFilters && (
              <Button variant="primary"
                onClick={handleResetFilters}
              >
                Clear All Filters
              </Button>
            )}
          </div>
        )}

        {/* Initial State */}
        {!loading && !searchResults && !error && (
          <div className="flex flex-col items-center justify-center py-16 px-4 bg-lsc-cream dark:bg-earth-800 rounded-lg border border-lsc-border">
            <Search className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
            <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Find something to enjoy</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center max-w-sm mb-4">
              Type anything to get started - a title, author name, topic, or even just a word
              like "mystery" or "cooking." You don't need to know the exact title.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <span className="px-3 py-1 bg-lsc-rose/10 text-lsc-rose text-xs rounded-full">Try: "summer reads"</span>
              <span className="px-3 py-1 bg-lsc-rose/10 text-lsc-rose text-xs rounded-full">Try: "gardening"</span>
              <span className="px-3 py-1 bg-lsc-rose/10 text-lsc-rose text-xs rounded-full">Try: "kids dinosaurs"</span>
            </div>
          </div>
        )}
      </div>
    )
  }
)

CatalogSearchWidget.displayName = 'CatalogSearchWidget'

export default CatalogSearchWidget
