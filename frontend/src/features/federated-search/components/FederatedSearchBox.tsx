/**
 * FederatedSearchBox Component
 *
 * Search input field with source selection and advanced options
 * Handles query input, suggestions, and search submission
 */

import React, { useState, useRef, useEffect } from 'react'
import { Search, X, ChevronDown, Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import * as api from '../services/federatedSearchApi'
import type { SearchSource } from '../types/federated-search.types'

// ==================== Types ====================

interface FederatedSearchBoxProps {
  /** Initial search query */
  initialQuery?: string
  /** Selected sources */
  selectedSources: SearchSource[]
  /** Called when user submits search */
  onSearch: (query: string, sources: SearchSource[]) => void
  /** Called when sources change */
  onSourcesChange?: (sources: SearchSource[]) => void
  /** Show suggestions */
  showSuggestions?: boolean
  /** Authentication token */
  token?: string
  /** Placeholder text */
  placeholder?: string
  /** CSS class name */
  className?: string
  /** Auto-focus on mount */
  autoFocus?: boolean
}

// ==================== Component ====================

/**
 * FederatedSearchBox Component
 *
 * Main search input with real-time suggestions, source selection,
 * and search history integration.
 *
 * Accessibility:
 * - Proper search form semantics
 * - ARIA labels and descriptions
 * - Keyboard navigation for suggestions
 * - Clear button with accessible label
 * - Live region for suggestions
 *
 * @example
 * <FederatedSearchBox
 *   selectedSources={['local-catalog', 'open-library']}
 *   onSearch={(query, sources) => executeSearch(query, sources)}
 * />
 */
export function FederatedSearchBox({
  initialQuery = '',
  selectedSources,
  onSearch,
  onSourcesChange,
  showSuggestions = true,
  token,
  placeholder = 'Search across multiple sources...',
  className,
  autoFocus = false,
}: FederatedSearchBoxProps): React.ReactElement {
  const [query, setQuery] = useState(initialQuery)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestionsDropdown, setShowSuggestionsDropdown] = useState(false)
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  // Fetch suggestions as user types
  useEffect(() => {
    if (!showSuggestions || query.length < 2) {
      setSuggestions([])
      setShowSuggestionsDropdown(false)
      return
    }

    let isMounted = true
    let timeoutId: NodeJS.Timeout

    const fetchSuggestions = async () => {
      try {
        setSuggestionsLoading(true)
        const results = await api.getSearchSuggestions(
          query,
          selectedSources.length > 0 ? selectedSources : undefined,
          token
        )
        if (isMounted) {
          setSuggestions(results)
          setShowSuggestionsDropdown(results.length > 0)
          setSelectedSuggestionIndex(-1)
        }
      } catch (error) {
        if (isMounted) {
          setSuggestions([])
        }
      } finally {
        if (isMounted) {
          setSuggestionsLoading(false)
        }
      }
    }

    // Debounce suggestions fetch
    timeoutId = setTimeout(fetchSuggestions, 300)

    return () => {
      isMounted = false
      clearTimeout(timeoutId)
    }
  }, [query, selectedSources, showSuggestions, token])

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestionsDropdown || suggestions.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault()
        handleSubmit()
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedSuggestionIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        )
        break

      case 'ArrowUp':
        e.preventDefault()
        setSelectedSuggestionIndex(prev =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        )
        break

      case 'Enter':
        e.preventDefault()
        if (selectedSuggestionIndex >= 0) {
          const selected = suggestions[selectedSuggestionIndex]
          setQuery(selected)
          setShowSuggestionsDropdown(false)
          setSelectedSuggestionIndex(-1)
        } else {
          handleSubmit()
        }
        break

      case 'Escape':
        e.preventDefault()
        setShowSuggestionsDropdown(false)
        break

      default:
        break
    }
  }

  const handleSubmit = () => {
    if (query.trim()) {
      onSearch(query.trim(), selectedSources)
      setShowSuggestionsDropdown(false)
    }
  }

  const handleClear = () => {
    setQuery('')
    setSuggestions([])
    setShowSuggestionsDropdown(false)
    inputRef.current?.focus()
  }

  return (
    <div className={clsx('space-y-2', className)}>
      {/* Search Input */}
      <div className="relative">
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }} className="relative">
          <div className="relative flex items-center">
            {/* Search Icon */}
            <Search className="absolute left-3 w-5 h-5 text-gray-400 dark:text-gray-500 pointer-events-none" aria-hidden="true" />

            {/* Input Field */}
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => query.length >= 2 && suggestions.length > 0 && setShowSuggestionsDropdown(true)}
              onBlur={() => setTimeout(() => setShowSuggestionsDropdown(false), 200)}
              placeholder={placeholder}
              autoFocus={autoFocus}
              className={clsx(
                'w-full pl-10 pr-10 py-3 rounded-lg border-2 transition-all',
                'bg-white dark:bg-gray-800 text-gray-900 dark:text-white',
                'border-gray-300 dark:border-gray-600',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                'placeholder:text-gray-500 dark:placeholder:text-gray-400'
              )}
              aria-label="Search query"
              aria-autocomplete="list"
              aria-controls={showSuggestionsDropdown ? 'search-suggestions' : undefined}
              aria-expanded={showSuggestionsDropdown}
              aria-activedescendant={
                selectedSuggestionIndex >= 0
                  ? `suggestion-${selectedSuggestionIndex}`
                  : undefined
              }
            />

            {/* Clear Button */}
            {query && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-3 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded"
                aria-label="Clear search query"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Search Button (hidden but functional for form submission) */}
          <button type="submit" className="hidden" aria-hidden="true" />
        </form>

        {/* Suggestions Dropdown */}
        {showSuggestionsDropdown && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            id="search-suggestions"
            className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-10"
            role="listbox"
          >
            {suggestionsLoading && (
              <div className="p-3 flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span className="text-sm">Loading suggestions...</span>
              </div>
            )}

            {!suggestionsLoading && suggestions.map((suggestion, index) => (
              <button
                key={index}
                id={`suggestion-${index}`}
                onClick={() => {
                  setQuery(suggestion)
                  setShowSuggestionsDropdown(false)
                  onSearch(suggestion, selectedSources)
                }}
                onMouseEnter={() => setSelectedSuggestionIndex(index)}
                className={clsx(
                  'w-full text-left px-4 py-2 text-sm transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500',
                  index === selectedSuggestionIndex
                    ? 'bg-blue-100 dark:bg-blue-900 text-gray-900 dark:text-white'
                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
                role="option"
                aria-selected={index === selectedSuggestionIndex}
              >
                <Search className="w-3 h-3 inline-block mr-2 opacity-50" aria-hidden="true" />
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Source Selection */}
      <details className="text-sm">
        <summary className="cursor-pointer px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between">
          <span className="font-medium text-gray-700 dark:text-gray-200">
            {selectedSources.length === 0
              ? 'Select sources'
              : `${selectedSources.length} source${selectedSources.length === 1 ? '' : 's'} selected`}
          </span>
          <ChevronDown className="w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>

        {/* Note: Source selector should be implemented separately and integrated here */}
        <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400">
          <p>Source selection component should be integrated here</p>
        </div>
      </details>

      {/* Query Info */}
      {query && (
        <div className="text-xs text-gray-500 dark:text-gray-400 px-3">
          Press <kbd className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-700">Enter</kbd> to search
        </div>
      )}
    </div>
  )
}

export default FederatedSearchBox
