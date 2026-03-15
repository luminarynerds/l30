import * as Sentry from "@sentry/browser"
import { useState, useEffect, useRef, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  BookOpen,
  Loader2,
  X,
  Headphones,
  Film,
  Smartphone,
  AlertTriangle,
  VolumeX,
  Trophy,
  PenTool,
  Calendar,
  GraduationCap,
  Wrench,
} from 'lucide-react'
import { type CatalogItem, type CatalogSortBy, type CatalogSortDirection } from '@/api/api'
import { getSearchSuggestions, type SearchSuggestion } from '@/api/pg-search-api'
import { unifiedSearch, getSourceLabel, type UnifiedSearchResult, type ContentFormat } from '@/api/domains/catalog/unified-search-api'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'
import { CatalogItemSkeletonList, CatalogItemSkeletonGrid } from '@/components/skeletons/CatalogItemSkeleton'
import { SEARCH_PREFS_KEY } from '@/pages/catalog/utils/catalogPageConstants'
import { useCatalogDebouncedFilters } from '@/pages/catalog/hooks/useCatalogDebouncedFilters'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import CatalogListCard from '@/pages/catalog/components/CatalogListCard'
import CatalogGridCard from '@/pages/catalog/components/CatalogGridCard'
import CatalogFilterSidebar, { MobileFilterButton } from '@/pages/catalog/components/CatalogFilterSidebar'
import CatalogViewToggle from '@/pages/catalog/components/CatalogViewToggle'
import CatalogFormatChips from './CatalogFormatChips'
import ReadingAdvisor from './ReadingAdvisor'
import CatalogShelf from './CatalogShelf'
import { itemMatchesReadingTime, itemMatchesTopic, itemMatchesAccess } from '@/pages/catalog/utils/catalogFilterData'
import { useCatalogViewMode } from '@/pages/catalog/hooks/useCatalogViewMode'
import { Bookmark, ListChecks } from 'lucide-react'

// ---------------------------------------------------------------------------
// Quiet mode discovery banner
// ---------------------------------------------------------------------------

const QUIET_BANNER_KEY = 'lsc-quiet-mode-banner-dismissed'

