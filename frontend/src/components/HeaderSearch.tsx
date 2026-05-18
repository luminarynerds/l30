/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * HeaderSearch Component
 *
 * Global search entrypoint that supports both patron catalog search and
 * advanced staff search across patrons, items, purchase orders, and events.
 */

import { useState, useRef, useEffect, useCallback, useMemo, useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowLeft, Clock, Mic, MicOff, Trash2, Sparkles, BookOpen, User, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation} from '../i18n/I18nContext'
import { useAuth } from '../contexts/AuthContext'
import { getAccessToken } from '../utils/tokenStore'
import { searchPatrons, listStaff } from '@/api/staff-api'
import { searchCatalog } from '../api/catalog-api'
import { getPurchaseOrders } from '../api/acquisition-po-api'
import { getEvents } from '@/api/events-api'
import { getSearchSuggestions, type SearchSuggestion } from '../api/pg-search-api'
import { siteSearch, type SiteSearchResultItem } from '../api/site-search-api'
import { searchStaffNav, type StaffNavEntry } from './header-search/staff-nav-index'
import {
  type StaffSearchEntityType,
  type StaffSearchResult,
  buildDidYouMean,
  rankStaffSearchResults,
} from './header-search/staff-search-utils'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface HeaderSearchProps {
  className?: string
  /** Which trigger button to render. Prevents duplicate buttons in the DOM. */
  variant?: 'desktop' | 'mobile'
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

const typeLabels: Record<StaffSearchEntityType | 'page', string> = {
  patron: 'Patron',
  staff: 'Staff Member',
  item: 'Item',
  order: 'Order',
  event: 'Event',
  page: 'Page',
}

const typeFilters: Array<{ value: 'all' | StaffSearchEntityType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'page' as StaffSearchEntityType, label: 'Pages & Tools' },
  { value: 'patron', label: 'Patrons' },
  { value: 'staff', label: 'Staff' },
  { value: 'item', label: 'Items' },
  { value: 'order', label: 'Orders' },
  { value: 'event', label: 'Events' },
]

