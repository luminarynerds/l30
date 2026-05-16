/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/exhaustive-deps */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type CatalogSortBy, type CatalogSortDirection } from '@/api/api'
import { unifiedSearch, fetchCatalogFacets, EMPTY_FACETS, type ContentFormat, type ContentSource } from '@/api/domains/catalog/unified-search-api'
import { type SearchSuggestion } from '@/api/pg-search-api'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { useTranslation } from '@/i18n/I18nContext'
import { SEARCH_PREFS_KEY } from '@/pages/catalog/utils/catalogPageConstants'
import { useCatalogDebouncedFilters } from '@/pages/catalog/hooks/useCatalogDebouncedFilters'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import { useCatalogViewMode } from '@/pages/catalog/hooks/useCatalogViewMode'
import { itemMatchesReadingTime, itemMatchesTopic, itemMatchesAccess } from '@/pages/catalog/utils/catalogFilterData'
import { clean } from '@/lib/utils'
import { FACET_GROUP_LABELS, QUIET_BANNER_KEY, SORT_OPTIONS } from '@/pages/catalog/utils/catalogSearchConstants'
import { getGentleResultsMessage } from '@/pages/catalog/utils/catalogSearchCopy'
import { toDisplayItem, type CatalogDisplayItem } from '@/pages/catalog/utils/catalogDisplayItem'
import { speakText, stopSpeaking } from '@/pages/catalog/utils/catalogTextToSpeech'
import { buildActiveFilterChips, EMPTY_FILTERS, type CatalogFilters } from '@/pages/catalog/utils/catalogFilters'
import { useCatalogKeyboardShortcuts } from '@/pages/catalog/hooks/useCatalogKeyboardShortcuts'
import { useCatalogSuggestions } from '@/pages/catalog/hooks/useCatalogSuggestions'
import { useCatalogLandingData } from '@/pages/catalog/hooks/useCatalogLandingData'

// Re-export the public API consumed by other modules.
export { QUIET_BANNER_KEY, SORT_OPTIONS } from '@/pages/catalog/utils/catalogSearchConstants'
export { formatResultsCount, toTitleCaseLabel } from '@/pages/catalog/utils/catalogSearchCopy'
export type { CatalogDisplayItem } from '@/pages/catalog/utils/catalogDisplayItem'
export type { CatalogFilters } from '@/pages/catalog/utils/catalogFilters'

