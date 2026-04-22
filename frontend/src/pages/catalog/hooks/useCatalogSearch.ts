/* eslint-disable react-hooks/exhaustive-deps */
import * as Sentry from "@sentry/browser"
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type CatalogItem, type CatalogSortBy, type CatalogSortDirection } from '@/api/api'
import { getSearchSuggestions, type SearchSuggestion } from '@/api/pg-search-api'
import { unifiedSearch, type UnifiedSearchResult, type ContentFormat, type ContentSource } from '@/api/domains/catalog/unified-search-api'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { SEARCH_PREFS_KEY } from '@/pages/catalog/utils/catalogPageConstants'
import { useCatalogDebouncedFilters } from '@/pages/catalog/hooks/useCatalogDebouncedFilters'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import { useCatalogViewMode } from '@/pages/catalog/hooks/useCatalogViewMode'
import { itemMatchesReadingTime, itemMatchesTopic, itemMatchesAccess } from '@/pages/catalog/utils/catalogFilterData'
import { clean } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const QUIET_BANNER_KEY = 'lsc-quiet-mode-banner-dismissed'

export const SORT_OPTIONS: { value: string; labelKey: string; sortBy: CatalogSortBy; sortDirection: CatalogSortDirection }[] = [
  { value: 'relevance', labelKey: 'catalog.sort.relevance', sortBy: 'relevance', sortDirection: 'desc' },
  { value: 'title-asc', labelKey: 'catalog.sort.titleAZ', sortBy: 'title', sortDirection: 'asc' },
  { value: 'title-desc', labelKey: 'catalog.sort.titleZA', sortBy: 'title', sortDirection: 'desc' },
  { value: 'author-asc', labelKey: 'catalog.sort.authorAZ', sortBy: 'author', sortDirection: 'asc' },
  { value: 'author-desc', labelKey: 'catalog.sort.authorZA', sortBy: 'author', sortDirection: 'desc' },
  { value: 'year-desc', labelKey: 'catalog.sort.yearNewest', sortBy: 'year', sortDirection: 'desc' },
  { value: 'year-asc', labelKey: 'catalog.sort.yearOldest', sortBy: 'year', sortDirection: 'asc' },
]

/** Human-friendly labels for facet groups (used in screen reader announcements) */
const FACET_GROUP_LABELS: Record<string, string> = {
  item_type: 'Format',
  status: 'Availability',
  location: 'Branch',
  character: 'Character',
  publisher: 'Publisher',
}

// ---------------------------------------------------------------------------
// Copy & helpers
// ---------------------------------------------------------------------------

const CATALOG_COPY = {
  loadingResults: 'Loading results...',
  clearFiltersCta: 'Clear filters',
  noFilterMatches: 'No matches for your current filters. Clear one filter or try a broader keyword.',
  noSearchMatches: 'No matches for your search. Try a broader keyword.',
  singleResult: '1 item found. Open it to view availability and details.',
  multiResultNextStep: 'Use filters or open an item for details.',
} as const

export function formatResultsCount(total: number): string {
  return `${total} ${total === 1 ? 'item' : 'items'} found`
}

function getGentleResultsMessage(total: number, hasFilters: boolean): string {
  if (total === 0) {
    return hasFilters ? CATALOG_COPY.noFilterMatches : CATALOG_COPY.noSearchMatches
  }
  if (total === 1) {
    return CATALOG_COPY.singleResult
  }
  return `${formatResultsCount(total)}. ${CATALOG_COPY.multiResultNextStep}`
}

export function toTitleCaseLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

// ---------------------------------------------------------------------------
// Unified search adapter
// ---------------------------------------------------------------------------

/** Shape returned by the adapter \u2014 a CatalogItem with an optional \`source\` tag. */
export type CatalogDisplayItem = CatalogItem & { source?: string }

