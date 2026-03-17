import React from 'react'
import { Search, Loader2, X } from 'lucide-react'
import { type SearchSuggestion } from '@/api/pg-search-api'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'

interface CatalogSearchBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  onSubmit: (e: React.FormEvent) => void
  onClearSearch: () => void
  suggestions: SearchSuggestion[]
  showSuggestions: boolean
  onShowSuggestionsChange: (show: boolean) => void
  selectedSuggestionIndex: number
  onSelectedSuggestionIndexChange: (index: number) => void
  onSuggestionSelect: (suggestion: SearchSuggestion) => void
  searchInputRef: React.RefObject<HTMLInputElement>
  suggestionsRef: React.RefObject<HTMLDivElement>
  isLoading: boolean
  reduceMotion: boolean
}

export default function CatalogSearchBar({
  searchQuery,
  onSearchChange,
  onSubmit,
  onClearSearch,
  suggestions,
  showSuggestions,
  onShowSuggestionsChange,
  selectedSuggestionIndex,
  onSelectedSuggestionIndexChange,
  onSuggestionSelect,
  searchInputRef,
  suggestionsRef,
  isLoading,
  reduceMotion,
}: CatalogSearchBarProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky top-0 z-40 bg-brand-cream dark:bg-brand-dark px-6 py-4 border-b border-brand-border dark:border-earth-700 shadow-sm">
      <div ref={suggestionsRef} className="max-w-[720px] mx-auto relative">
      <form onSubmit={onSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/80 dark:text-brand-cream/90" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value)
              onShowSuggestionsChange(true)
              onSelectedSuggestionIndexChange(-1)
            }}
            onFocus={() => onShowSuggestionsChange(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (selectedSuggestionIndex >= 0 && suggestions[selectedSuggestionIndex]) {
                  e.preventDefault()
                  onSuggestionSelect(suggestions[selectedSuggestionIndex])
                } else {
                  onSubmit(e)
                }
                onShowSuggestionsChange(false)
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                onSelectedSuggestionIndexChange(Math.min(selectedSuggestionIndex + 1, suggestions.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                onSelectedSuggestionIndexChange(Math.max(selectedSuggestionIndex - 1, -1))
              } else if (e.key === 'Escape') {
                onShowSuggestionsChange(false)
              }
            }}
            maxLength={1000}
            placeholder={t('catalog.searchPlaceholder')}
            aria-label={t('catalog.searchAriaLabel')}
            aria-autocomplete="list"
            aria-controls="catalog-suggestions"
            aria-expanded={showSuggestions && suggestions.length > 0}
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-600 dark:placeholder-earth-400 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream p-2 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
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
            'px-8 py-3 min-h-[48px] rounded-xl bg-brand-accent hover:bg-brand-accent/90 dark:bg-brand-accent dark:hover:bg-brand-accent/80 text-white font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all disabled:opacity-50 touch-manipulation',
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
          className="absolute left-0 right-0 top-full mt-1 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl shadow-lg z-50 overflow-hidden max-h-[320px] overflow-y-auto"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={`${suggestion.title}-${suggestion.author}-${index}`}
              onClick={() => onSuggestionSelect(suggestion)}
              className={clsx(
                'flex items-center gap-3 w-full px-4 py-3 text-left text-sm transition-colors',
                'hover:bg-brand-cream dark:hover:bg-earth-700',
                'focus:outline-none focus:bg-brand-cream dark:focus:bg-earth-700',
                index === selectedSuggestionIndex && 'bg-brand-cream dark:bg-earth-700'
              )}
              role="option"
              aria-selected={index === selectedSuggestionIndex}
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-brand-dark dark:text-brand-cream truncate">{suggestion.title}</p>
                {suggestion.suggestion_type === 'title' && suggestion.author && (
                  <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 truncate">{suggestion.author}</p>
                )}
                {suggestion.suggestion_type === 'author' && suggestion.book_count && (
                  <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">{suggestion.book_count} items</p>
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
      <div className="max-w-[720px] mx-auto text-center pt-[6px] text-sm text-brand-dark/80 dark:text-brand-cream/80 mt-1">
        {t('catalog.tipPrefix')}{' '}
        <kbd className="px-1 py-0.5 bg-brand-cream dark:bg-earth-700 border border-brand-border dark:border-earth-600 rounded text-xs">/</kbd>{' '}
        {t('catalog.tipSearch')}{' '}
        <kbd className="px-1 py-0.5 bg-brand-cream dark:bg-earth-700 border border-brand-border dark:border-earth-600 rounded text-xs">f</kbd>{' '}
        {t('catalog.tipFilters')}{' '}
        <kbd className="px-1 py-0.5 bg-brand-cream dark:bg-earth-700 border border-brand-border dark:border-earth-600 rounded text-xs">q</kbd>{' '}
        {t('catalog.tipQuietMode')}
      </div>
    </div>
  )
}
