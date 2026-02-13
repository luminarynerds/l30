import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { Search, ChevronLeft, ChevronRight, AlertCircle, Loader } from 'lucide-react'
import { fetchApi } from '@/lib/api-client'
import { getRandomLoadingMessage } from '@/constants/brandMessages'

// ==================== Types ====================

interface CatalogItem {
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
  fiction: 'bg-[#4A6fa5]',
  'non-fiction': 'bg-[#C67C48]',
  science: 'bg-[#2C241B]',
  history: 'bg-[#C67C48]',
  biography: 'bg-[#8B7355]',
  mystery: 'bg-[#5D4E6D]',
  romance: 'bg-[#C67C8C]',
  children: 'bg-[#4A90A4]',
  'young-adult': 'bg-[#7D5A99]',
  reference: 'bg-[#6B7B8C]',
  default: 'bg-[#6B7B8C]',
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
     * Perform search request
     */
    const performSearch = useCallback(async (filtersToUse: SearchFilters, page: number) => {
      try {
        setLoading(true)
        setError(null)

        // Build query parameters
        const params = new URLSearchParams()

        if (filtersToUse.keyword.trim()) {
          params.append('q', filtersToUse.keyword.trim())
        }
        if (filtersToUse.title.trim()) {
          params.append('title', filtersToUse.title.trim())
        }
        if (filtersToUse.author.trim()) {
          params.append('author', filtersToUse.author.trim())
        }
        if (filtersToUse.category && filtersToUse.category !== 'All Categories') {
          params.append('category', filtersToUse.category)
        }
        if (filtersToUse.language && filtersToUse.language !== 'All Languages') {
          params.append('language', filtersToUse.language)
        }
        if (filtersToUse.year_from) {
          params.append('year_from', filtersToUse.year_from)
        }
        if (filtersToUse.year_to) {
          params.append('year_to', filtersToUse.year_to)
        }

        params.append('page', page.toString())
        params.append('page_size', pageSize.toString())

        const response = await fetchApi<SearchResponse>(
          `/api/v1/catalog/search?${params.toString()}`
        )

        // Validate response structure
        if (!response || typeof response !== 'object') {
          throw new Error('Invalid search response format')
        }

        setSearchResults(response)

        // Fetch availability for all items - validate items array exists
        if (Array.isArray(response.items) && response.items.length > 0) {
          await fetchAvailability(response.items)
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to search catalog'
        setError(message)
        setSearchResults(null)
      } finally {
        setLoading(false)
      }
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
        const availabilityData: Record<string, AvailabilityInfo> = {}

        // Fetch availability for each item
        const promises = items.map((item) =>
          fetchApi<AvailabilityInfo>(`/api/v1/catalog/availability?item_id=${item.id}`)
            .then((data) => {
              availabilityData[item.id] = data
            })
            .catch((err) => {
              // Log error instead of silently failing
              console.warn(`Failed to fetch availability for item ${item.id}:`, err)
              // Set a default unavailable state if fetch fails
              availabilityData[item.id] = {
                item_id: item.id,
                total_copies: 0,
                available_copies: 0,
                on_loan: 0,
                status: 'unavailable',
              }
            })
        )

        await Promise.all(promises)
        setAvailability(availabilityData)
      } catch (err: unknown) {
        // Log error for debugging - don't block UI if availability fails
        console.error('Failed to fetch availability batch:', err)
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
      if (!category) return CATEGORY_COLORS.default
      const key = category.toLowerCase().replace(/\s+/g, '-')
      return CATEGORY_COLORS[key] || CATEGORY_COLORS.default
    }

    const getAvailabilityColor = (status: string): string => {
      switch (status) {
        case 'available':
          return 'bg-green-100 text-green-800'
        case 'limited':
          return 'bg-amber-100 text-amber-800'
        case 'unavailable':
          return 'bg-red-100 text-red-800'
        default:
          return 'bg-earth-100 text-earth-800'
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
          console.warn(`Invalid date string: ${dateString}`)
          return null
        }
        return date.toLocaleDateString()
      } catch {
        console.warn(`Failed to parse date: ${dateString}`)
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
        <div className="bg-white rounded-lg shadow-sm p-6 border border-lsc-border">
          {/* Main Search Box */}
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50" />
              <input
                type="text"
                placeholder="Search by keyword..."
                value={filters.keyword}
                onChange={(e) => handleFilterChange('keyword', e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors font-sans"
                aria-label="Search catalog by keyword"
              />
            </div>

            {/* Quick Filters */}
            {showFilters && (
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Title..."
                  value={filters.title}
                  onChange={(e) => handleFilterChange('title', e.target.value)}
                  className="flex-1 px-4 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
                  aria-label="Filter by title"
                />
                <input
                  type="text"
                  placeholder="Author..."
                  value={filters.author}
                  onChange={(e) => handleFilterChange('author', e.target.value)}
                  className="flex-1 px-4 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
                  aria-label="Filter by author"
                />
              </div>
            )}

            {/* Filters Toolbar */}
            <div className="flex flex-wrap gap-2">
              {showAdvancedFilters && (
                <button
                  onClick={() => setExpandedFilters(!expandedFilters)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    expandedFilters
                      ? 'bg-lsc-orange text-white'
                      : 'bg-lsc-cream border border-lsc-border text-lsc-dark hover:bg-lsc-border/50'
                  }`}
                  aria-expanded={expandedFilters}
                >
                  Advanced Filters
                </button>
              )}
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-lsc-cream border border-lsc-border text-lsc-dark hover:bg-lsc-border/50 transition-colors"
                  aria-label="Clear all filters"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Advanced Filters */}
          {expandedFilters && showAdvancedFilters && (
            <div className="mt-6 pt-6 border-t border-lsc-border space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category Filter */}
                <div>
                  <label htmlFor="category-filter" className="block text-sm font-medium text-lsc-dark mb-2">
                    Category
                  </label>
                  <select
                    id="category-filter"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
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
                  <label htmlFor="language-filter" className="block text-sm font-medium text-lsc-dark mb-2">
                    Language
                  </label>
                  <select
                    id="language-filter"
                    value={filters.language}
                    onChange={(e) => handleFilterChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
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
                  <label htmlFor="year-from" className="block text-sm font-medium text-lsc-dark mb-2">
                    Year From
                  </label>
                  <input
                    id="year-from"
                    type="number"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={filters.year_from}
                    onChange={(e) => handleFilterChange('year_from', e.target.value)}
                    placeholder="1900"
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
                    aria-label="Publication year from"
                  />
                </div>

                {/* Year To Filter */}
                <div>
                  <label htmlFor="year-to" className="block text-sm font-medium text-lsc-dark mb-2">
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
                    className="w-full px-3 py-2 border border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors text-sm"
                    aria-label="Publication year to"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="flex gap-3 p-4 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">Search Error</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-3">
              <Loader className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
              <p className="text-lsc-dark/70 font-medium">{getRandomLoadingMessage()}</p>
            </div>
          </div>
        )}

        {/* Search Results */}
        {!loading && searchResults && searchResults.items.length > 0 && (
          <>
            {/* Results Info */}
            <div className="flex items-center justify-between px-2">
              <p className="text-sm font-medium text-lsc-dark">
                Found <span className="font-bold text-lsc-orange">{searchResults.total}</span> result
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
                  <button
                    key={item.id}
                    onClick={() => handleSelectItem(item)}
                    className="group relative flex flex-col h-full text-left transition-all duration-300 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 rounded-lg overflow-hidden bg-white border border-lsc-border hover:border-lsc-orange"
                    aria-label={`${item.title} by ${item.author}`}
                  >
                    {/* Book Cover */}
                    <div className="relative w-full aspect-[3/4] overflow-hidden bg-lsc-cream">
                      {hasCover ? (
                        <img
                          src={item.cover_url}
                          alt={`Cover of ${item.title}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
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
                      {/* Title */}
                      <h3 className="font-bold text-sm leading-tight text-lsc-dark group-hover:text-lsc-orange transition-colors line-clamp-2">
                        {item.title}
                      </h3>

                      {/* Author */}
                      <p className="text-xs text-lsc-dark/70 truncate">{item.author || 'Unknown Author'}</p>

                      {/* Publication Year */}
                      {item.publication_year && (
                        <p className="text-xs text-lsc-dark/60">Published {item.publication_year}</p>
                      )}

                      {/* Divider */}
                      <div className="flex-1" />

                      {/* Availability Info */}
                      {itemAvailability && (
                        <div className="pt-2 border-t border-lsc-border">
                          <p className="text-xs font-medium text-lsc-dark">
                            {getAvailabilityLabel(itemAvailability)}
                          </p>
                          {itemAvailability.next_available_date && itemAvailability.status !== 'available' && (
                            (() => {
                              const nextDate = parseAvailabilityDate(itemAvailability.next_available_date)
                              return nextDate ? (
                                <p className="text-xs text-lsc-dark/60 mt-1">
                                  Next: {nextDate}
                                </p>
                              ) : null
                            })()
                          )}
                        </div>
                      )}

                      {/* CTA */}
                      <div className="pt-2">
                        <p className="text-xs font-bold text-lsc-orange group-hover:underline">
                          View Details
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Pagination */}
            {searchResults.total_pages > 1 && (
              <div className="flex items-center justify-between px-2 py-4">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-cream border border-lsc-border text-lsc-dark hover:bg-lsc-border disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px]"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm font-medium">Previous</span>
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-lsc-dark">
                    Page <span className="font-bold">{currentPage}</span> of{' '}
                    <span className="font-bold">{searchResults.total_pages}</span>
                  </span>
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= searchResults.total_pages}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-cream border border-lsc-border text-lsc-dark hover:bg-lsc-border disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px]"
                  aria-label="Next page"
                >
                  <span className="hidden sm:inline text-sm font-medium">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!loading && searchResults && searchResults.items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 bg-lsc-cream rounded-lg border border-lsc-border">
            <Search className="w-12 h-12 text-lsc-dark/30 mb-4" />
            <p className="text-lg font-semibold text-lsc-dark mb-2">No Results Found</p>
            <p className="text-sm text-lsc-dark/70 text-center max-w-sm mb-6">
              Try adjusting your search criteria or clearing some filters to find what you're looking for.
            </p>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="px-6 py-2 rounded-lg bg-lsc-orange text-white font-medium hover:bg-[#8B4A1F] transition-colors"
              >
                Clear All Filters
              </button>
            )}
          </div>
        )}

        {/* Initial State */}
        {!loading && !searchResults && !error && (
          <div className="flex flex-col items-center justify-center py-16 px-4 bg-lsc-cream rounded-lg border border-lsc-border">
            <Search className="w-12 h-12 text-lsc-dark/30 mb-4" />
            <p className="text-lg font-semibold text-lsc-dark mb-2">Start Your Search</p>
            <p className="text-sm text-lsc-dark/70 text-center max-w-sm">
              Enter keywords, author name, or title to search our catalog.
            </p>
          </div>
        )}
      </div>
    )
  }
)

CatalogSearchWidget.displayName = 'CatalogSearchWidget'

export default CatalogSearchWidget