/** Convert a UnifiedSearchResult into the CatalogItem shape consumed by card components. */
function toDisplayItem(r: UnifiedSearchResult): CatalogDisplayItem {
  return {
    id: Number(r.source_id) || 0,
    title: r.title,
    author: r.author,
    item_type: r.format as CatalogItem['item_type'],
    status: r.is_available ? 'available' : 'checked_out',
    isbn: r.isbn,
    publisher: r.publisher,
    publication_year: r.publication_year,
    description: r.description,
    subjects: r.subjects?.join(', ') || null,
    cover_url: r.cover_url,
    page_count: null,
    location: r.source === 'local' ? null : null,
    barcode: null,
    created_at: '',
    is_large_print: false,
    images: [],
    series_name: null,
    series_number: null,
    call_number: null,
    dewey_decimal: null,
    total_checkouts: 0,
    director: null,
    actors: null,
    runtime_minutes: null,
    media_format: null,
    content_rating: null,
    disc_count: null,
    studio: null,
    artist: null,
    track_count: null,
    music_genre: null,
    platform: null,
    player_count: null,
    game_genre: null,
    brand: null,
    model_number: null,
    dimensions: null,
    material: null,
    kit_contents: null,
    source: r.source,
  }
}

// ---------------------------------------------------------------------------
// Text-to-Speech
// ---------------------------------------------------------------------------

function speakText(text: string, onEnd?: () => void): SpeechSynthesisUtterance | null {
  if (!('speechSynthesis' in window)) return null
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 0.9
  utterance.pitch = 1
  if (onEnd) utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
  return utterance
}

function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

// ---------------------------------------------------------------------------
// Filters type
// ---------------------------------------------------------------------------

export interface CatalogFilters {
  item_type: string | null
  status: string | null
  year_min: string
  year_max: string
  location: string
  character: string
  publisher: string
  reading_time: string
  access: string
  topic: string
}