function QuietModeBanner({ onEnable, onDismiss }: { onEnable: () => void; onDismiss: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-xl bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700" role="status">
      <VolumeX className="w-5 h-5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
      <p className="text-sm text-lsc-dark dark:text-lsc-cream flex-1">
        Feeling overwhelmed? Try <strong className="font-semibold">Quiet Mode</strong> for a calmer experience.
      </p>
      <button
        onClick={onEnable}
        className="px-3 py-1.5 text-sm font-semibold bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex-shrink-0"
      >
        {t('catalog.banner.enable')}
      </button>
      <button
        onClick={onDismiss}
        className="p-1.5 text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream flex-shrink-0"
        aria-label={t('catalog.banner.dismiss')}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Shelf configuration for landing page
// ---------------------------------------------------------------------------

const EXPLORE_ICONS = { Smartphone, Trophy, PenTool, Calendar, GraduationCap, Wrench } as const

function ExploreIcon({ name }: { name: string }) {
  const Icon = EXPLORE_ICONS[name as keyof typeof EXPLORE_ICONS]
  if (!Icon) return null
  return <Icon className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
}

const EXPLORE_CARDS = [
  { titleKey: 'catalog.landing.ebooksAndAudiobooks', descKey: 'catalog.landing.ebooksDesc', link: '/digital', icon: 'Smartphone' },
  { titleKey: 'catalog.landing.readingPrograms', descKey: 'catalog.landing.readingProgramsDesc', link: '/programs', icon: 'Trophy' },
  { titleKey: 'catalog.landing.localAuthors', descKey: 'catalog.landing.localAuthorsDesc', link: '/local-authors', icon: 'PenTool' },
  { titleKey: 'catalog.landing.eventsAndPrograms', descKey: 'catalog.landing.eventsDesc', link: '/events', icon: 'Calendar' },
  { titleKey: 'catalog.landing.learningAndClasses', descKey: 'catalog.landing.learningDesc', link: '/classes', icon: 'GraduationCap' },
  { titleKey: 'catalog.landing.makerspace', descKey: 'catalog.landing.makerspaceDesc', link: '/makerspace', icon: 'Wrench' },
] as const

const SHELF_CONFIG = [
  { titleKey: 'catalog.shelves.quickAndGentle', itemIds: [22, 3, 21, 13] },
  { titleKey: 'catalog.shelves.storiesToGetLostIn', itemIds: [1, 2, 9, 6, 7, 8] },
  { titleKey: 'catalog.shelves.learnSomethingNew', itemIds: [24, 23, 10, 11] },
  { titleKey: 'catalog.shelves.seeYourselfHere', itemIds: [4, 5, 18, 12, 17] },
]

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SORT_OPTIONS: { value: string; labelKey: string; sortBy: CatalogSortBy; sortDirection: CatalogSortDirection }[] = [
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

// These are kept as fallback copy; actual rendering uses t() where possible.
const CATALOG_COPY = {
  loadingResults: 'Loading results...',
  clearFiltersCta: 'Clear filters',
  noFilterMatches: 'No matches for your current filters. Clear one filter or try a broader keyword.',
  noSearchMatches: 'No matches for your search. Try a broader keyword.',
  singleResult: '1 item found. Open it to view availability and details.',
  multiResultNextStep: 'Use filters or open an item for details.',
} as const

function formatResultsCount(total: number): string {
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

function getEmptyStateHeadline(activeQuery: string, hasFilters: boolean): string {
  if (activeQuery && hasFilters) {
    return `No items matched '${activeQuery}' with current filters.`
  }
  if (activeQuery) {
    return `No items matched '${activeQuery}'.`
  }
  return 'No items matched your current filters.'
}

// ---------------------------------------------------------------------------
// Unified search adapter
// ---------------------------------------------------------------------------

/** Shape returned by the adapter — a CatalogItem with an optional `source` tag. */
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
    location: r.source === 'local' ? null : null, // non-local items have no shelf location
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
    // Extra field for source badge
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
// Small shared components
// ---------------------------------------------------------------------------

interface FilterChipProps {
  label: string
  onRemove: () => void
}

function FilterChip({ label, onRemove }: FilterChipProps): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-2 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm">
      {label}
      <button
        onClick={onRemove}
        className="hover:bg-lsc-orange/20 rounded-full p-2 min-w-[32px] min-h-[32px] flex items-center justify-center -mr-1 touch-manipulation"
        aria-label={`Remove ${label} filter`}
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </span>
  )
}

function toTitleCaseLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

// ---------------------------------------------------------------------------
// CatalogPage
// ---------------------------------------------------------------------------

export default function CatalogPage(): React.ReactElement {
  const { t } = useTranslation()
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

  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [showNewArrivals, setShowNewArrivals] = useState(false)
  const [showLargePrintOnly, setShowLargePrintOnly] = useState(false)
  const [simplifiedView, setSimplifiedView] = useState(accessibilitySimplifiedView)
  const [speakingItemId, setSpeakingItemId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortBy, setSortBy] = useState<CatalogSortBy>('relevance')
  const [sortDirection, setSortDirection] = useState<CatalogSortDirection>('desc')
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
  const virtualScrollRef = useRef<HTMLDivElement>(null)

  // Filter states
  const [filters, setFilters] = useState({
    item_type: '' as string | null,
    status: '' as string | null,
    year_min: '',
    year_max: '',
    location: '',
    character: '',
    publisher: '',
    reading_time: '',
    access: '',
    topic: '',
  })

  // Determine effective settings
  const effectiveQuietMode = quietMode || noFOMO
  const effectiveSimplifiedView = simplifiedView || accessibilitySimplifiedView
  const effectiveShowImages = accessibilityShowImages !== false

  // View mode (list / grid) -- forced to list when quiet mode is on
  const { viewMode, setViewMode, isGridDisabled } = useCatalogViewMode(effectiveQuietMode)

  const { activeQuery, debouncedFilters, debouncedSearchQuery } = useCatalogDebouncedFilters(searchQuery, submittedQuery, filters)

  // Read search query and filters from URL on mount
  useEffect(() => {
    const urlQuery = searchParams.get('q')
    const urlType = searchParams.get('type') || searchParams.get('item_type')
    const urlIsNew = searchParams.get('is_new')
    if (urlType) {
      setFilters(prev => ({ ...prev, item_type: urlType }))
    }
    if (urlIsNew === 'true') {
      setShowNewArrivals(true)
    }
    if (urlQuery) {
      setSearchQuery(urlQuery)
      setSubmittedQuery(urlQuery)
    }
  }, [searchParams])

  // Load saved search preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SEARCH_PREFS_KEY)
      if (saved) {
        const prefs = JSON.parse(saved)

        if (typeof prefs !== 'object' || prefs === null) {
          localStorage.removeItem(SEARCH_PREFS_KEY)
          return
        }

        if (prefs.filters && typeof prefs.filters === 'object') {
          const validatedFilters = {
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
            announceToScreenReaderRef.current('Quiet mode toggled')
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
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // -----------------------------------------------------------------------
  // Query
  // -----------------------------------------------------------------------

  const hasActiveFilters = Object.values(filters).some(v => v) || showNewArrivals || showLargePrintOnly

  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog-unified', activeQuery, debouncedFilters, showNewArrivals, showLargePrintOnly, currentPage, preferPagination, sortBy, sortDirection],
    queryFn: async () => {
      const formats = debouncedFilters.item_type
        ? [debouncedFilters.item_type as ContentFormat]
        : undefined
      const availableOnly = debouncedFilters.status === 'available' ? true : undefined
      const limit = preferPagination ? 20 : 100
      const offset = preferPagination ? (currentPage - 1) * 20 : 0

      const response = await unifiedSearch({
        query: activeQuery || '*',
        formats,
        available_only: availableOnly,
        limit,
        offset,
      })

      const items: CatalogDisplayItem[] = response.results.map(toDisplayItem)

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

  // Post-filter items using client-side filter logic
  const filteredItems = items.filter(item => {
    if (filters.reading_time && !itemMatchesReadingTime(item.page_count, filters.reading_time)) return false
    if (filters.topic && !itemMatchesTopic(item.subjects, filters.topic)) return false
    if (filters.access && !itemMatchesAccess(
      { title: item.title, item_type: item.item_type, subjects: item.subjects, page_count: item.page_count },
      filters.access,
      items.map(i => ({ title: i.title, item_type: i.item_type }))
    )) return false
    return true
  })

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

    const timer = window.setTimeout(async () => {
      try {
        const response = await getSearchSuggestions(searchQuery.trim(), 6)
        setSuggestions(response.suggestions || [])
      } catch {
        setSuggestions([])
      }
    }, 200)

    return () => window.clearTimeout(timer)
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
      getSearchSuggestions(activeQuery.trim(), 1)
        .then(response => {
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
        .catch(() => setDidYouMean(null))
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
    setFilters({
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
    })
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
      item_type: formatType,
      status: '',
      year_min: '',
      year_max: '',
      location: '',
      character: '',
      publisher: '',
      reading_time: '',
      access: '',
      topic: '',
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
      announceToScreenReader(`Sorted by ${t(option.labelKey)}`)
    }
  }

  const handleFacetSelect = useCallback((group: string, value: string) => {
    if (group === 'item_type') {
      setFilters(prev => ({ ...prev, item_type: value || null }))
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
  }, [announceToScreenReader])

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

  // -----------------------------------------------------------------------
  // Chip removal handler
  // -----------------------------------------------------------------------

  const handleRemoveChip = (key: string, label: string) => {
    if (key === 'new') {
      setShowNewArrivals(false)
    } else if (key === 'large_print') {
      setShowLargePrintOnly(false)
    } else {
      setFilters(prev => ({ ...prev, [key]: '' }))
    }
    announceToScreenReader(`${label} filter removed`)
  }

  // -----------------------------------------------------------------------
  // Render helpers
  // -----------------------------------------------------------------------

  const renderListItems = () => {
    if (effectiveQuietMode) {
      // Quiet mode: compact stacked cards with dividers, no gap
      return (
        <div className="divide-y divide-lsc-border dark:divide-earth-700 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
          {filteredItems.map((item: CatalogDisplayItem) => (
            <CatalogListCard
              key={`${item.source}-${item.id}`}
              item={item}
              source={item.source}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => handleSpeak(text, item.id)}
              onStopSpeak={handleStopSpeak}
            />
          ))}
        </div>
      )
    }

    if (shouldVirtualize) {
      return (
        <div
          ref={virtualScrollRef}
          className="h-[600px] overflow-auto"
          role="list"
          aria-label="Catalog results"
        >
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const item = filteredItems[virtualRow.index]!
              return (
                <div
                  key={`${item.source}-${item.id}`}
                  role="listitem"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="pb-3"
                >
                  <CatalogListCard
                    item={item}
                    source={item.source}
                    simplifiedView={effectiveSimplifiedView}
                    quietMode={effectiveQuietMode}
                    showImages={effectiveShowImages}
                    isSpeaking={speakingItemId === item.id}
                    onSpeak={(text) => handleSpeak(text, item.id)}
                    onStopSpeak={handleStopSpeak}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    return (
      <div className="flex flex-col gap-3" role="list">
        {filteredItems.map((item: CatalogDisplayItem) => (
          <div key={`${item.source}-${item.id}`} role="listitem">
            <CatalogListCard
              item={item}
              source={item.source}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => handleSpeak(text, item.id)}
              onStopSpeak={handleStopSpeak}
            />
          </div>
        ))}
      </div>
    )
  }

  const renderGridItems = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]" role="list">
      {filteredItems.map((item: CatalogDisplayItem) => (
        <div key={`${item.source}-${item.id}`} role="listitem">
          <CatalogGridCard item={item} source={item.source} />
        </div>
      ))}
    </div>
  )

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

  // -----------------------------------------------------------------------
  // JSX
  // -----------------------------------------------------------------------

  return (
    <div className={clsx('bg-lsc-cream dark:bg-lsc-dark min-h-screen', focusMode && 'focus-deep-dive')}>

      <h1 className="sr-only">{t('catalog.title', 'Browse the Catalog')}</h1>

      {/* Sticky search bar */}
      <div className="sticky top-0 z-40 bg-lsc-cream dark:bg-lsc-dark px-6 py-4 border-b border-lsc-border dark:border-earth-700 shadow-sm">
        <div ref={suggestionsRef} className="max-w-[720px] mx-auto relative">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/80 dark:text-lsc-cream/90" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setShowSuggestions(true)
                setSelectedSuggestionIndex(-1)
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (selectedSuggestionIndex >= 0 && suggestions[selectedSuggestionIndex]) {
                    e.preventDefault()
                    handleSelectSuggestion(suggestions[selectedSuggestionIndex])
                  } else {
                    handleSearch(e)
                  }
                  setShowSuggestions(false)
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setSelectedSuggestionIndex(prev => Math.min(prev + 1, suggestions.length - 1))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setSelectedSuggestionIndex(prev => Math.max(prev - 1, -1))
                } else if (e.key === 'Escape') {
                  setShowSuggestions(false)
                }
              }}
              maxLength={1000}
              placeholder={t('catalog.searchPlaceholder')}
              aria-label={t('catalog.searchAriaLabel')}
              aria-autocomplete="list"
              aria-controls="catalog-suggestions"
              aria-expanded={showSuggestions && suggestions.length > 0}
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-600 dark:placeholder-earth-400 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream p-2 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                aria-label="Clear search"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className={clsx(
              'px-8 py-3 min-h-[48px] rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 dark:bg-lsc-orange dark:hover:bg-lsc-orange/80 text-white font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all disabled:opacity-50 touch-manipulation',
              reduceMotion && 'transition-none',
            )}
          >
            {isLoading ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-label={t('common.loading')} /> : t('common.search')}
          </button>
        </form>
        {showSuggestions && suggestions.length > 0 && searchQuery.trim().length >= 2 && (
          <div
            id="catalog-suggestions"
            role="listbox"
            aria-label={t('catalog.searchAriaLabel')}
            className="absolute left-0 right-0 top-full mt-1 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl shadow-lg z-50 overflow-hidden max-h-[320px] overflow-y-auto"
          >
            {suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion.title}-${suggestion.author}-${index}`}
                onClick={() => handleSelectSuggestion(suggestion)}
                className={clsx(
                  'flex items-center gap-3 w-full px-4 py-3 text-left text-sm transition-colors',
                  'hover:bg-lsc-cream dark:hover:bg-earth-700',
                  'focus:outline-none focus:bg-lsc-cream dark:focus:bg-earth-700',
                  index === selectedSuggestionIndex && 'bg-lsc-cream dark:bg-earth-700'
                )}
                role="option"
                aria-selected={index === selectedSuggestionIndex}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">{suggestion.title}</p>
                  {suggestion.suggestion_type === 'title' && suggestion.author && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate">{suggestion.author}</p>
                  )}
                  {suggestion.suggestion_type === 'author' && suggestion.book_count && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{suggestion.book_count} items</p>
                  )}
                </div>
                {suggestion.item_type && (
                  <span className="text-xs text-earth-500 dark:text-earth-400 flex-shrink-0">
                    {suggestion.item_type}
                  </span>
                )}
                {suggestion.is_available && (
                  <span className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" title="Available" />
                )}
              </button>
            ))}
          </div>
        )}
        </div>
        <div className="max-w-[720px] mx-auto text-center pt-[6px] text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mt-1">
          {t('catalog.tipPrefix')}{' '}
          <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded text-xs">/</kbd>{' '}
          {t('catalog.tipSearch')}{' '}
          <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded text-xs">f</kbd>{' '}
          {t('catalog.tipFilters')}{' '}
          <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded text-xs">q</kbd>{' '}
          {t('catalog.tipQuietMode')}
        </div>
      </div>

      {/* Screen reader live region */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isLoading
          ? CATALOG_COPY.loadingResults
          : data && (activeQuery || hasActiveFilters)
            ? getGentleResultsMessage(data.total, hasActiveFilters)
            : ''}
      </div>

      {showQuietBanner && !effectiveQuietMode && (
        <div className="max-w-[1200px] mx-auto px-6 pt-4">
          <QuietModeBanner onEnable={handleEnableQuietFromBanner} onDismiss={handleDismissQuietBanner} />
        </div>
      )}

      {/* Sidebar + Results flex layout */}
      <div className="flex max-w-[1200px] mx-auto px-6 py-6 gap-8">

        {/* Sidebar */}
        <CatalogFilterSidebar
          filters={{
            item_type: filters.item_type,
            status: filters.status,
            location: filters.location,
            character: filters.character,
            publisher: filters.publisher,
            reading_time: filters.reading_time,
            access: filters.access,
            topic: filters.topic,
          }}
          showNewArrivals={showNewArrivals}
          showLargePrintOnly={showLargePrintOnly}
          availableNowOnly={filters.status === 'available'}
          onFilterChange={handleFacetSelect}
          onToggleNewArrivals={() => setShowNewArrivals(prev => !prev)}
          onToggleLargePrint={() => setShowLargePrintOnly(prev => !prev)}
          onToggleAvailableNow={() => {
            setFilters(prev => ({ ...prev, status: prev.status === 'available' ? '' : 'available' }))
          }}
          onClearFilters={handleClearFilters}
          isDrawerOpen={isDrawerOpen}
          onDrawerClose={() => setIsDrawerOpen(false)}
        />

        {/* Results area */}
        <main className="flex-1 min-w-0" id="results-top" ref={resultsRef}>

          {/* Mobile filter button (hidden on lg+) */}
          <MobileFilterButton onClick={() => setIsDrawerOpen(true)} activeCount={activeFilterChips.length} />

          {/* Results bar: count + sort + view toggle */}
          <div className="flex justify-between items-center mb-4 gap-3 flex-wrap">
            <span className="text-sm font-bold text-lsc-dark/80 dark:text-lsc-cream/80">
              {data ? formatResultsCount(data.total) : ''}
            </span>
            <div className="flex items-center gap-[10px]">
              <select
                id="sort-select"
                value={currentSortValue}
                onChange={(e) => handleSortChange(e.target.value)}
                aria-label="Sort results by"
                className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange cursor-pointer"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
              <CatalogViewToggle viewMode={viewMode} onViewChange={setViewMode} disabled={isGridDisabled} />
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center mb-4" role="region" aria-label={t('catalog.activeFilters')}>
              {activeFilterChips.map((chip) => (
                <FilterChip
                  key={chip.key}
                  label={chip.label}
                  onRemove={() => handleRemoveChip(chip.key, chip.label)}
                />
              ))}
              <button
                onClick={handleClearFilters}
                className="text-sm text-lsc-orange hover:underline"
              >
                {t('catalog.clearAll')}
              </button>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{t('catalog.loadingItems')}</p>
              {viewMode === 'grid' ? <CatalogItemSkeletonGrid count={8} /> : <CatalogItemSkeletonList count={5} />}
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="text-center py-8" role="alert">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-500" aria-hidden="true" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                {t('catalog.unableToLoad')}
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                {t('catalog.temporaryIssue', { phone: '(555) 867-5309' })}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
              >
                {t('catalog.refreshPage')}
              </button>
            </div>
          )}

          {/* Results */}
          {!isLoading && data && filteredItems.length > 0 && (activeQuery || hasActiveFilters) && (
            <>
              {viewMode === 'list' ? renderListItems() : renderGridItems()}

              {/* Pagination + back to top */}
              <div className="mt-8 text-center space-y-5">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                  {t('catalog.results.showingOf', { showing: filteredItems.length, total: data.total })}
                </p>

                {/* Load More (non-pagination mode) */}
                {!preferPagination && filteredItems.length < data.total && (
                  <a
                    href={`/catalog?q=${encodeURIComponent(activeQuery || '')}&page=2`}
                    className="inline-block px-7 py-[11px] min-h-[44px] border-2 border-lsc-orange rounded-lg text-lsc-orange text-sm font-bold bg-lsc-white dark:bg-earth-800 hover:bg-lsc-orange/10"
                  >
                    {t('catalog.results.viewAllResults', { total: data.total })}
                  </a>
                )}

                {/* Pagination controls */}
                {preferPagination && data.pages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                      aria-label={t('common.previous')}
                    >
                      {t('common.previous')}
                    </button>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      {t('catalog.pageOf', { current: currentPage, total: data.pages })}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(data.pages, p + 1))}
                      disabled={currentPage === data.pages}
                      className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                      aria-label={t('common.next')}
                    >
                      {t('common.next')}
                    </button>
                  </div>
                )}

                <div className="pt-3 border-t border-dashed border-lsc-border dark:border-earth-700">
                  <a
                    href="#results-top"
                    className="inline-block text-[13px] font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors"
                  >
                    &uarr; {t('catalog.results.backToTop')}
                  </a>
                </div>
              </div>
            </>
          )}

          {/* Empty state: search / filters active but no results */}
          {data && filteredItems.length === 0 && (activeQuery || hasActiveFilters) && (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
              <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="mb-4 text-lg">{getEmptyStateHeadline(activeQuery, hasActiveFilters)}</p>

              {activeQuery && (
                <p className="text-sm mb-4">
                  {t('catalog.tryDifferentSearch')}
                </p>
              )}

              {didYouMean && (
                <p className="text-sm mb-4">
                  {t('catalog.results.didYouMean')}{' '}
                  <button
                    onClick={() => {
                      setSearchQuery(didYouMean)
                      setSubmittedQuery(didYouMean)
                      setDidYouMean(null)
                      setCurrentPage(1)
                    }}
                    className="text-lsc-orange font-semibold hover:underline"
                  >
                    &ldquo;{didYouMean}&rdquo;
                  </button>
                  ?
                </p>
              )}

              <button
                onClick={handleClearFilters}
                className="mb-6 px-4 py-2 text-lsc-orange hover:bg-lsc-orange/10 rounded-lg transition-colors"
              >
                {CATALOG_COPY.clearFiltersCta}
              </button>

              <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                <p className="text-sm mb-4 font-medium">{t('catalog.results.exploreByType')}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  {[
                    { type: 'book', icon: <BookOpen className="w-4 h-4" aria-hidden="true" /> },
                    { type: 'audiobook', icon: <Headphones className="w-4 h-4" aria-hidden="true" /> },
                    { type: 'ebook', icon: <Smartphone className="w-4 h-4" aria-hidden="true" /> },
                    { type: 'dvd', icon: <Film className="w-4 h-4" aria-hidden="true" /> },
                  ].map(({ type, icon }) => (
                    <button
                      key={type}
                      onClick={() => handleBrowseFormat(type)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-orange/30 hover:border-lsc-orange hover:bg-lsc-orange/10 text-lsc-dark dark:text-lsc-cream transition-colors"
                    >
                      {icon}
                      <span>{FORMAT_LABELS[type]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Landing state: no query, no filters */}
          {!activeQuery && !hasActiveFilters && !isLoading && (
            <div>
              <CatalogFormatChips
                activeFormat={filters.item_type}
                onSelect={(format) => handleBrowseFormat(format)}
              />
              <ReadingAdvisor />
              {data && filteredItems.length > 0 && (
                <div className="mt-2">
                  {SHELF_CONFIG.map((shelf) => {
                    const shelfItems = shelf.itemIds
                      .map(id => filteredItems.find(i => i.id === id))
                      .filter((i): i is CatalogDisplayItem => !!i)
                    return (
                      <CatalogShelf
                        key={shelf.titleKey}
                        title={t(shelf.titleKey)}
                        items={shelfItems}
                        quietMode={effectiveQuietMode}
                      />
                    )
                  })}
                </div>
              )}
              {!effectiveQuietMode && (
                <div className="mt-8 mb-8">
                  <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">{t('catalog.landing.moreToExplore')}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {EXPLORE_CARDS.map(card => (
                      <Link
                        key={card.link}
                        to={card.link}
                        className="flex items-start gap-3 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/50 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                      >
                        <ExploreIcon name={card.icon} />
                        <div>
                          <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">{t(card.titleKey)}</h3>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">{t(card.descKey)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {/* Curated reading lists */}
              {readingLists && readingLists.length > 0 && !effectiveQuietMode && (
                <div className="mt-8 mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                      <ListChecks className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                      {t('catalog.landing.curatedLists') || 'Curated Lists'}
                    </h2>
                    <Link
                      to="/reading-lists"
                      className="text-xs font-medium text-lsc-orange hover:underline"
                    >
                      {t('catalog.landing.viewAllLists') || 'View all lists'}
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(readingLists as Array<{ id: number; name: string; description?: string; item_count?: number; creator?: { name: string } }>).map((list) => (
                      <Link
                        key={list.id}
                        to={`/reading-lists/${list.id}`}
                        className="flex items-start gap-3 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/50 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                      >
                        <Bookmark className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream truncate">{list.name}</h3>
                          {list.description && (
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5 line-clamp-2">{list.description}</p>
                          )}
                          <p className="text-xs text-earth-500 dark:text-earth-400 mt-1">
                            {list.item_count || 0} {t('catalog.landing.items') || 'items'}
                            {list.creator?.name && ` · ${list.creator.name}`}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {data && filteredItems.length > 0 && (
                <div className="mt-8 pt-6 border-t border-lsc-border dark:border-earth-700">
                  <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                    {t('catalog.landing.everythingAvailable')}
                  </h2>
                  {viewMode === 'list' ? renderListItems() : renderGridItems()}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