export default function HeaderSearch({ className, variant }: HeaderSearchProps): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isStaffUser = Boolean(user && ['staff', 'admin', 'super_admin', 'director'].includes(user.role))
  const [isExpanded, setIsExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState<string[]>(getRecentSearches)
  const [isListening, setIsListening] = useState(false)
  const [searchScope, setSearchScope] = useState<'catalog' | 'site' | 'staff'>('catalog')
  const [staffResults, setStaffResults] = useState<StaffSearchResult[]>([])
  const [navResults, setNavResults] = useState<StaffNavEntry[]>([])
  const [isStaffSearching, setIsStaffSearching] = useState(false)
  const [staffFilter, setStaffFilter] = useState<'all' | StaffSearchEntityType>('all')
  const [catalogSuggestions, setCatalogSuggestions] = useState<SearchSuggestion[]>([])
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false)
  const [catalogFacetFilter, setCatalogFacetFilter] = useState<string | null>(null)
  const [siteSuggestions, setSiteSuggestions] = useState<SiteSearchResultItem[]>([])
  const [isFetchingSiteSuggestions, setIsFetchingSiteSuggestions] = useState(false)
  const speechSupported = checkSpeechSupport()
  const [_isLargeScreen, setIsLargeScreen] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  // Combobox state (catalog scope listbox)
  const listboxId = useId()
  const optionIdPrefix = useId()
  const [activeOptionIndex, setActiveOptionIndex] = useState(-1)
  const [suggestionAnnouncement, setSuggestionAnnouncement] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const optionId = useCallback((index: number) => `${optionIdPrefix}option-${index}`, [optionIdPrefix])
  const activeOptionId = activeOptionIndex >= 0 ? optionId(activeOptionIndex) : undefined

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const handler = (e: MediaQueryListEvent) => setIsLargeScreen(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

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

      // Bare `/` shortcut removed: it traps screen-reader & switch-control users who
      // need to type a literal slash (WCAG 2.1.4 Character Key Shortcuts). Only
      // modifier-gated Cmd/Ctrl+K remains.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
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
      setNavResults([])
      return
    }

    setIsStaffSearching(true)

    // Search navigation index (instant, no API call)
    setNavResults(searchStaffNav(searchQuery))

    try {
      const [patronsResult, staffResult, itemsResult, ordersResult, eventsResult] = await Promise.allSettled([
        searchPatrons(token, searchQuery, 1),
        listStaff(token, 1, 25, { search: searchQuery }),
        searchCatalog({ query: searchQuery, page: 1, per_page: 25 }),
        getPurchaseOrders({ page: 1, per_page: 100 }),
        getEvents({ search: searchQuery, page: 1, per_page: 50, upcoming: false }),
      ])

      const patrons = patronsResult.status === 'fulfilled' ? patronsResult.value : { patrons: [], total: 0, page: 1, per_page: 20 }
      const staffMembers = staffResult.status === 'fulfilled' ? staffResult.value : { staff: [], total: 0, page: 1, per_page: 25 }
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

      const staffResults: StaffSearchResult[] = staffMembers.staff.map((member) => ({
        id: `staff-${member.id}`,
        type: 'staff',
        title: `${member.first_name} ${member.last_name}`,
        subtitle: `${member.role} • ${member.email}`,
        route: '/staff/directory',
        searchableText: `${member.email} ${member.department ?? ''} ${member.role}`,
      }))

      const itemResults: StaffSearchResult[] = items.items.map((item) => ({
        id: `item-${item.id}`,
        type: 'item',
        title: item.title,
        subtitle: `${item.author ?? 'Unknown author'} • ${item.barcode ?? item.isbn ?? 'No barcode/ISBN'}`,
        route: '/catalog',
        searchableText: `${item.isbn ?? ""} ${item.barcode ?? ""} ${item.publisher ?? ""} ${item.subjects ?? ""} ${(item.description ?? "").slice(0, 200)}`,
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
        ...staffResults,
        ...itemResults,
        ...orderResults,
        ...eventResults,
      ])
      setStaffResults(ranked)
    } catch (err) {
      console.error("[StaffSearch] error:", err)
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

  // Fetch live site-search results as user types.
  useEffect(() => {
    if (searchScope !== 'site' || query.trim().length < 2) {
      setSiteSuggestions([])
      return
    }

    setIsFetchingSiteSuggestions(true)
    const timer = window.setTimeout(async () => {
      try {
        const response = await siteSearch(query.trim(), { perPage: 8 })
        setSiteSuggestions(response.results)
      } catch {
        setSiteSuggestions([])
      } finally {
        setIsFetchingSiteSuggestions(false)
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      setIsFetchingSiteSuggestions(false)
    }
  }, [query, searchScope])

  // Reset active option whenever the suggestion set changes.
  useEffect(() => {
    setActiveOptionIndex(-1)
  }, [catalogSuggestions])

  // Polite sr-only announcement of suggestion count, debounced 300ms.
  useEffect(() => {
    if (searchScope !== 'catalog' || !query.trim()) {
      setSuggestionAnnouncement('')
      return
    }
    const timer = window.setTimeout(() => {
      const n = catalogSuggestions.length
      setSuggestionAnnouncement(
        n === 0
          ? t('components.headerSearch.noSuggestions', 'No suggestions.')
          : t('components.headerSearch.suggestionsCount', `${n} suggestions available.`)
              .replace('{count}', String(n))
      )
    }, 300)
    return () => window.clearTimeout(timer)
  }, [catalogSuggestions, query, searchScope, t])

  const filteredNavResults = useMemo(() => {
    if (staffFilter !== 'all' && staffFilter !== ('page' as StaffSearchEntityType)) return []
    return navResults
  }, [staffFilter, navResults])

  const filteredStaffResults = useMemo(() => {
    if (staffFilter === ('page' as StaffSearchEntityType)) return []
    if (staffFilter === 'all') return staffResults
    return staffResults.filter((result) => result.type === staffFilter)
  }, [staffFilter, staffResults])

  const didYouMean = useMemo(() => buildDidYouMean(query, filteredStaffResults), [query, filteredStaffResults])

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault()
    if (!query.trim()) return

    saveRecentSearch(query.trim())

    if (searchScope === 'staff' && isStaffUser) {
      if (filteredNavResults[0]) {
        navigate(filteredNavResults[0].route)
      } else if (filteredStaffResults[0]) {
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
    setSiteSuggestions([])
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
    setNavResults([])
    setCatalogSuggestions([])
    setSiteSuggestions([])
    setCatalogFacetFilter(null)
    inputRef.current?.focus()
  }

  const handleClose = () => {
    setQuery('')
    setStaffResults([])
    setNavResults([])
    setCatalogSuggestions([])
    setSiteSuggestions([])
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

  const handleSiteSuggestionClick = useCallback((result: SiteSearchResultItem) => {
    saveRecentSearch(query.trim() || result.title)
    navigate(result.url)
    setQuery('')
    setSiteSuggestions([])
    setIsExpanded(false)
  }, [navigate, query])

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    // Combobox keyboard model applies only when catalog suggestions are visible.
    if (searchScope !== 'catalog' || catalogSuggestions.length === 0) {
      if (e.key === 'Escape') {
        if (query) {
          e.preventDefault()
          handleClear()
        }
      }
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveOptionIndex(prev => (prev + 1) % catalogSuggestions.length)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveOptionIndex(prev =>
        prev <= 0 ? catalogSuggestions.length - 1 : prev - 1
      )
      return
    }
    if (e.key === 'Home') {
      e.preventDefault()
      setActiveOptionIndex(0)
      return
    }
    if (e.key === 'End') {
      e.preventDefault()
      setActiveOptionIndex(catalogSuggestions.length - 1)
      return
    }
    if (e.key === 'Enter' && activeOptionIndex >= 0) {
      const suggestion = catalogSuggestions[activeOptionIndex]
      if (suggestion) {
        e.preventDefault()
        handleSuggestionClick(suggestion)
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (activeOptionIndex >= 0) {
        setActiveOptionIndex(-1)
      } else if (query) {
        handleClear()
      } else {
        handleClose()
      }
    }
  }, [searchScope, catalogSuggestions, activeOptionIndex, query, handleSuggestionClick, handleClose])

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(recognition as any).onstart = () => setIsListening(true)

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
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
      {variant !== 'mobile' && (
        <div ref={containerRef} className={clsx('relative', !variant && 'hidden lg:block', className)}>
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="flex items-center justify-center w-10 h-10 rounded-xl text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A86060]"
            aria-label={t('catalog.searchButton')}
            aria-expanded={isExpanded}
          >
            <Search aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>
      )}

      {variant !== 'desktop' && (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className={clsx(
            'flex items-center justify-center w-10 h-10 rounded-xl text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A86060]',
            !variant && 'lg:hidden'
          )}
          aria-label={t('catalog.searchButton')}
        >
          <Search aria-hidden="true" className="w-6 h-6" />
        </button>
      )}

      {isExpanded && (
        <ModalBackdrop onClose={handleClear} title="Dialog" role="alertdialog">
          <div className="mx-auto max-w-4xl px-3 py-2 sm:py-3 lg:pt-20">
            <div className="rounded-xl border border-[#333] bg-[#1A1A18] shadow-lg overflow-hidden">
              <div className="flex items-center gap-2 px-2 py-2 border-b border-[#333]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex items-center justify-center w-10 h-10 rounded-full text-[#E2E2DE] hover:bg-[#333] transition-colors"
                  aria-label={t('common.back')}
                >
                  <ArrowLeft aria-hidden="true" className="w-5 h-5" />
                </button>
                <form onSubmit={handleSubmit} className="flex-1" role="search">
                  <div className="relative">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#888] pointer-events-none" />
                    <input
                      ref={inputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={handleInputKeyDown}
                      placeholder={searchScope === 'staff'
                        ? t('components.headerSearch.staffPlaceholder', 'Search barcode, ISBN, patron ID, phone, email, name...')
                        : searchScope === 'site'
                          ? t('components.headerSearch.sitePlaceholder', 'Search catalog, events, announcements...')
                          : t('catalog.searchPlaceholder')}
                      className={clsx(
                        'w-full pl-10 py-3 bg-[#2A2A28] text-[#F5F5F0] placeholder:text-[#888] text-base rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A86060] min-h-[44px]',
                        query ? 'pr-10' : 'pr-12'
                      )}
                      aria-label={t('catalog.searchButton')}
                      role="combobox"
                      aria-expanded={searchScope === 'catalog' && catalogSuggestions.length > 0}
                      aria-controls={listboxId}
                      aria-autocomplete="list"
                      aria-activedescendant={activeOptionId}
                      autoFocus
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#999] hover:text-[#F5F5F0] transition-colors"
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
                          isListening ? 'text-status-danger-400 motion-safe:animate-pulse' : 'text-[#999] hover:text-[#F5F5F0]'
                        )}
                        aria-label={isListening ? t('components.headerSearch.stopListening', 'Stop listening') : t('components.headerSearch.voiceSearch', 'Voice search')}
                      >
                        {isListening ? <MicOff aria-hidden="true" className="w-5 h-5" /> : <Mic aria-hidden="true" className="w-5 h-5" />}
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="px-4 pt-3 pb-2 border-b border-[#333] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSearchScope('catalog')}
                  className={clsx('px-3 py-1.5 rounded-lg text-sm', searchScope === 'catalog' ? 'bg-[#A86060] text-white' : 'bg-[#2A2A28] text-[#CCC]')}
                >
                  {t('components.headerSearch.catalogSearchTab', 'Catalog Search')}
                </button>
                <button
                  type="button"
                  onClick={() => setSearchScope('site')}
                  className={clsx('px-3 py-1.5 rounded-lg text-sm', searchScope === 'site' ? 'bg-[#A86060] text-white' : 'bg-[#2A2A28] text-[#CCC]')}
                >
                  {t('components.headerSearch.siteSearchTab', 'Site Search')}
                </button>
                {isStaffUser && (
                  <button
                    type="button"
                    onClick={() => setSearchScope('staff')}
                    className={clsx('px-3 py-1.5 rounded-lg text-sm', searchScope === 'staff' ? 'bg-[#A86060] text-white' : 'bg-[#2A2A28] text-[#CCC]')}
                  >
                    {t('components.headerSearch.staffEverythingSearch', 'Staff Everything Search')}
                  </button>
                )}
              </div>

              {searchScope === 'staff' && (
                <div className="px-4 py-2 border-b border-[#333] flex gap-2 flex-wrap">
                  {typeFilters.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setStaffFilter(filter.value)}
                      className={clsx('px-2.5 py-1 rounded-lg text-xs', staffFilter === filter.value ? 'bg-[#444] text-white' : 'bg-[#2A2A28] text-[#AAA]')}
                    >
                      {t(`components.headerSearch.filter.${filter.value}`, filter.label)}
                    </button>
                  ))}
                </div>
              )}

              <div className="max-h-[60vh] overflow-y-auto px-4 py-4">
                {!query && recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-[#999] flex items-center gap-2">
                        <Clock aria-hidden="true" className="w-4 h-4" />
                        {t('components.headerSearch.recentSearches', 'Recent searches')}
                      </h3>
                      <button onClick={handleClearAllRecent} className="text-xs text-[#888] hover:text-[#CCC] transition-colors flex items-center gap-1">
                        <Trash2 aria-hidden="true" className="w-3 h-3" />
                        {t('components.headerSearch.clearAll', 'Clear all')}
                      </button>
                    </div>
                    <ul className="space-y-1">
                      {recentSearches.map((search) => (
                        <li key={search} className="w-full flex items-center gap-2 px-2 py-1.5 bg-[#2A2A28] rounded-lg text-[#E2E2DE] hover:bg-[#333] transition-colors group">
                          <button type="button" onClick={() => handleRecentSearchClick(search)} className="flex-1 flex items-center gap-3 text-left">
                            <Clock aria-hidden="true" className="w-4 h-4 text-[#666]" />
                            <span className="flex-1 truncate" title={search}>{search}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleRemoveRecentSearch(search, e)}
                            className="p-1 text-[#555] hover:text-[#999] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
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
                      <button type="button" onClick={() => setQuery(didYouMean)} className="flex items-center gap-2 text-sm text-[#CCC] hover:text-white">
                        <Sparkles className="w-4 h-4 text-[#A86060]" aria-hidden="true" />
                        {t('components.headerSearch.didYouMean', 'Did you mean')} <span className="font-semibold">{didYouMean}</span>?
                      </button>
                    )}

                    {/* Navigation / Pages results */}
                    {filteredNavResults.length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-xs font-medium text-[#888] uppercase tracking-wider mb-2">{t('components.headerSearch.pagesAndTools', 'Pages & Tools')}</h4>
                        <ul className="space-y-1">
                          {filteredNavResults.slice(0, 5).map((nav) => (
                            <li key={nav.route}>
                              <button
                                type="button"
                                onClick={() => {
                                  saveRecentSearch(query)
                                  navigate(nav.route)
                                  setIsExpanded(false)
                                }}
                                className="w-full text-left px-3 py-2 bg-[#2A2A28] hover:bg-[#333] rounded-lg"
                              >
                                <p className="text-[#F5F5F0] font-medium">{nav.title}</p>
                                <p className="text-xs text-[#999]">{t('components.headerSearch.resultTypePage', 'Page')} &bull; {nav.description}</p>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Data results */}
                    {isStaffSearching ? (
                      <p className="text-sm text-[#999]">{t('components.headerSearch.searchingPatronsItemsOrdersAnd')}</p>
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
                              className="w-full text-left px-3 py-2 bg-[#2A2A28] hover:bg-[#333] rounded-lg"
                            >
                              <p className="text-[#F5F5F0] font-medium">{result.title}</p>
                              <p className="text-xs text-[#999]">{t(`components.headerSearch.typeLabel.${result.type}`, typeLabels[result.type])} • {result.subtitle}</p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : filteredNavResults.length === 0 ? (
                      <p className="text-sm text-[#999]">{t('components.headerSearch.noResultsYetTryBarcode')}</p>
                    ) : null}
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
                        { value: 'game', label: 'Games' },
                        { value: 'kit', label: 'Kits' },
                        { value: 'equipment', label: 'Equipment' },
                      ].map((facet) => (
                        <button
                          key={facet.value ?? 'all'}
                          type="button"
                          onClick={() => setCatalogFacetFilter(facet.value)}
                          className={clsx(
                            'px-2.5 py-1 rounded-lg text-xs flex items-center gap-1',
                            catalogFacetFilter === facet.value
                              ? 'bg-[#A86060] text-white'
                              : 'bg-[#2A2A28] text-[#AAA] hover:bg-[#333]'
                          )}
                        >
                          <Filter aria-hidden="true" className="w-3 h-3" />
                          {t(`components.headerSearch.facet.${facet.label.toLowerCase()}`, facet.label)}
                        </button>
                      ))}
                    </div>

                    {/* Search suggestions from trigram similarity */}
                    {catalogSuggestions.length > 0 && (
                      <ul
                        id={listboxId}
                        className="space-y-1"
                        role="listbox"
                        aria-label={t('aria.headerSearch.searchSuggestions')}
                      >
                        {catalogSuggestions.map((suggestion, idx) => (
                          <li
                            key={suggestion.id ?? `sug-${idx}`}
                            id={optionId(idx)}
                            role="option"
                            aria-selected={activeOptionIndex === idx}
                          >
                            <button
                              type="button"
                              onClick={() => handleSuggestionClick(suggestion)}
                              tabIndex={-1}
                              className={clsx(
                                'w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors',
                                activeOptionIndex === idx
                                  ? 'bg-[#333] ring-2 ring-[#A86060]'
                                  : 'bg-[#2A2A28] hover:bg-[#333]'
                              )}
                            >
                              {suggestion.suggestion_type === 'author' ? (
                                <User aria-hidden="true" className="w-4 h-4 text-[#A86060] shrink-0" />
                              ) : (
                                <BookOpen aria-hidden="true" className="w-4 h-4 text-[#888] shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-[#F5F5F0] font-medium truncate" title={suggestion.title ?? ''}>{suggestion.title}</p>
                                {suggestion.suggestion_type === 'title' && suggestion.author && (
                                  <p className="text-xs text-[#888] truncate" title={suggestion.author ?? ''}>{suggestion.author}</p>
                                )}
                                {suggestion.suggestion_type === 'author' && suggestion.book_count && (
                                  <p className="text-xs text-[#888]">{suggestion.book_count} {t('components.headerSearch.itemsLabel', 'items')}</p>
                                )}
                              </div>
                              {suggestion.item_type && (
                                <span className="text-xs uppercase tracking-wider text-[#666] shrink-0">
                                  {suggestion.item_type}
                                </span>
                              )}
                              {suggestion.is_available && (
                                <span className="w-2 h-2 rounded-full bg-status-success-400 shrink-0" title={t('components.headerSearch.availableTitle', 'Available')} />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Full search action button */}
                    <button
                      onClick={() => handleSubmit()}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-[#2A2A28] rounded-lg text-[#E2E2DE] hover:bg-[#333] transition-colors"
                    >
                      <Search aria-hidden="true" className="w-5 h-5" />
                      <span>
                        {t('components.headerSearch.searchCatalogFor', 'Search catalog for')} &ldquo;{query}&rdquo;
                        {catalogFacetFilter && <span className="text-[#A86060] ml-1">{t('components.headerSearch.in', 'in')} {catalogFacetFilter}s</span>}
                      </span>
                    </button>

                    {isFetchingSuggestions && (
                      <p className="text-xs text-[#888]">{t('components.headerSearch.loadingSuggestions', 'Loading suggestions...')}</p>
                    )}
                  </div>
                )}

                {searchScope === 'site' && query && (
                  <div className="space-y-3">
                    {siteSuggestions.length > 0 && (
                      <ul className="space-y-1" aria-label={t('aria.headerSearch.siteSearchResults', 'Site search results')}>
                        {siteSuggestions.map((result) => (
                          <li key={`${result.entity_type}-${result.id}`}>
                            <button
                              type="button"
                              onClick={() => handleSiteSuggestionClick(result)}
                              className="w-full text-left px-3 py-2 rounded-lg flex items-start gap-3 bg-[#2A2A28] hover:bg-[#333] transition-colors"
                            >
                              <BookOpen aria-hidden="true" className="w-4 h-4 text-[#888] shrink-0 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="text-[#F5F5F0] font-medium truncate" title={result.title}>{result.title}</p>
                                {result.snippet && (
                                  <p className="text-xs text-[#888] truncate" title={result.snippet}>{result.snippet}</p>
                                )}
                              </div>
                              <span className="text-xs uppercase tracking-wider text-[#666] shrink-0">
                                {t(
                                  `components.headerSearch.siteType.${result.entity_type}`,
                                  ({
                                    catalog: 'Catalog',
                                    ebook: 'Ebook',
                                    event: 'Event',
                                    page: 'Page',
                                    announcement: 'Announcement',
                                    indie_author: 'Indie author',
                                  } as Record<string, string>)[result.entity_type] ?? result.entity_type
                                )}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {!isFetchingSiteSuggestions && siteSuggestions.length === 0 && query.trim().length >= 2 && (
                      <p className="text-xs text-[#888]">
                        {t('components.headerSearch.siteNoLiveResults', 'No quick matches. Press Enter to run a full search.')}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-[#2A2A28] rounded-lg text-[#E2E2DE] hover:bg-[#333] transition-colors"
                    >
                      <Search aria-hidden="true" className="w-5 h-5" />
                      <span>
                        {siteSuggestions.length > 0
                          ? t('components.headerSearch.seeAllSiteResultsFor', 'See all results for')
                          : t('components.headerSearch.searchSiteFor', 'Search site for')}
                        {' '}&ldquo;{query}&rdquo;
                      </span>
                    </button>

                    {isFetchingSiteSuggestions && (
                      <p className="text-xs text-[#888]">{t('components.headerSearch.loadingSuggestions', 'Loading suggestions...')}</p>
                    )}
                  </div>
                )}

                {!query && recentSearches.length === 0 && (
                  <div className="text-center text-[#888] mt-8">
                    <Search aria-hidden="true" className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">
                      {searchScope === 'staff'
                        ? t('components.headerSearch.staffEmptyState', 'Find anything in under 5 seconds.')
                        : searchScope === 'site'
                          ? t('components.headerSearch.siteEmptyState', 'Search the catalog, events, pages, and announcements.')
                          : t('catalog.searchPlaceholder')}
                    </p>
                    {speechSupported && <p className="text-xs mt-2 text-[#888]">{t('components.headerSearch.tipTapTheMicrophoneTo')}</p>}
                  </div>
                )}
                {/* Polite sr-only live region announcing suggestion count after debounce. */}
                <div className="sr-only" aria-live="polite" aria-atomic="true">
                  {suggestionAnnouncement}
                </div>
              </div>
            </div>
          </div>
        </ModalBackdrop>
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