const EMPTY_FILTERS: CatalogFilters = {
  item_type: '',
  status: '',
  year_min: '',
  year_max: '',
  location: '',
  character: '',
  publisher: '',
  reading_time: '',
  access: '',
  topic: '',
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useCatalogSearch() {
  const {
    quietMode,
    focusMode,
    simplifiedView: accessibilitySimplifiedView,
    reduceMotion,
    showImages: accessibilityShowImages,
    preferPagination,
    noFOMO,
    announceToScreenReader,
    updateSetting: updateA11ySetting,
  } = useUnifiedAccessibility()

  const [searchParams, setSearchParams] = useSearchParams()
  // Read URL params directly from window.location to avoid stale searchParams
  // when React Router's v7_startTransition wraps navigation in a transition
  const initialParams = useRef(new URLSearchParams(window.location.search))
  const isInitialMount = useRef(true)
  const [searchQuery, setSearchQuery] = useState(() => initialParams.current.get('q') || '')
  const [submittedQuery, setSubmittedQuery] = useState(() => initialParams.current.get('q') || '')
  const [showNewArrivals, setShowNewArrivals] = useState(() => initialParams.current.get('is_new') === 'true')
  const [showLargePrintOnly, setShowLargePrintOnly] = useState(false)
  const [simplifiedView, setSimplifiedView] = useState(accessibilitySimplifiedView)
  const [speakingItemId, setSpeakingItemId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortBy, setSortBy] = useState<CatalogSortBy>(() => {
    const urlSort = initialParams.current.get('sort')
    return urlSort && ['relevance', 'title', 'author', 'year'].includes(urlSort) ? urlSort as CatalogSortBy : 'relevance'
  })
  const [sortDirection, setSortDirection] = useState<CatalogSortDirection>(() => {
    const urlDir = initialParams.current.get('sort_dir')
    return urlDir === 'asc' || urlDir === 'desc' ? urlDir : 'desc'
  })
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1)
  const [didYouMean, setDidYouMean] = useState<string | null>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const [showQuietBanner, setShowQuietBanner] = useState(() => {
    try { return !localStorage.getItem(QUIET_BANNER_KEY) } catch { return true }
  })

  const searchInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const virtualScrollRef = useRef<HTMLElement>(null)

  // Filter states — initialized from window.location to avoid stale searchParams race
  const [filters, setFilters] = useState<CatalogFilters>(() => {
    const urlType = initialParams.current.get('type') || initialParams.current.get('item_type')
    const urlStatus = initialParams.current.get('status')
    return {
      ...EMPTY_FILTERS,
      item_type: urlType || '',
      status: urlStatus && (urlStatus === 'available' || urlStatus === 'all') ? urlStatus : '',
    }
  })

  // Determine effective settings
  const effectiveQuietMode = quietMode || noFOMO
  const effectiveSimplifiedView = simplifiedView || accessibilitySimplifiedView
  const effectiveShowImages = accessibilityShowImages !== false

  // View mode (list / grid) -- forced to list when quiet mode is on
  const { viewMode, setViewMode, isGridDisabled } = useCatalogViewMode(effectiveQuietMode)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { activeQuery, debouncedFilters, debouncedSearchQuery } = useCatalogDebouncedFilters(searchQuery, submittedQuery, filters as any)

  // URL params for year filters (not common enough to warrant useState initializers)
  useEffect(() => {
    const urlYearMin = initialParams.current.get('year_min')
    const urlYearMax = initialParams.current.get('year_max')
    if (urlYearMin) {
      const parsed = parseInt(urlYearMin, 10)
      if (!isNaN(parsed)) setFilters(prev => ({ ...prev, year_min: String(parsed) }))
    }
    if (urlYearMax) {
      const parsed = parseInt(urlYearMax, 10)
      if (!isNaN(parsed)) setFilters(prev => ({ ...prev, year_max: String(parsed) }))
    }
     
     
     
  }, [])

  // Sync type filter from URL when searchParams change (back/forward navigation)
  useEffect(() => {
    if (isInitialMount.current) return
    const urlType = searchParams.get('type') || searchParams.get('item_type')
    if (urlType && urlType !== filters.item_type) {
      setFilters(prev => ({ ...prev, item_type: urlType }))
    }
     
  }, [searchParams])

  // Load saved search preferences (skip if URL has explicit filters)
  useEffect(() => {
    const p = initialParams.current
    const hasUrlFilters = p.get('type') || p.get('item_type') || p.get('q') || p.get('is_new') || p.get('status') || p.get('year_min') || p.get('year_max') || p.get('sort') || p.get('sort_dir')
    if (hasUrlFilters) return

    try {
      const saved = localStorage.getItem(SEARCH_PREFS_KEY)
      if (saved) {
        const prefs = JSON.parse(saved)

        if (typeof prefs !== 'object' || prefs === null) {
          localStorage.removeItem(SEARCH_PREFS_KEY)
          return
        }

        if (prefs.filters && typeof prefs.filters === 'object') {
          const validatedFilters: CatalogFilters = {
            item_type: typeof prefs.filters.item_type === 'string' ? prefs.filters.item_type : '',
            status: typeof prefs.filters.status === 'string' ? prefs.filters.status : '',
            year_min: typeof prefs.filters.year_min === 'string' ? prefs.filters.year_min : '',
            year_max: typeof prefs.filters.year_max === 'string' ? prefs.filters.year_max : '',
            location: typeof prefs.filters.location === 'string' ? prefs.filters.location.slice(0, 50) : '',
            character: typeof prefs.filters.character === 'string' ? prefs.filters.character.slice(0, 100) : '',
            publisher: typeof prefs.filters.publisher === 'string' ? prefs.filters.publisher.slice(0, 100) : '',
            reading_time: typeof prefs.filters.reading_time === 'string' ? prefs.filters.reading_time : '',
            access: typeof prefs.filters.access === 'string' ? prefs.filters.access : '',
            topic: typeof prefs.filters.topic === 'string' ? prefs.filters.topic : '',
          }
          setFilters(validatedFilters)
        }

        if (typeof prefs.showNewArrivals === 'boolean') {
          setShowNewArrivals(prefs.showNewArrivals)
        }
        if (typeof prefs.showLargePrintOnly === 'boolean') {
          setShowLargePrintOnly(prefs.showLargePrintOnly)
        }
        if (typeof prefs.simplifiedView === 'boolean') {
          setSimplifiedView(prefs.simplifiedView)
        }
        if (typeof prefs.sortBy === 'string' && ['relevance', 'title', 'author', 'year'].includes(prefs.sortBy)) {
          setSortBy(prefs.sortBy as CatalogSortBy)
        }
        if (typeof prefs.sortDirection === 'string' && ['asc', 'desc'].includes(prefs.sortDirection)) {
          setSortDirection(prefs.sortDirection as CatalogSortDirection)
        }
      }
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
      localStorage.removeItem(SEARCH_PREFS_KEY)
    }
  }, [])

  // Save search preferences when they change
  useEffect(() => {
    try {
      localStorage.setItem(SEARCH_PREFS_KEY, JSON.stringify({
        filters,
        simplifiedView,
        showNewArrivals,
        showLargePrintOnly,
        sortBy,
        sortDirection,
      }))
    } catch {
      // Ignore errors saving preferences
    }
  }, [filters, simplifiedView, showNewArrivals, showLargePrintOnly, sortBy, sortDirection])

  // Sync filters to URL so filtered searches are bookmarkable/shareable
  useEffect(() => {
    // Skip the first render to avoid overwriting URL params before they are read
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    const params = new URLSearchParams()
    if (searchQuery) params.set('q', searchQuery)
    if (debouncedFilters.item_type) params.set('type', debouncedFilters.item_type)
    if (debouncedFilters.status && debouncedFilters.status !== 'all') params.set('status', debouncedFilters.status)
    if (debouncedFilters.year_min) params.set('year_min', debouncedFilters.year_min)
    if (debouncedFilters.year_max) params.set('year_max', debouncedFilters.year_max)
    if (showNewArrivals) params.set('is_new', 'true')
    if (sortBy !== 'relevance') params.set('sort', sortBy)
    if (sortDirection !== 'desc') params.set('sort_dir', sortDirection)

    setSearchParams(params, { replace: true })
     
  }, [searchQuery, debouncedFilters, showNewArrivals, sortBy, sortDirection])

  // -----------------------------------------------------------------------
  // Keyboard shortcuts
  // -----------------------------------------------------------------------

  const simplifiedViewRef = useRef(simplifiedView)
  const announceToScreenReaderRef = useRef(announceToScreenReader)
  const isDrawerOpenRef = useRef(isDrawerOpen)

  useEffect(() => { simplifiedViewRef.current = simplifiedView }, [simplifiedView])
  useEffect(() => { announceToScreenReaderRef.current = announceToScreenReader }, [announceToScreenReader])
  useEffect(() => { isDrawerOpenRef.current = isDrawerOpen }, [isDrawerOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target
      if (
        target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target instanceof HTMLSelectElement
        || (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }

      switch (e.key) {
        case '/':
          e.preventDefault()
          searchInputRef.current?.focus()
          announceToScreenReaderRef.current('Search field focused')
          break
        case 'f':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            if (window.innerWidth <= 1024) {
              setIsDrawerOpen(prev => !prev)
            } else {
              document.querySelector('[aria-label="Filters"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            announceToScreenReaderRef.current('Filters focused')
          }
          break
        case 'q':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            updateA11ySetting('quietMode', !quietMode)
            announceToScreenReaderRef.current(quietMode ? 'Quiet mode off' : 'Quiet mode on')
          }
          break
        case 'Escape':
          if (isDrawerOpenRef.current) {
            setIsDrawerOpen(false)
            announceToScreenReaderRef.current('Filters hidden')
          }
          stopSpeaking()
          setSpeakingItemId(null)
          break
        case 's':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            setSimplifiedView(prev => !prev)
            announceToScreenReaderRef.current(simplifiedViewRef.current ? 'Full view enabled' : 'Simplified view enabled')
          }
          break
        case '?': {
          e.preventDefault()
          const helpBtn = document.querySelector('[aria-label*="Keyboard shortcuts"]') as HTMLButtonElement
          helpBtn?.click()
          break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
   
  }, [quietMode, searchInputRef])

  // -----------------------------------------------------------------------
  // Query
  // -----------------------------------------------------------------------

  const hasActiveFilters = Object.values(filters).some(v => v) || showNewArrivals || showLargePrintOnly

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['catalog-unified', activeQuery, debouncedFilters, showNewArrivals, showLargePrintOnly, currentPage, preferPagination, sortBy, sortDirection],
    queryFn: async () => {
      const isIndieFilter = debouncedFilters.item_type === 'indie_ebook'
      const isNonBookFilter = debouncedFilters.item_type === 'non-book'
      const NON_BOOK_FORMATS: ContentFormat[] = ['ebook', 'audiobook', 'dvd', 'bluray', 'cd', 'magazine', 'video_streaming', 'music']
      const formats = isIndieFilter
        ? ['ebook' as ContentFormat]
        : isNonBookFilter
          ? NON_BOOK_FORMATS
          : debouncedFilters.item_type
            ? [debouncedFilters.item_type as ContentFormat]
            : undefined
      const sources = isIndieFilter ? ['indie' as ContentSource] : undefined
      const availableOnly = debouncedFilters.status === 'available' ? true : undefined
      const limit = preferPagination ? 20 : 100
      const offset = preferPagination ? (currentPage - 1) * 20 : 0

      const yearMin = debouncedFilters.year_min ? parseInt(debouncedFilters.year_min) : undefined
      const yearMax = debouncedFilters.year_max ? parseInt(debouncedFilters.year_max) : undefined

      const response = await unifiedSearch(clean({
        query: activeQuery || '*',
        formats,
        sources,
        available_only: availableOnly,
        year_min: yearMin && !isNaN(yearMin) ? yearMin : undefined,
        year_max: yearMax && !isNaN(yearMax) ? yearMax : undefined,
        limit,
        offset,
        sort_by: sortBy,
        sort_direction: sortDirection,
      }))

      const items: CatalogDisplayItem[] = response.results.map(toDisplayItem)

      // Defensive check: ensure all items have valid IDs
      if (process.env.NODE_ENV !== 'production') {
        items.forEach((item, index) => {
          if (!item.id || item.id <= 0) {
            console.warn(
              `[Catalog Data Guard] Invalid item ID at index ${index}: ${item.id}. Item: ${item.title}`
            )
          }
        })
      }

      return {
        items,
        total: response.total_results,
        page: preferPagination ? currentPage : 1,
        per_page: limit,
        pages: Math.ceil(response.total_results / limit),
        facets: undefined as undefined,
        source_counts: response.source_counts,
      }
    },
    enabled: true,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
  })

  // Curated shelves for landing page
  const { data: curatedShelves } = useQuery({
    queryKey: ["curated-shelves"],
    queryFn: async () => {
      const res = await fetch("/api/v1/curated-shelves")
      if (!res.ok) return []
      return res.json()
    },
    staleTime: 300_000,
  })

  // Curated reading lists for landing page
  const { data: readingLists } = useQuery({
    queryKey: ['public-reading-lists'],
    queryFn: async () => {
      const res = await fetch('/api/v1/reading-lists/public?sort=alphabetical&per_page=10')
      if (!res.ok) return []
      const json = await res.json()
      return json.data || json.lists || []
    },
    staleTime: 300_000,
  })

  // -----------------------------------------------------------------------
  // Virtualizer
  // -----------------------------------------------------------------------

   
  const items: CatalogDisplayItem[] = data?.items ?? []

  // Post-filter items using client-side filter logic (memoized to avoid recomputing on every render)
  const filteredItems = useMemo(() => {
    if (!items.length) return []
    return items.filter(item => {
      if (filters.reading_time && !itemMatchesReadingTime(item.page_count, filters.reading_time)) return false
      if (filters.topic && !itemMatchesTopic(item.subjects, filters.topic)) return false
      if (filters.access && !itemMatchesAccess(
        { title: item.title, item_type: item.item_type, subjects: item.subjects, page_count: item.page_count },
        filters.access,
        items.map(i => ({ title: i.title, item_type: i.item_type }))
      )) return false
      return true
    })
  }, [items, filters.reading_time, filters.topic, filters.access])

  const shouldVirtualize = !preferPagination && filteredItems.length > 20 && viewMode === 'list'
  const ITEM_HEIGHT = 160

  const virtualizer = useVirtualizer({
    count: filteredItems.length,
    getScrollElement: () => virtualScrollRef.current,
    estimateSize: useCallback(() => ITEM_HEIGHT, []),
    overscan: 5,
  })

  // Announce results to screen reader
  useEffect(() => {
    if (data && (activeQuery || hasActiveFilters)) {
      const message = getGentleResultsMessage(data.total, hasActiveFilters)
      announceToScreenReader(message)
    }
  }, [data, activeQuery, hasActiveFilters, announceToScreenReader])

  // Fetch autocomplete suggestions as user types
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([])
      return
    }

    const abortController = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await getSearchSuggestions(searchQuery.trim(), 6)
        if (!abortController.signal.aborted) {
          setSuggestions(response.suggestions || [])
        }
      } catch {
        if (!abortController.signal.aborted) {
          setSuggestions([])
        }
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      abortController.abort()
    }
  }, [searchQuery])

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Fetch "did you mean" when results are empty
  useEffect(() => {
    if (data && data.total === 0 && activeQuery && activeQuery.trim().length >= 2) {
      let cancelled = false
      getSearchSuggestions(activeQuery.trim(), 1)
        .then(response => {
          if (cancelled) return
          if (response.suggestions && response.suggestions.length > 0) {
            const suggestion = response.suggestions[0]!
            const sugTitle = suggestion.title
            if (sugTitle && sugTitle.toLowerCase() !== activeQuery.toLowerCase()) {
              setDidYouMean(sugTitle)
            } else {
              setDidYouMean(null)
            }
          } else {
            setDidYouMean(null)
          }
        })
        .catch(() => { if (!cancelled) setDidYouMean(null) })
      return () => { cancelled = true }
    } else {
      setDidYouMean(null)
    }
  }, [data, activeQuery])

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  const handleSelectSuggestion = (suggestion: SearchSuggestion) => {
    const term = suggestion.title || ''
    setSearchQuery(term)
    setSubmittedQuery(term)
    setShowSuggestions(false)
    setSuggestions([])
    setSelectedSuggestionIndex(-1)
    setCurrentPage(1)
  }

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    setShowSuggestions(false)
    setSuggestions([])
    setCurrentPage(1)
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
    }, 100)
  }

  const handleClearFilters = () => {
    setFilters({ ...EMPTY_FILTERS })
    setShowNewArrivals(false)
    setShowLargePrintOnly(false)
    setCurrentPage(1)
    announceToScreenReader('All filters cleared')
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setSubmittedQuery('')
    setCurrentPage(1)
    searchInputRef.current?.focus()
    announceToScreenReader('Search cleared')
  }

  useEffect(() => {
    setSubmittedQuery(debouncedSearchQuery)
  }, [debouncedSearchQuery])

  const handleBrowseFormat = (formatType: string) => {
    setSearchQuery('')
    setSubmittedQuery('')
    setFilters({
      ...EMPTY_FILTERS,
      item_type: formatType,
    })
    setShowNewArrivals(false)
    setCurrentPage(1)
    announceToScreenReader(`Browsing ${FORMAT_LABELS[formatType] || formatType} collection`)
  }

  const handleSpeak = (text: string, itemId: number) => {
    setSpeakingItemId(itemId)
    speakText(text, () => setSpeakingItemId(null))
  }

  const handleStopSpeak = () => {
    stopSpeaking()
    setSpeakingItemId(null)
  }

  const handleSortChange = (value: string) => {
    const option = SORT_OPTIONS.find(opt => opt.value === value)
    if (option) {
      setSortBy(option.sortBy)
      setSortDirection(option.sortDirection)
      setCurrentPage(1)
    }
  }

  const handleFacetSelect = useCallback((group: string, value: string) => {
    if (group === 'item_type') {
      setFilters(prev => ({ ...prev, item_type: value || null }))
      // Smart sort: default to Title A-Z when browsing a format without a search query
      if (value && !submittedQuery && sortBy === 'relevance') {
        setSortBy('title')
        setSortDirection('asc')
      }
      // Reset to relevance when clearing format filter with an active search
      if (!value && submittedQuery && sortBy === 'title') {
        setSortBy('relevance')
        setSortDirection('desc')
      }
    } else if (group === 'status') {
      setFilters(prev => ({ ...prev, status: value || null }))
    } else if (group === 'location') {
      setFilters(prev => ({ ...prev, location: value }))
    } else if (group === 'character') {
      setFilters(prev => ({ ...prev, character: value }))
    } else if (group === 'publisher') {
      setFilters(prev => ({ ...prev, publisher: value }))
    } else if (group === 'reading_time') {
      setFilters(prev => ({ ...prev, reading_time: value }))
    } else if (group === 'access') {
      setFilters(prev => ({ ...prev, access: value }))
    } else if (group === 'topic') {
      setFilters(prev => ({ ...prev, topic: value }))
    }
    setCurrentPage(1)
    announceToScreenReader(
      value
        ? `Filtered by ${FACET_GROUP_LABELS[group] || group}: ${value}`
        : `${FACET_GROUP_LABELS[group] || group} filter removed`,
    )
  }, [announceToScreenReader, submittedQuery, sortBy])

  const handleRemoveChip = (key: string, label: string) => {
    if (key === 'new') {
      setShowNewArrivals(false)
    } else if (key === 'large_print') {
      setShowLargePrintOnly(false)
    } else {
      setFilters(prev => ({ ...prev, [key]: '' }))
    }
    setCurrentPage(1)
    announceToScreenReader(`${label} filter removed`)
  }

  const handleEnableQuietFromBanner = () => {
    updateA11ySetting('quietMode', true)
    setShowQuietBanner(false)
    localStorage.setItem(QUIET_BANNER_KEY, 'true')
    announceToScreenReader('Quiet mode enabled')
  }

  const handleDismissQuietBanner = () => {
    setShowQuietBanner(false)
    localStorage.setItem(QUIET_BANNER_KEY, 'true')
  }

  const handleDidYouMeanClick = (term: string) => {
    setSearchQuery(term)
    setSubmittedQuery(term)
    setDidYouMean(null)
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // -----------------------------------------------------------------------
  // Derived
  // -----------------------------------------------------------------------

  const currentSortValue = SORT_OPTIONS.find(
    opt => opt.sortBy === sortBy && opt.sortDirection === sortDirection,
  )?.value || 'relevance'

  // Active filter chips
  const activeFilterChips: { key: string; label: string }[] = []
  if (filters.item_type) {
    activeFilterChips.push({ key: 'item_type', label: `Format: ${FORMAT_LABELS[filters.item_type] || toTitleCaseLabel(filters.item_type)}` })
  }
  if (filters.status) {
    activeFilterChips.push({ key: 'status', label: `Availability: ${filters.status === 'available' ? 'Available Now' : toTitleCaseLabel(filters.status)}` })
  }
  if (filters.year_min) {
    activeFilterChips.push({ key: 'year_min', label: `Year From: ${filters.year_min}` })
  }
  if (filters.year_max) {
    activeFilterChips.push({ key: 'year_max', label: `Year To: ${filters.year_max}` })
  }
  if (filters.location) {
    activeFilterChips.push({ key: 'location', label: `Location: ${filters.location}` })
  }
  if (filters.character) {
    activeFilterChips.push({ key: 'character', label: `Character: ${filters.character}` })
  }
  if (filters.publisher) {
    activeFilterChips.push({ key: 'publisher', label: `Publisher: ${filters.publisher}` })
  }
  if (filters.reading_time) {
    activeFilterChips.push({ key: 'reading_time', label: `Reading Time: ${toTitleCaseLabel(filters.reading_time)}` })
  }
  if (filters.access) {
    activeFilterChips.push({ key: 'access', label: `Access: ${toTitleCaseLabel(filters.access)}` })
  }
  if (filters.topic) {
    activeFilterChips.push({ key: 'topic', label: `Topic: ${toTitleCaseLabel(filters.topic)}` })
  }
  if (showNewArrivals) {
    activeFilterChips.push({ key: 'new', label: 'New Arrivals' })
  }
  if (showLargePrintOnly) {
    activeFilterChips.push({ key: 'large_print', label: 'Large Print' })
  }

  return {
    // Accessibility settings
    focusMode,
    effectiveQuietMode,
    effectiveSimplifiedView,
    effectiveShowImages,
    reduceMotion,
    preferPagination,

    // Search state
    searchQuery,
    setSearchQuery,
    activeQuery,
    suggestions,
    showSuggestions,
    setShowSuggestions,
    selectedSuggestionIndex,
    setSelectedSuggestionIndex,
    didYouMean,

    // Refs
    searchInputRef,
    resultsRef,
    virtualScrollRef,
    suggestionsRef,

    // Filter state
    filters,
    showNewArrivals,
    setShowNewArrivals,
    showLargePrintOnly,
    setShowLargePrintOnly,
    hasActiveFilters,
    activeFilterChips,
    isDrawerOpen,
    setIsDrawerOpen,

    // Sort state
    currentSortValue,
    sortBy,
    sortDirection,

    // View mode
    viewMode,
    setViewMode,
    isGridDisabled,

    // Query results
    data,
    isLoading,
    error: error as Error | null,
    refetch,
    filteredItems,
    readingLists: readingLists as Array<{ id: number; name: string; description?: string; item_count?: number; creator?: { name: string } }> | undefined,
    curatedShelves: curatedShelves as Array<{ id: number; title: string; items: Array<{ id: number; title: string; author: string | null; item_type: string; status: string; cover_url: string | null; page_count: number | null }> }> | undefined,

    // Virtualizer
    shouldVirtualize,
    virtualizer,

    // Speaking state
    speakingItemId,

    // Banner
    showQuietBanner,

    // Pagination
    currentPage,

    // Handlers
    handleSearch,
    handleClearSearch,
    handleSelectSuggestion,
    handleClearFilters,
    handleBrowseFormat,
    handleSpeak,
    handleStopSpeak,
    handleSortChange,
    handleFacetSelect,
    handleRemoveChip,
    handleEnableQuietFromBanner,
    handleDismissQuietBanner,
    handleDidYouMeanClick,
    handlePageChange,
  }
}
