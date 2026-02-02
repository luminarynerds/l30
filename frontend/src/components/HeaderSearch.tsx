/**
 * HeaderSearch Component
 *
 * Compact search input for the header with expandable behavior.
 * Navigates to the catalog page with search query.
 * On mobile, expands to full-width overlay with recent searches and voice input.
 *
 * Features:
 * - Press "/" anywhere to open search (keyboard shortcut)
 * - Recent search history (stored in localStorage)
 * - Voice search on mobile (if supported)
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowLeft, Clock, Mic, MicOff, Trash2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '../i18n/I18nContext'

interface HeaderSearchProps {
  className?: string
}

const RECENT_SEARCHES_KEY = 'lsc_recent_searches'
const MAX_RECENT_SEARCHES = 5

// Get recent searches from localStorage
function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

// Save a search to recent searches
function saveRecentSearch(query: string): void {
  try {
    const searches = getRecentSearches()
    // Remove if exists, then add to front
    const filtered = searches.filter((s) => s.toLowerCase() !== query.toLowerCase())
    const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage errors
  }
}

// Remove a specific search from history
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

// Clear all recent searches
function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // Ignore storage errors
  }
}

// Check for speech recognition support (outside component to avoid re-computation)
const checkSpeechSupport = (): boolean => {
  if (typeof window === 'undefined') return false
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export default function HeaderSearch({ className }: HeaderSearchProps): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isExpanded, setIsExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [recentSearches, setRecentSearches] = useState<string[]>(getRecentSearches)
  const [isListening, setIsListening] = useState(false)
  const speechSupported = checkSpeechSupport()
  const inputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  // Focus input and refresh recent searches when expanded
  useEffect(() => {
    if (isExpanded) {
      // Small delay to ensure DOM is ready, then focus and refresh searches
      const timer = setTimeout(() => {
        // Refresh recent searches (async to avoid lint warning)
        setRecentSearches(getRecentSearches())
        // Focus appropriate input
        if (window.innerWidth >= 1024) {
          inputRef.current?.focus()
        } else {
          mobileInputRef.current?.focus()
        }
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isExpanded])

  // Global keyboard shortcut: "/" to open search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input/textarea
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      if (e.key === '/') {
        e.preventDefault()
        setIsExpanded(true)
      }
    }

    document.addEventListener('keydown', handleGlobalKeyDown)
    return () => document.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  // Close on click outside (desktop only)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (!query) {
          setIsExpanded(false)
        }
      }
    }

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isExpanded, query])

  // Prevent body scroll when mobile search is open
  useEffect(() => {
    if (isExpanded && window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [isExpanded])

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault()
    if (query.trim()) {
      saveRecentSearch(query.trim())
      navigate(`/catalog?q=${encodeURIComponent(query.trim())}`)
      setQuery('')
      setIsExpanded(false)
    }
  }, [query, navigate])

  const handleRecentSearchClick = useCallback((searchQuery: string) => {
    saveRecentSearch(searchQuery)
    navigate(`/catalog?q=${encodeURIComponent(searchQuery)}`)
    setQuery('')
    setIsExpanded(false)
  }, [navigate])

  const handleRemoveRecentSearch = useCallback((searchQuery: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const updated = removeRecentSearch(searchQuery)
    setRecentSearches(updated)
  }, [])

  const handleClearAllRecent = useCallback(() => {
    clearRecentSearches()
    setRecentSearches([])
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setQuery('')
      setIsExpanded(false)
    }
  }

  const handleClear = () => {
    setQuery('')
    if (window.innerWidth >= 1024) {
      inputRef.current?.focus()
    } else {
      mobileInputRef.current?.focus()
    }
  }

  const handleClose = () => {
    setQuery('')
    setIsExpanded(false)
    stopListening()
  }

  // Voice search functions
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => {
      setIsListening(true)
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join('')
      setQuery(transcript)
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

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
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  return (
    <>
      {/* Desktop search */}
      <div ref={containerRef} className={clsx('relative hidden lg:block', className)}>
        <form onSubmit={handleSubmit} role="search">
          <div
            className={clsx(
              'flex items-center transition-all duration-200 ease-out',
              isExpanded
                ? 'w-64 bg-white/10 rounded-full'
                : 'w-auto'
            )}
          >
            {isExpanded ? (
              <>
                <Search
                  aria-hidden="true"
                  className="absolute left-3 w-4 h-4 text-lsc-cream/70 pointer-events-none"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('catalog.searchPlaceholderShort')}
                  className="w-full pl-9 pr-8 py-2 bg-transparent text-white placeholder:text-lsc-cream/50 text-sm focus:outline-none"
                  aria-label={t('catalog.searchButton')}
                />
                {query && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-3 p-0.5 text-lsc-cream/70 hover:text-white transition-colors"
                    aria-label={t('common.clear')}
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-full text-sm text-lsc-cream hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                aria-label={t('catalog.searchButton')}
                aria-expanded={isExpanded}
              >
                <Search aria-hidden="true" className="w-4 h-4" />
                <span className="hidden xl:inline">{t('common.search')}</span>
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-xs bg-white/10 rounded text-lsc-cream/60">
                  /
                </kbd>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Mobile search button */}
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="lg:hidden flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
        aria-label={t('catalog.searchButton')}
      >
        <Search aria-hidden="true" className="w-5 h-5" />
      </button>

      {/* Mobile full-screen search overlay */}
      {isExpanded && (
        <div className="lg:hidden fixed inset-0 z-50 bg-lsc-brown dark:bg-earth-950">
          <div className="flex flex-col h-full">
            {/* Mobile search header */}
            <div className="flex items-center gap-2 px-2 py-2 border-b border-white/10">
              <button
                type="button"
                onClick={handleClose}
                className="flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/10 transition-colors"
                aria-label={t('common.back')}
              >
                <ArrowLeft aria-hidden="true" className="w-5 h-5" />
              </button>
              <form onSubmit={handleSubmit} className="flex-1" role="search">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-cream/50 pointer-events-none"
                  />
                  <input
                    ref={mobileInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('catalog.searchPlaceholder')}
                    className={clsx(
                      'w-full pl-10 py-3 bg-white/10 text-white placeholder:text-lsc-cream/50 text-base rounded-full focus:outline-none focus:ring-2 focus:ring-lsc-orange',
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
                        isListening
                          ? 'text-red-400 animate-pulse'
                          : 'text-lsc-cream/70 hover:text-white'
                      )}
                      aria-label={isListening ? 'Stop listening' : 'Voice search'}
                    >
                      {isListening ? (
                        <MicOff aria-hidden="true" className="w-5 h-5" />
                      ) : (
                        <Mic aria-hidden="true" className="w-5 h-5" />
                      )}
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Voice listening indicator */}
            {isListening && (
              <div className="px-4 py-3 bg-red-500/10 border-b border-red-500/20">
                <div className="flex items-center gap-2 text-red-400">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm">Listening... Speak now</span>
                </div>
              </div>
            )}

            {/* Search suggestions area */}
            <div className="flex-1 px-4 py-4 overflow-y-auto">
              {!query && recentSearches.length === 0 && (
                <div className="text-center text-lsc-cream/60 mt-8">
                  <Search aria-hidden="true" className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">{t('catalog.searchPlaceholder')}</p>
                  {speechSupported && (
                    <p className="text-xs mt-2 text-lsc-cream/40">
                      Tip: Tap the microphone to search by voice
                    </p>
                  )}
                </div>
              )}

              {/* Recent searches */}
              {!query && recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-lsc-cream/70 flex items-center gap-2">
                      <Clock aria-hidden="true" className="w-4 h-4" />
                      Recent searches
                    </h3>
                    <button
                      onClick={handleClearAllRecent}
                      className="text-xs text-lsc-cream/50 hover:text-lsc-cream transition-colors flex items-center gap-1"
                    >
                      <Trash2 aria-hidden="true" className="w-3 h-3" />
                      Clear all
                    </button>
                  </div>
                  <ul className="space-y-1">
                    {recentSearches.map((search) => (
                      <li key={search}>
                        <button
                          onClick={() => handleRecentSearchClick(search)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 bg-white/5 rounded-xl text-lsc-cream hover:bg-white/10 transition-colors group"
                        >
                          <Clock aria-hidden="true" className="w-4 h-4 text-lsc-cream/40" />
                          <span className="flex-1 text-left truncate">{search}</span>
                          <button
                            onClick={(e) => handleRemoveRecentSearch(search, e)}
                            className="p-1 text-lsc-cream/30 hover:text-lsc-cream/70 opacity-0 group-hover:opacity-100 transition-opacity"
                            aria-label={`Remove "${search}" from recent searches`}
                          >
                            <X aria-hidden="true" className="w-4 h-4" />
                          </button>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Current query search button */}
              {query && (
                <button
                  onClick={() => handleSubmit()}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-lsc-cream hover:bg-white/20 transition-colors"
                >
                  <Search aria-hidden="true" className="w-5 h-5" />
                  <span>Search for "{query}"</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// Type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition
    webkitSpeechRecognition: typeof SpeechRecognition
  }
}
