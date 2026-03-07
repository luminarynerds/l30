/**
 * HeaderSearch Component
 *
 * Global search entrypoint that supports both patron catalog search and
 * advanced staff search across patrons, items, purchase orders, and events.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowLeft, Clock, Mic, MicOff, Trash2, Sparkles, BookOpen, User, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '../i18n/I18nContext'
import { useAuth } from '../contexts/AuthContext'
import { getAccessToken } from '../utils/tokenStore'
import { searchPatrons } from '@/api/staff-api'
import { searchCatalog } from '../api/catalog-api'
import { getPurchaseOrders } from '../api/acquisition-po-api'
import { getEvents } from '@/api/events-api'
import { getSearchSuggestions, type SearchSuggestion } from '../api/pg-search-api'
import {
  type StaffSearchEntityType,
  type StaffSearchResult,
  buildDidYouMean,
  rankStaffSearchResults,
} from './header-search/staff-search-utils'

interface HeaderSearchProps {
  className?: string
}

const RECENT_SEARCHES_KEY = 'lsc_recent_searches'
const MAX_RECENT_SEARCHES = 8

function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

function saveRecentSearch(query: string): void {
  try {
    const searches = getRecentSearches()
    const filtered = searches.filter((s) => s.toLowerCase() !== query.toLowerCase())
    const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage errors
  }
}

function removeRecentSearch(query: string): string[] {
  try {
    const searches = getRecentSearches()
    const updated = searches.filter((s) => s !== query)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
    return updated
  } catch {
    return []
  }
}

function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // Ignore storage errors
  }
}

const checkSpeechSupport = (): boolean => {
  if (typeof window === 'undefined') return false
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition)
}

const typeLabels: Record<StaffSearchEntityType, string> = {
  patron: 'Patron',
  item: 'Item',
  order: 'Order',
  event: 'Event',
}

const typeFilters: Array<{ value: 'all' | StaffSearchEntityType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'patron', label: 'Patrons' },
  { value: 'item', label: 'Items' },
  { value: 'order', label: 'Orders' },
  { value: 'event', label: 'Events' },
]

export default function HeaderSearch({ className }: HeaderSearchProps): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isStaffUser = Boolean(user && ['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role))
  const [isExpanded, setIsExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState<string[]>(getRecentSearches)
  const [isListening, setIsListening] = useState(false)
  const [searchScope, setSearchScope] = useState<'catalog' | 'site' | 'staff'>('catalog')
  const [staffResults, setStaffResults] = useState<StaffSearchResult[]>([])
  const [isStaffSearching, setIsStaffSearching] = useState(false)
  const [staffFilter, setStaffFilter] = useState<'all' | StaffSearchEntityType>('all')
  const [catalogSuggestions, setCatalogSuggestions] = useState<SearchSuggestion[]>([])
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false)
  const [catalogFacetFilter, setCatalogFacetFilter] = useState<string | null>(null)
  const speechSupported = checkSpeechSupport()
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  useEffect(() => {
    if (isExpanded) {
      const timer = setTimeout(() => {
        setRecentSearches(getRecentSearches())
        inputRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isExpanded])

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return
      }

      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        setIsExpanded(true)
      }

      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false)
      }
    }

    document.addEventListener('keydown', handleGlobalKeyDown)
    return () => document.removeEventListener('keydown', handleGlobalKeyDown)
  }, [isExpanded])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (!query) {
          setIsExpanded(false)
        }
      }
    }

    if (isExpanded && window.innerWidth >= 1024) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isExpanded, query])

  useEffect(() => {
    if (isExpanded) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [isExpanded])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  const runStaffSearch = useCallback(async (searchQuery: string) => {
    const token = getAccessToken()
    if (!token || !isStaffUser || searchQuery.trim().length < 2) {
      setStaffResults([])
      return
    }

    setIsStaffSearching(true)

    try {
      const [patronsResult, itemsResult, ordersResult, eventsResult] = await Promise.allSettled([
        searchPatrons(token, searchQuery, 1),
        searchCatalog({ query: searchQuery, page: 1, per_page: 25 }),
        getPurchaseOrders({ page: 1, per_page: 100 }),
        getEvents({ search: searchQuery, page: 1, per_page: 50, upcoming: false }),
      ])

      const patrons = patronsResult.status === 'fulfilled' ? patronsResult.value : { patrons: [], total: 0, page: 1, per_page: 20 }
      const items = itemsResult.status === 'fulfilled' ? itemsResult.value : { items: [], total: 0, page: 1, per_page: 25, pages: 0 }
      const orders = ordersResult.status === 'fulfilled' ? ordersResult.value : { items: [], total: 0, page: 1, per_page: 100 }
      const events = eventsResult.status === 'fulfilled' ? eventsResult.value : { data: [], pagination: { page: 1, per_page: 50, total: 0, total_pages: 0, has_next: false, has_previous: false } }

      const patronResults: StaffSearchResult[] = patrons.patrons.map((patron) => ({
        id: `patron-${patron.id}`,
        type: 'patron',
        title: `${patron.first_name} ${patron.last_name}`,
        subtitle: `${patron.library_card ?? 'No card'} • ${patron.email}`,
        route: '/staff/patrons',
        searchableText: `${patron.email} ${patron.phone ?? ''} ${patron.library_card ?? ''}`,
      }))

      const itemResults: StaffSearchResult[] = items.items.map((item) => ({
        id: `item-${item.id}`,
        type: 'item',
        title: item.title,
        subtitle: `${item.author ?? 'Unknown author'} • ${item.barcode ?? item.isbn ?? 'No barcode/ISBN'}`,
        route: '/catalog',
        searchableText: `${item.isbn ?? ''} ${item.barcode ?? ''} ${item.publisher ?? ''}`,
      }))

      const filteredOrders = orders.items.filter((order) => {
        const haystack = `${order.po_number} ${order.vendor_name ?? ''} ${order.fund_name ?? ''} ${order.status}`.toLowerCase()
        return haystack.includes(searchQuery.toLowerCase())
      })

      const orderResults: StaffSearchResult[] = filteredOrders.map((order) => ({
        id: `order-${order.id}`,
        type: 'order',
        title: order.po_number,
        subtitle: `${order.vendor_name ?? 'Unknown vendor'} • ${order.status}`,
        route: '/staff/acquisition',
        searchableText: `${order.fund_name ?? ''} ${order.total_amount}`,
      }))

      const eventResults: StaffSearchResult[] = events.data.map((event) => ({
        id: `event-${event.id}`,
        type: 'event',
        title: event.title,
        subtitle: `${event.category ?? 'General'} • ${event.location ?? (event.is_virtual ? 'Virtual' : 'TBD')}`,
        route: '/staff/admin/events',
        searchableText: `${event.description ?? ''} ${event.tags?.join(' ') ?? ''}`,
      }))

      const ranked = rankStaffSearchResults(searchQuery, [
        ...patronResults,
        ...itemResults,
        ...orderResults,
        ...eventResults,
      ])
      setStaffResults(ranked)
    } catch {
      setStaffResults([])
    } finally {
      setIsStaffSearching(false)
    }
  }, [isStaffUser])

  useEffect(() => {
    if (searchScope !== 'staff') return

    const timer = window.setTimeout(() => {
      runStaffSearch(query)
    }, 250)

    return () => window.clearTimeout(timer)
  }, [query, searchScope, runStaffSearch])

  // Fetch catalog search suggestions (trigram similarity) as user types
  useEffect(() => {
    if (searchScope !== 'catalog' || query.trim().length < 2) {
      setCatalogSuggestions([])
      return
    }

    setIsFetchingSuggestions(true)
    const timer = window.setTimeout(async () => {
      try {
        const response = await getSearchSuggestions(query.trim(), 8)
        setCatalogSuggestions(response.suggestions)
      } catch {
        setCatalogSuggestions([])
      } finally {
        setIsFetchingSuggestions(false)
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      setIsFetchingSuggestions(false)
    }
  }, [query, searchScope])

  const filteredStaffResults = useMemo(() => {
    if (staffFilter === 'all') return staffResults
    return staffResults.filter((result) => result.type === staffFilter)
  }, [staffFilter, staffResults])

  const didYouMean = useMemo(() => buildDidYouMean(query, filteredStaffResults), [query, filteredStaffResults])

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault()
    if (!query.trim()) return

    saveRecentSearch(query.trim())

    if (searchScope === 'staff' && isStaffUser) {
      if (filteredStaffResults[0]) {
        navigate(filteredStaffResults[0].route)
      }
    } else if (searchScope === 'site') {
      const params = new URLSearchParams({ q: query.trim() })
      navigate(`/search?${params.toString()}`)
    } else {
      const params = new URLSearchParams({ q: query.trim() })
      if (catalogFacetFilter) params.set('item_type', catalogFacetFilter)
      navigate(`/catalog?${params.toString()}`)
    }

    setQuery('')
    setCatalogSuggestions([])
    setCatalogFacetFilter(null)
    setIsExpanded(false)
  }, [query, searchScope, isStaffUser, filteredStaffResults, navigate, catalogFacetFilter])

  const handleRecentSearchClick = useCallback((searchQuery: string) => {
    saveRecentSearch(searchQuery)
    setQuery(searchQuery)
    if (searchScope === 'catalog') {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery)}`)
      setIsExpanded(false)
    } else if (searchScope === 'site') {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`)
      setIsExpanded(false)
    }
  }, [navigate, searchScope])

  const handleRemoveRecentSearch = useCallback((searchQuery: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const updated = removeRecentSearch(searchQuery)
    setRecentSearches(updated)
  }, [])

  const handleClearAllRecent = useCallback(() => {
    clearRecentSearches()
    setRecentSearches([])
  }, [])

  const handleClear = () => {
    setQuery('')
    setStaffResults([])
    setCatalogSuggestions([])
    setCatalogFacetFilter(null)
    inputRef.current?.focus()
  }

  const handleClose = () => {
    setQuery('')
    setStaffResults([])
    setCatalogSuggestions([])
    setCatalogFacetFilter(null)
    setIsExpanded(false)
    stopListening()
  }

  const handleSuggestionClick = useCallback((suggestion: SearchSuggestion) => {
    const searchText = suggestion.suggestion_type === 'author'
      ? suggestion.title ?? ''
      : suggestion.title ?? ''
    saveRecentSearch(searchText)

    if (suggestion.suggestion_type === 'author') {
      navigate(`/catalog?q=${encodeURIComponent(searchText)}`)
    } else if (suggestion.id) {
      navigate(`/catalog/${suggestion.id}`)
    } else {
      navigate(`/catalog?q=${encodeURIComponent(searchText)}`)
    }

    setQuery('')
    setCatalogSuggestions([])
    setIsExpanded(false)
  }, [navigate])

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => setIsListening(true)

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join('')
      setQuery(transcript)
    }

    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  const toggleVoice = () => {
    if (isListening) stopListening()
    else startListening()
  }

  return (
    <>
      <div ref={containerRef} className={clsx('relative hidden lg:block', className)}>
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/15 dark:hover:bg-earth-800/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
          aria-label={t('catalog.searchButton')}
          aria-expanded={isExpanded}
        >
          <Search aria-hidden="true" className="w-5 h-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="lg:hidden flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/15 dark:hover:bg-earth-800/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
        aria-label={t('catalog.searchButton')}
      >
        <Search aria-hidden="true" className="w-6 h-6" />
      </button>

      {isExpanded && (
        <div className="fixed inset-0 z-50 bg-lsc-brown/95 dark:bg-earth-950/95 backdrop-blur-sm">
          <div className="mx-auto max-w-4xl px-3 py-2 sm:py-3 lg:pt-20">
            <div className="rounded-xl border border-white/10 bg-lsc-brown dark:bg-earth-950 shadow-lg overflow-hidden">
              <div className="flex items-center gap-2 px-2 py-2 border-b border-white/10">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/15 dark:hover:bg-earth-800/10 transition-colors"
                  aria-label={t('common.back')}
                >
                  <ArrowLeft aria-hidden="true" className="w-5 h-5" />
                </button>
                <form onSubmit={handleSubmit} className="flex-1" role="search">
                  <div className="relative">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-cream/50 pointer-events-none" />
                    <input
                      ref={inputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={searchScope === 'staff'
                        ? 'Search barcode, ISBN, patron ID, phone, email, name...'
                        : searchScope === 'site'
                          ? 'Search catalog, events, announcements...'
                          : t('catalog.searchPlaceholder')}
                      className={clsx(
                        'w-full pl-10 py-3 bg-white/10 dark:bg-earth-800/10 text-white placeholder:text-lsc-cream/60 text-base rounded-full focus:outline-none focus:ring-2 focus:ring-lsc-orange',
                        query ? 'pr-10' : 'pr-12'
                      )}
                      aria-label={t('catalog.searchButton')}
                      autoFocus
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-cream/70 hover:text-white transition-colors"
                        aria-label={t('common.clear')}
                      >
                        <X aria-hidden="true" className="w-5 h-5" />
                      </button>
                    ) : speechSupported && (
                      <button
                        type="button"
                        onClick={toggleVoice}
                        className={clsx(
                          'absolute right-3 top-1/2 -translate-y-1/2 p-1 transition-colors',
                          isListening ? 'text-red-400 animate-pulse' : 'text-lsc-cream/70 hover:text-white'
                        )}
                        aria-label={isListening ? 'Stop listening' : 'Voice search'}
                      >
                        {isListening ? <MicOff aria-hidden="true" className="w-5 h-5" /> : <Mic aria-hidden="true" className="w-5 h-5" />}
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="px-4 pt-3 pb-2 border-b border-white/10 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSearchScope('catalog')}
                  className={clsx('px-3 py-1.5 rounded-full text-sm', searchScope === 'catalog' ? 'bg-lsc-orange text-white' : 'bg-white/10 dark:bg-earth-800/5 text-lsc-cream')}
                >
                  Catalog Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchScope('site')}
                  className={clsx('px-3 py-1.5 rounded-full text-sm', searchScope === 'site' ? 'bg-lsc-orange text-white' : 'bg-white/10 dark:bg-earth-800/5 text-lsc-cream')}
                >
                  Site Search
                </button>
                {isStaffUser && (
                  <button
                    type="button"
                    onClick={() => setSearchScope('staff')}
                    className={clsx('px-3 py-1.5 rounded-full text-sm', searchScope === 'staff' ? 'bg-lsc-orange text-white' : 'bg-white/10 dark:bg-earth-800/5 text-lsc-cream')}
                  >
                    Staff Everything Search
                  </button>
                )}
              </div>

              {searchScope === 'staff' && (
                <div className="px-4 py-2 border-b border-white/10 flex gap-2 flex-wrap">
                  {typeFilters.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setStaffFilter(filter.value)}
                      className={clsx('px-2.5 py-1 rounded-lg text-xs', staffFilter === filter.value ? 'bg-white/20 dark:bg-earth-800/20 text-white' : 'bg-white/5 text-lsc-cream/80')}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="max-h-[60vh] overflow-y-auto px-4 py-4">
                {!query && recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-lsc-cream/70 flex items-center gap-2">
                        <Clock aria-hidden="true" className="w-4 h-4" />
                        Recent searches
                      </h3>
                      <button onClick={handleClearAllRecent} className="text-xs text-lsc-cream/60 hover:text-lsc-cream transition-colors flex items-center gap-1">
                        <Trash2 aria-hidden="true" className="w-3 h-3" />
                        Clear all
                      </button>
                    </div>
                    <ul className="space-y-1">
                      {recentSearches.map((search) => (
                        <li key={search} className="w-full flex items-center gap-2 px-2 py-1.5 bg-white/5 dark:bg-earth-800/5 rounded-xl text-lsc-cream hover:bg-white/10 dark:hover:bg-earth-800/10 transition-colors group">
                          <button type="button" onClick={() => handleRecentSearchClick(search)} className="flex-1 flex items-center gap-3 text-left">
                            <Clock aria-hidden="true" className="w-4 h-4 text-lsc-cream/40" />
                            <span className="flex-1 truncate">{search}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleRemoveRecentSearch(search, e)}
                            className="p-1 text-lsc-cream/30 hover:text-lsc-cream/70 opacity-0 group-hover:opacity-100 transition-opacity"
                            aria-label={`Remove ${search} from recent searches`}
                          >
                            <X aria-hidden="true" className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {searchScope === 'staff' && query && (
                  <div className="space-y-3">
                    {didYouMean && (
                      <button type="button" onClick={() => setQuery(didYouMean)} className="flex items-center gap-2 text-sm text-lsc-cream/80 hover:text-white">
                        <Sparkles className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                        Did you mean <span className="font-semibold">{didYouMean}</span>?
                      </button>
                    )}

                    {isStaffSearching ? (
                      <p className="text-sm text-lsc-cream/70">Searching patrons, items, orders, and events…</p>
                    ) : filteredStaffResults.length > 0 ? (
                      <ul className="space-y-2">
                        {filteredStaffResults.slice(0, 20).map((result) => (
                          <li key={result.id}>
                            <button
                              type="button"
                              onClick={() => {
                                saveRecentSearch(query)
                                navigate(result.route)
                                setIsExpanded(false)
                              }}
                              className="w-full text-left px-3 py-2 bg-white/5 dark:bg-earth-800/5 hover:bg-white/10 dark:hover:bg-earth-800/10 rounded-xl"
                            >
                              <p className="text-white font-medium">{result.title}</p>
                              <p className="text-xs text-lsc-cream/70">{typeLabels[result.type]} • {result.subtitle}</p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-lsc-cream/70">No results yet. Try barcode, ISBN, patron ID, phone, email, or name.</p>
                    )}
                  </div>
                )}

                {searchScope === 'catalog' && query && (
                  <div className="space-y-3">
                    {/* Facet filter pills */}
                    <div className="flex gap-2 flex-wrap">
                      {[
                        { value: null, label: 'All' },
                        { value: 'book', label: 'Books' },
                        { value: 'ebook', label: 'eBooks' },
                        { value: 'audiobook', label: 'Audiobooks' },
                        { value: 'dvd', label: 'DVDs' },
                        { value: 'cd', label: 'CDs' },
                        { value: 'magazine', label: 'Magazines' },
                      ].map((facet) => (
                        <button
                          key={facet.value ?? 'all'}
                          type="button"
                          onClick={() => setCatalogFacetFilter(facet.value)}
                          className={clsx(
                            'px-2.5 py-1 rounded-lg text-xs flex items-center gap-1',
                            catalogFacetFilter === facet.value
                              ? 'bg-lsc-orange/80 text-white'
                              : 'bg-white/5 dark:bg-earth-800/5 text-lsc-cream/80 hover:bg-white/10 dark:hover:bg-earth-800/10'
                          )}
                        >
                          <Filter aria-hidden="true" className="w-3 h-3" />
                          {facet.label}
                        </button>
                      ))}
                    </div>

                    {/* Search suggestions from trigram similarity */}
                    {catalogSuggestions.length > 0 && (
                      <ul className="space-y-1" role="listbox" aria-label="Search suggestions">
                        {catalogSuggestions.map((suggestion, idx) => (
                          <li key={suggestion.id ?? `sug-${idx}`} role="option">
                            <button
                              type="button"
                              onClick={() => handleSuggestionClick(suggestion)}
                              className="w-full text-left px-3 py-2 bg-white/5 dark:bg-earth-800/5 hover:bg-white/10 dark:hover:bg-earth-800/10 rounded-xl flex items-center gap-3 transition-colors"
                            >
                              {suggestion.suggestion_type === 'author' ? (
                                <User aria-hidden="true" className="w-4 h-4 text-lsc-orange shrink-0" />
                              ) : (
                                <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-cream/50 shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-white font-medium truncate">{suggestion.title}</p>
                                {suggestion.suggestion_type === 'title' && suggestion.author && (
                                  <p className="text-xs text-lsc-cream/60 truncate">{suggestion.author}</p>
                                )}
                                {suggestion.suggestion_type === 'author' && suggestion.book_count && (
                                  <p className="text-xs text-lsc-cream/60">{suggestion.book_count} items</p>
                                )}
                              </div>
                              {suggestion.item_type && (
                                <span className="text-[10px] uppercase tracking-wider text-lsc-cream/40 shrink-0">
                                  {suggestion.item_type}
                                </span>
                              )}
                              {suggestion.is_available && (
                                <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" title="Available" />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Full search action button */}
                    <button
                      onClick={() => handleSubmit()}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 dark:bg-earth-800/10 rounded-xl text-lsc-cream hover:bg-white/20 dark:hover:bg-earth-800/20 transition-colors"
                    >
                      <Search aria-hidden="true" className="w-5 h-5" />
                      <span>
                        Search catalog for &ldquo;{query}&rdquo;
                        {catalogFacetFilter && <span className="text-lsc-orange ml-1">in {catalogFacetFilter}s</span>}
                      </span>
                    </button>

                    {isFetchingSuggestions && (
                      <p className="text-xs text-lsc-cream/50">Loading suggestions...</p>
                    )}
                  </div>
                )}

                {!query && recentSearches.length === 0 && (
                  <div className="text-center text-lsc-cream/60 mt-8">
                    <Search aria-hidden="true" className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">{searchScope === 'staff' ? 'Find anything in under 5 seconds.' : t('catalog.searchPlaceholder')}</p>
                    {speechSupported && <p className="text-xs mt-2 text-lsc-cream/60">Tip: Tap the microphone to search by voice</p>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition
    webkitSpeechRecognition: typeof SpeechRecognition
  }
}
