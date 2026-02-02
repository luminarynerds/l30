/**
 * HeaderSearch Component
 *
 * Compact search input for the header with expandable behavior.
 * Navigates to the catalog page with search query.
 */

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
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

  // Close on click outside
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

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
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
  )
}
