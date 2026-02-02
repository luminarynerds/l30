/**
 * HeaderSearch Component
 *
 * Compact search input for the header with expandable behavior.
 * Navigates to the catalog page with search query.
 * On mobile, expands to full-width overlay.
 */

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowLeft } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '../i18n/I18nContext'

interface HeaderSearchProps {
  className?: string
}

export default function HeaderSearch({ className }: HeaderSearchProps): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isExpanded, setIsExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Focus input when expanded
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isExpanded])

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(query.trim())}`)
      setQuery('')
      setIsExpanded(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setQuery('')
      setIsExpanded(false)
    }
  }

  const handleClear = () => {
    setQuery('')
    inputRef.current?.focus()
  }

  const handleClose = () => {
    setQuery('')
    setIsExpanded(false)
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
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('catalog.searchPlaceholder')}
                    className="w-full pl-10 pr-10 py-3 bg-white/10 text-white placeholder:text-lsc-cream/50 text-base rounded-full focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                    aria-label={t('catalog.searchButton')}
                    autoFocus
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-cream/70 hover:text-white transition-colors"
                      aria-label={t('common.clear')}
                    >
                      <X aria-hidden="true" className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Search suggestions area */}
            <div className="flex-1 px-4 py-4 overflow-y-auto">
              {!query && (
                <div className="text-center text-lsc-cream/60 mt-8">
                  <Search aria-hidden="true" className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">{t('catalog.searchPlaceholder')}</p>
                </div>
              )}
              {query && (
                <button
                  onClick={handleSubmit}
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