const ITEM_HEIGHT = 160
const NON_BOOK_FORMATS: ContentFormat[] = ['ebook', 'audiobook', 'dvd', 'bluray', 'cd', 'magazine', 'video_streaming', 'music']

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
  const { t } = useTranslation()

  const [searchParams, setSearchParams] = useSearchParams()
  // Read URL params directly from window.location to avoid stale searchParams
  // when React Router's v7_startTransition wraps navigation in a transition
  const initialParams = useRef(new URLSearchParams(window.location.search))
  const isInitialMount = useRef(true)

  const initialSubject = initialParams.current.get('subject') || ''
  const [searchQuery, setSearchQuery] = useState(() => initialSubject || initialParams.current.get('q') || '')
  const [submittedQuery, setSubmittedQuery] = useState(() => initialSubject || initialParams.current.get('q') || '')
  const [subjectFilter, _setSubjectFilter] = useState(initialSubject)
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
    const rawSubjectFacets = initialParams.current.getAll('subject_facets')
    const subject_facets = rawSubjectFacets
      .filter((s) => typeof s === 'string' && s.length > 0)
      .slice(0, 20)
    const rawAuthorFacets = initialParams.current.getAll('author_facets')
    const author_facets = rawAuthorFacets
      .filter((s) => typeof s === 'string' && s.length > 0)
      .slice(0, 20)
    const rawSeriesFacets = initialParams.current.getAll('series_facets')
    const series_facets = rawSeriesFacets
      .filter((s) => typeof s === 'string' && s.length > 0)
      .slice(0, 20)
    return {
      ...EMPTY_FILTERS,
      item_type: urlType || '',
      status: urlStatus && (urlStatus === 'available' || urlStatus === 'all') ? urlStatus : '',
      subject_facets,
      author_facets,
      series_facets,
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

  // -----------------------------------------------------------------------
  // URL <-> state sync
  // -----------------------------------------------------------------------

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
    const urlMinLexile = initialParams.current.get("min_lexile")
    if (urlMinLexile) {
      const parsed = parseInt(urlMinLexile, 10)
      if (!isNaN(parsed)) setFilters(prev => ({ ...prev, min_lexile: parsed }))
    }
    const urlMaxLexile = initialParams.current.get("max_lexile")
    if (urlMaxLexile) {
      const parsed = parseInt(urlMaxLexile, 10)
      if (!isNaN(parsed)) setFilters(prev => ({ ...prev, max_lexile: parsed }))
    }
    const urlLanguage = initialParams.current.get('language')
    if (urlLanguage) {
      // Single-select string round-trip; backend accepts a list but the
      // sidebar today picks one at a time (matches item_type behavior).
      setFilters(prev => ({ ...prev, language: urlLanguage.slice(0, 10) }))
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
    const hasUrlFilters = p.get('type') || p.get('item_type') || p.get('q') || p.get('is_new') || p.get('status') || p.get('year_min') || p.get('year_max') || p.get('sort') || p.get('sort_dir') || p.get('min_lexile') || p.get('max_lexile') || p.get('language') || p.getAll('subject_facets').length > 0 || p.getAll('author_facets').length > 0 || p.getAll('series_facets').length > 0
    if (hasUrlFilters) return

    try {
      const saved = localStorage.getItem(SEARCH_PREFS_KEY)
      if (!saved) return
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
          language: typeof prefs.filters.language === 'string' ? prefs.filters.language.slice(0, 10) : '',
          min_lexile: typeof prefs.filters.min_lexile === 'number' ? prefs.filters.min_lexile : null,
          max_lexile: typeof prefs.filters.max_lexile === 'number' ? prefs.filters.max_lexile : null,
          subject_facets: Array.isArray(prefs.filters.subject_facets)
            ? prefs.filters.subject_facets
                .filter((s: unknown): s is string => typeof s === 'string' && s.length > 0)
                .slice(0, 20)
            : [],
          author_facets: Array.isArray(prefs.filters.author_facets)
            ? prefs.filters.author_facets
                .filter((s: unknown): s is string => typeof s === 'string' && s.length > 0)
                .slice(0, 20)
            : [],
          series_facets: Array.isArray(prefs.filters.series_facets)
            ? prefs.filters.series_facets
                .filter((s: unknown): s is string => typeof s === 'string' && s.length > 0)
                .slice(0, 20)
            : [],
        }
        setFilters(validatedFilters)
      }

      if (typeof prefs.showNewArrivals === 'boolean') setShowNewArrivals(prefs.showNewArrivals)
      if (typeof prefs.showLargePrintOnly === 'boolean') setShowLargePrintOnly(prefs.showLargePrintOnly)
      if (typeof prefs.simplifiedView === 'boolean') setSimplifiedView(prefs.simplifiedView)
      if (typeof prefs.sortBy === 'string' && ['relevance', 'title', 'author', 'year'].includes(prefs.sortBy)) {
        setSortBy(prefs.sortBy as CatalogSortBy)
      }
      if (typeof prefs.sortDirection === 'string' && ['asc', 'desc'].includes(prefs.sortDirection)) {
        setSortDirection(prefs.sortDirection as CatalogSortDirection)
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
    if (subjectFilter) params.set('subject', subjectFilter)
    else if (searchQuery) params.set('q', searchQuery)
    if (debouncedFilters.item_type) params.set('type', debouncedFilters.item_type)
    if (debouncedFilters.status && debouncedFilters.status !== 'all') params.set('status', debouncedFilters.status)
    if (debouncedFilters.year_min) params.set('year_min', debouncedFilters.year_min)
    if (debouncedFilters.year_max) params.set('year_max', debouncedFilters.year_max)
    if (showNewArrivals) params.set('is_new', 'true')
    if (debouncedFilters.min_lexile != null) params.set('min_lexile', String(debouncedFilters.min_lexile))
    if (debouncedFilters.max_lexile != null) params.set('max_lexile', String(debouncedFilters.max_lexile))
    if (debouncedFilters.language) params.set('language', debouncedFilters.language)
    if (sortBy !== 'relevance') params.set('sort', sortBy)
    if (sortDirection !== 'desc') params.set('sort_dir', sortDirection)
    for (const v of debouncedFilters.subject_facets ?? []) {
      params.append('subject_facets', v)
    }
    for (const v of debouncedFilters.author_facets ?? []) {
      params.append('author_facets', v)
    }
    for (const v of debouncedFilters.series_facets ?? []) {
      params.append('series_facets', v)
    }

    setSearchParams(params, { replace: true })
  }, [searchQuery, subjectFilter, debouncedFilters, showNewArrivals, sortBy, sortDirection])

  // -----------------------------------------------------------------------
  // Keyboard shortcuts
  // -----------------------------------------------------------------------

  useCatalogKeyboardShortcuts({
    searchInputRef,
    isDrawerOpen,
    setIsDrawerOpen,
    simplifiedView,
    setSimplifiedView,
    setSpeakingItemId,
    quietMode,
    updateA11ySetting,
    announceToScreenReader,
    reduceMotion,
  })

  // -----------------------------------------------------------------------
  // Query
  // -----------------------------------------------------------------------

  const hasActiveFilters = Object.values(filters).some(v => v) || showNewArrivals || showLargePrintOnly

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['catalog-unified', activeQuery, debouncedFilters, showNewArrivals, showLargePrintOnly, currentPage, preferPagination, sortBy, sortDirection, [...(debouncedFilters.subject_facets ?? [])].sort(), [...(debouncedFilters.author_facets ?? [])].sort(), [...(debouncedFilters.series_facets ?? [])].sort()],
    queryFn: async () => {
      const isIndieFilter = debouncedFilters.item_type === 'indie_ebook'
      const isNonBookFilter = debouncedFilters.item_type === 'non-book'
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

      const searchInput = clean({
        query: subjectFilter || activeQuery || '*',
        formats,
        sources,
        available_only: availableOnly,
        year_min: yearMin && !isNaN(yearMin) ? yearMin : undefined,
        year_max: yearMax && !isNaN(yearMax) ? yearMax : undefined,
        limit,
        offset,
        sort_by: sortBy,
        sort_direction: sortDirection,
        min_lexile: debouncedFilters.min_lexile ?? undefined,
        max_lexile: debouncedFilters.max_lexile ?? undefined,
        language: debouncedFilters.language ? [debouncedFilters.language] : undefined,
        subject_facets: (debouncedFilters.subject_facets ?? []).length > 0
          ? debouncedFilters.subject_facets
          : undefined,
        author_facets: (debouncedFilters.author_facets ?? []).length > 0
          ? debouncedFilters.author_facets
          : undefined,
        series_facets: (debouncedFilters.series_facets ?? []).length > 0
          ? debouncedFilters.series_facets
          : undefined,
      })

      // Run the main search and the facets fetch in parallel. /search/unified
      // does not emit facets; the sidebar (subjects, item_type, status, …)
      // requires a separate /catalog/search?include_facets=true call. We use
      // Promise.all so we don't add user-visible latency, and we swallow
      // facets-fetch errors so a 500 on facets never blanks the result list.
      const [response, facets] = await Promise.all([
        unifiedSearch(searchInput),
        fetchCatalogFacets(searchInput).catch(() => EMPTY_FACETS),
      ])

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
        facets,
        source_counts: response.source_counts,
        query_was_all_stopwords: response.query_was_all_stopwords ?? false,
      }
    },
    enabled: true,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
  })

  const { curatedShelves, readingLists } = useCatalogLandingData()

  // -----------------------------------------------------------------------
  // Suggestions / Did-you-mean
  // -----------------------------------------------------------------------

  const {
    suggestions,
    showSuggestions,
    setShowSuggestions,
    selectedSuggestionIndex,
    setSelectedSuggestionIndex,
    didYouMean,
    setDidYouMean,
    suggestionsRef,
    resetSuggestions,
  } = useCatalogSuggestions({
    searchQuery,
    activeQuery,
    totalResults: data?.total,
  })

  // -----------------------------------------------------------------------
  // Virtualizer & post-filter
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

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  const handleSelectSuggestion = (suggestion: SearchSuggestion) => {
    const term = suggestion.title || ''
    setSearchQuery(term)
    setSubmittedQuery(term)
    resetSuggestions()
    setCurrentPage(1)
  }

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    resetSuggestions()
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
    announceToScreenReader(t('catalog.filterAnnouncements.allCleared'))
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setSubmittedQuery('')
    setCurrentPage(1)
    searchInputRef.current?.focus()
    announceToScreenReader(t('catalog.filterAnnouncements.searchCleared'))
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
    announceToScreenReader(t('catalog.filterAnnouncements.browsing', { format: FORMAT_LABELS[formatType] || formatType }))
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
    } else if (group === 'location' || group === 'character' || group === 'publisher'
      || group === 'reading_time' || group === 'access' || group === 'topic'
      || group === 'language') {
      setFilters(prev => ({ ...prev, [group]: value }))
    }
    setCurrentPage(1)
    announceToScreenReader(
      value
        ? t('catalog.filterAnnouncements.filtered', { group: FACET_GROUP_LABELS[group] || group, value })
        : t('catalog.filterAnnouncements.facetRemoved', { group: FACET_GROUP_LABELS[group] || group }),
    )
  }, [announceToScreenReader, submittedQuery, sortBy, t])

  const handleRemoveChip = (key: string, label: string) => {
    if (key.startsWith('subject_facets:')) {
      const target = key.slice('subject_facets:'.length)
      setFilters(prev => ({
        ...prev,
        subject_facets: (prev.subject_facets ?? []).filter(v => v !== target),
      }))
      setCurrentPage(1)
      announceToScreenReader(t('catalog.filterAnnouncements.removed', { label }))
      return
    }
    if (key.startsWith('author_facets:')) {
      const target = key.slice('author_facets:'.length)
      setFilters(prev => ({
        ...prev,
        author_facets: (prev.author_facets ?? []).filter(v => v !== target),
      }))
      setCurrentPage(1)
      announceToScreenReader(t('catalog.filterAnnouncements.removed', { label }))
      return
    }
    if (key.startsWith('series_facets:')) {
      const target = key.slice('series_facets:'.length)
      setFilters(prev => ({
        ...prev,
        series_facets: (prev.series_facets ?? []).filter(v => v !== target),
      }))
      setCurrentPage(1)
      announceToScreenReader(t('catalog.filterAnnouncements.removed', { label }))
      return
    }
    if (key === 'new') {
      setShowNewArrivals(false)
    } else if (key === 'large_print') {
      setShowLargePrintOnly(false)
    } else if (key === 'min_lexile' || key === 'max_lexile') {
      setFilters(prev => ({ ...prev, [key]: null }))
    } else {
      setFilters(prev => ({ ...prev, [key]: '' }))
    }
    setCurrentPage(1)
    announceToScreenReader(t('catalog.filterAnnouncements.removed', { label }))
  }

  const handleLexileChange = ({ min, max }: { min: number | null; max: number | null }) => {
    setFilters(prev => ({ ...prev, min_lexile: min, max_lexile: max }))
    setCurrentPage(1)
  }

  const onSubjectFacetsChange = useCallback(
    (next: string[]) =>
      setFilters(prev => ({ ...prev, subject_facets: next.slice(0, 20) })),
    [],
  )

  const onAuthorFacetsChange = useCallback(
    (next: string[]) =>
      setFilters(prev => ({ ...prev, author_facets: next.slice(0, 20) })),
    [],
  )

  const onSeriesFacetsChange = useCallback(
    (next: string[]) =>
      setFilters(prev => ({ ...prev, series_facets: next.slice(0, 20) })),
    [],
  )

  const handleEnableQuietFromBanner = () => {
    updateA11ySetting('quietMode', true)
    setShowQuietBanner(false)
    localStorage.setItem(QUIET_BANNER_KEY, 'true')
    announceToScreenReader(t('catalog.filterAnnouncements.quietModeEnabled'))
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

  const activeFilterChips = buildActiveFilterChips(filters, showNewArrivals, showLargePrintOnly)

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
    readingLists,
    curatedShelves,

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
    handleLexileChange,
    onSubjectFacetsChange,
    onAuthorFacetsChange,
    onSeriesFacetsChange,
    handleEnableQuietFromBanner,
    handleDismissQuietBanner,
    handleDidYouMeanClick,
    handlePageChange,
  }
}
