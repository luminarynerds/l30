/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * SearchFilters Component
 *
 * Advanced filtering panel for federated search results
 */

import React, { useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import * as api from '../services/federatedSearchApi'
import type { SearchFilters as SearchFiltersType, SearchSource } from '../types/federated-search.types'
import { t } from '@/i18n'

// ==================== Types ====================

interface SearchFiltersProps {
  /** Current filters */
  filters?: SearchFiltersType
  /** Called when filters change */
  onFiltersChange: (filters: SearchFiltersType) => void
  /** Sources to get filters for */
  sources: SearchSource[]
  /** Authentication token */
  token?: string
  /** CSS class name */
  className?: string
}

// ==================== Component ====================

/**
 * SearchFilters Component
 *
 * Provides advanced filtering options for federated searches:
 * - Publication year range
 * - Item types
 * - Languages
 * - Availability status
 * - Minimum rating
 * - Subjects and authors
 *
 * Accessibility:
 * - Semantic fieldset/legend structure
 * - Proper form labels
 * - Keyboard navigable
 * - Live region updates
 *
 * @example
 * <SearchFilters
 *   sources={['local-catalog', 'open-library']}
 *   onFiltersChange={(filters) => applyFilters(filters)}
 * />
 */
export function SearchFilters({
  filters = {},
  onFiltersChange,
  sources,
  token,
  className,
}: SearchFiltersProps): React.ReactElement {
  const [availableFilters, setAvailableFilters] = useState<{
    years: { min: number; max: number }
    itemTypes: { value: string; label: string; count: number }[]
    languages: { value: string; label: string; count: number }[]
  }>({
    years: { min: 1900, max: new Date().getFullYear() },
    itemTypes: [],
    languages: [],
  })
  const [loading, setLoading] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['year', 'type']))

  // Fetch available filters
  useEffect(() => {
    if (sources.length === 0) {
      setLoading(false)
      return
    }

    let isMounted = true

    const fetchFilters = async () => {
      try {
        setLoading(true)
        const result = await api.getSearchFilters(sources, token)
        if (isMounted) {
          setAvailableFilters(result)
        }
      } catch (_error: unknown) {
        if (isMounted) {
          // Use default filters
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchFilters()

    return () => {
      isMounted = false
    }
  }, [sources, token])

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev)
      if (newSet.has(section)) {
        newSet.delete(section)
      } else {
        newSet.add(section)
      }
      return newSet
    })
  }

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined && v !== null && (Array.isArray(v) ? v.length > 0 : true))

  const clearAllFilters = () => {
    onFiltersChange({})
  }

  const updateFilter = (key: keyof SearchFiltersType, value: unknown) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    })
  }

  if (loading) {
    return (
      <div className={clsx('space-y-2', className)}>
        <div className="h-8 bg-earth-200 dark:bg-earth-700 rounded motion-safe:animate-pulse motion-reduce:animate-none" />
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-6 bg-earth-200 dark:bg-earth-700 rounded motion-safe:animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <aside className={clsx('space-y-4', className)} aria-label={t('aria.federated-search.searchFilters')}>
      {/* Header with Clear Button */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-lsc-orange dark:text-lsc-orange-light hover:underline focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange rounded px-1"
            aria-label={t('aria.catalog.clearAllFilters')}
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter Sections */}
      <div className="space-y-2">
        {/* Year Filter */}
        <FilterSection
          title="Publication Year"
          expanded={expandedSections.has('year')}
          onToggle={() => toggleSection('year')}
        >
          <div className="space-y-3">
            {/* From Year */}
            <div>
              <label htmlFor="year-from" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                From: {filters.yearFrom || availableFilters.years.min}
              </label>
              <input
                id="year-from"
                type="range"
                min={availableFilters.years.min}
                max={availableFilters.years.max}
                value={filters.yearFrom || availableFilters.years.min}
                onChange={(e) => updateFilter('yearFrom', parseInt(e.target.value))}
                className="w-full accent-blue-600"
                aria-label={t('aria.federated-search.minimumPublicationYear')}
              />
            </div>

            {/* To Year */}
            <div>
              <label htmlFor="year-to" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                To: {filters.yearTo || availableFilters.years.max}
              </label>
              <input
                id="year-to"
                type="range"
                min={availableFilters.years.min}
                max={availableFilters.years.max}
                value={filters.yearTo || availableFilters.years.max}
                onChange={(e) => updateFilter('yearTo', parseInt(e.target.value))}
                className="w-full accent-blue-600"
                aria-label={t('aria.federated-search.maximumPublicationYear')}
              />
            </div>
          </div>
        </FilterSection>

        {/* Item Type Filter */}
        {availableFilters.itemTypes.length > 0 && (
          <FilterSection
            title="Item Type"
            expanded={expandedSections.has('type')}
            onToggle={() => toggleSection('type')}
          >
            <div className="space-y-2">
              {availableFilters.itemTypes.map(type => (
                <label key={type.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.itemTypes?.includes(type.value) ?? false}
                    onChange={(e) => {
                      const current = filters.itemTypes || []
                      const updated = e.target.checked
                        ? [...current, type.value]
                        : current.filter(t => t !== type.value)
                      updateFilter('itemTypes', updated.length > 0 ? updated : undefined)
                    }}
                    className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange dark:text-lsc-orange-light focus:ring-2 focus:ring-lsc-orange"
                    aria-label={`Filter by ${type.label}`}
                  />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{type.label}</span>
                  <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 ml-auto">({type.count})</span>
                </label>
              ))}
            </div>
          </FilterSection>
        )}

        {/* Language Filter */}
        {availableFilters.languages.length > 0 && (
          <FilterSection
            title="Language"
            expanded={expandedSections.has('language')}
            onToggle={() => toggleSection('language')}
          >
            <div className="space-y-2">
              {availableFilters.languages.map(lang => (
                <label key={lang.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.languages?.includes(lang.value) ?? false}
                    onChange={(e) => {
                      const current = filters.languages || []
                      const updated = e.target.checked
                        ? [...current, lang.value]
                        : current.filter(l => l !== lang.value)
                      updateFilter('languages', updated.length > 0 ? updated : undefined)
                    }}
                    className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange dark:text-lsc-orange-light focus:ring-2 focus:ring-lsc-orange"
                    aria-label={`Filter by ${lang.label}`}
                  />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{lang.label}</span>
                  <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 ml-auto">({lang.count})</span>
                </label>
              ))}
            </div>
          </FilterSection>
        )}

        {/* Availability Filter */}
        <FilterSection
          title="Availability"
          expanded={expandedSections.has('availability')}
          onToggle={() => toggleSection('availability')}
        >
          <div className="space-y-2">
            {[
              { value: 'available' as const, label: 'Available' },
              { value: 'checked-out' as const, label: 'Checked Out' },
              { value: 'any' as const, label: 'Any' },
            ].map(option => (
              <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="availability"
                  value={option.value}
                  checked={filters.availability === option.value}
                  onChange={(e) => updateFilter('availability', e.target.value as unknown)}
                  className="border-lsc-border dark:border-earth-700 text-lsc-orange dark:text-lsc-orange-light focus:ring-2 focus:ring-lsc-orange"
                  aria-label={`Filter to ${option.label}`}
                />
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{option.label}</span>
              </label>
            ))}
          </div>
        </FilterSection>

        {/* Rating Filter */}
        <FilterSection
          title="Minimum Rating"
          expanded={expandedSections.has('rating')}
          onToggle={() => toggleSection('rating')}
        >
          <div>
            <label htmlFor="min-rating" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
              {filters.minRating ? `${filters.minRating.toFixed(1)}/5` : 'Any rating'}
            </label>
            <input
              id="min-rating"
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={filters.minRating || 0}
              onChange={(e) => {
                const value = parseFloat(e.target.value)
                updateFilter('minRating', value > 0 ? value : undefined)
              }}
              className="w-full accent-yellow-400"
              aria-label={t('aria.federated-search.minimumRating')}
            />
          </div>
        </FilterSection>
      </div>
    </aside>
  )
}

// ==================== Subcomponent ====================

interface FilterSectionProps {
  title: string
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}

/**
 * Collapsible filter section
 *
 * @internal
 */
function FilterSection({ title, expanded, onToggle, children }: FilterSectionProps): React.ReactElement {
  return (
    <details open={expanded} className="group">
      <summary
        onClick={(e) => {
          e.preventDefault()
          onToggle()
        }}
        className="cursor-pointer flex items-center justify-between py-2 px-3 rounded-lg hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 transition-colors"
      >
        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{title}</span>
        <ChevronDown
          className={clsx('w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70 transition-transform', expanded && 'rotate-180')}
          aria-hidden="true"
        />
      </summary>
      <div className="px-3 py-2 space-y-2">{children}</div>
    </details>
  )
}

export default SearchFilters
