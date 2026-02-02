import { Filter, X, Search, ArrowUpDown, Sun, Snowflake, BookOpen, PartyPopper } from 'lucide-react'
import { ReadingProgramFilters } from '@/services/api'

export type SortOption = 'popular' | 'newest' | 'ending_soon' | 'alphabetical'

interface ProgramFiltersProps {
  filters: ReadingProgramFilters
  onChange: (filters: ReadingProgramFilters) => void
  searchQuery?: string
  onSearchChange?: (query: string) => void
  sortBy?: SortOption
  onSortChange?: (sort: SortOption) => void
}

const PROGRAM_TYPES = [
  { value: 'summer', label: 'Summer Reading', icon: Sun },
  { value: 'winter', label: 'Winter Reading', icon: Snowflake },
  { value: 'year_round', label: 'Year-Round', icon: BookOpen },
  { value: 'special', label: 'Special Challenge', icon: PartyPopper },
] as const

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'newest', label: 'Newest First' },
  { value: 'ending_soon', label: 'Ending Soon' },
  { value: 'alphabetical', label: 'A to Z' },
]

export default function ProgramFilters({
  filters,
  onChange,
  searchQuery = '',
  onSearchChange,
  sortBy = 'popular',
  onSortChange,
}: ProgramFiltersProps): React.ReactElement {
  const handleTypeChange = (type: string | null) => {
    const newFilters: ReadingProgramFilters = {
      ...filters,
    }
    if (type === null) {
      delete newFilters.program_type
    } else {
      newFilters.program_type = type as 'summer' | 'winter' | 'year_round' | 'special'
    }
    onChange(newFilters)
  }

  const handleActiveChange = (activeOnly: boolean) => {
    onChange({
      ...filters,
      active_only: activeOnly,
    })
  }

  const hasActiveFilters = filters.program_type || filters.active_only || searchQuery

  return (
    <div className="space-y-5">
      {/* Search */}
      {onSearchChange && (
        <div className="space-y-2">
          <label htmlFor="program-search" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
            Search Programs
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
            <input
              id="program-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 text-sm"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sort */}
      {onSortChange && (
        <div className="space-y-2">
          <label htmlFor="program-sort" className="flex items-center gap-1.5 text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            Sort By
          </label>
          <select
            id="program-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="w-full px-3 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 cursor-pointer"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <hr className="border-lsc-border dark:border-earth-700" />

      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <h2 className="font-medium text-lsc-dark dark:text-lsc-cream">Filters</h2>
      </div>

      {/* Active programs toggle */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
          Program Status
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => handleActiveChange(false)}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              !filters.active_only
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            All
          </button>
          <button
            onClick={() => handleActiveChange(true)}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              filters.active_only
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            Active
          </button>
        </div>
      </div>

      {/* Program type filter */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
          Program Type
        </label>
        <div className="space-y-1.5">
          <button
            onClick={() => handleTypeChange(null)}
            className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
              !filters.program_type
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            All Types
          </button>
          {PROGRAM_TYPES.map((type) => {
            const Icon = type.icon
            return (
              <button
                key={type.value}
                onClick={() => handleTypeChange(type.value)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors flex items-center gap-2 ${
                  filters.program_type === type.value
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {type.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Clear filters */}
      {hasActiveFilters && (
        <button
          onClick={() => {
            onChange({})
            onSearchChange?.('')
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 dark:hover:text-lsc-orange/80 transition-colors border border-lsc-orange/30 dark:border-lsc-orange-light/30 rounded-lg hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          Clear all filters
        </button>
      )}
    </div>
  )
}
