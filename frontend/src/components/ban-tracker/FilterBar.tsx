/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Filter, Search, X } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { US_STATES_MAP, SOURCE_LABELS, formatReason } from './ban-tracker-data'
import type { StateCount, TypeCount, ReasonCount } from './types'

export function FilterBar({
  states,
  banTypes,
  reasonCategories,
  selectedState,
  selectedBanType,
  selectedReason,
  selectedSource,
  searchQuery,
  onStateChange,
  onBanTypeChange,
  onReasonChange,
  onSourceChange,
  onSearchChange,
  onClearFilters,
  hasActiveFilters,
}: {
  states: StateCount[]
  banTypes: TypeCount[]
  reasonCategories: ReasonCount[]
  selectedState: string
  selectedBanType: string
  selectedReason: string
  selectedSource: string
  searchQuery: string
  onStateChange: (val: string) => void
  onBanTypeChange: (val: string) => void
  onReasonChange: (val: string) => void
  onSourceChange: (val: string) => void
  onSearchChange: (val: string) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
}): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Filter className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <span className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Filters</span>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="ml-auto inline-flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
            aria-label={t('aria.catalog.clearAllFilters')}
          >
            <X className="w-3 h-3" aria-hidden="true" />
            Clear all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Search */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('publicBanTracker.searchTitleOrAuthor')}
            className="w-full pl-9 pr-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-400 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            aria-label={t('publicBanTracker.searchByTitleOrAuthor')}
          />
        </div>

        {/* State filter */}
        <select
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('aria.publicBanTracker.filterByState')}
        >
          <option value="">All States</option>
          {states
            .sort((a, b) => a.state.localeCompare(b.state))
            .map((s) => (
              <option key={s.state} value={s.state}>
                {US_STATES_MAP[s.state] ?? s.state} ({s.count})
              </option>
            ))}
        </select>

        {/* Ban type filter */}
        <select
          value={selectedBanType}
          onChange={(e) => onBanTypeChange(e.target.value)}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('publicBanTracker.filterByBanType')}
        >
          <option value="">All Types</option>
          {banTypes.map((t) => (
            <option key={t.ban_type} value={t.ban_type}>
              {t.ban_type.charAt(0) + t.ban_type.slice(1).toLowerCase()} ({t.count})
            </option>
          ))}
        </select>

        {/* Reason filter */}
        <select
          value={selectedReason}
          onChange={(e) => onReasonChange(e.target.value)}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('publicBanTracker.filterByReasonCategory')}
        >
          <option value="">All Reasons</option>
          {reasonCategories
            .sort((a, b) => a.reason_category.localeCompare(b.reason_category))
            .map((r) => (
              <option key={r.reason_category} value={r.reason_category}>
                {formatReason(r.reason_category)} ({r.count})
              </option>
            ))}
        </select>

        {/* Source filter */}
        <select
          value={selectedSource}
          onChange={(e) => onSourceChange(e.target.value)}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('aria.publicBanTracker.filterBySource')}
        >
          <option value="">All Sources</option>
          {Object.entries(SOURCE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
