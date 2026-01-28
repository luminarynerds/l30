import { Search, X, Filter } from 'lucide-react'
import type { EventFilters } from '@/services/api'

interface EventFiltersProps {
  filters: EventFilters
  onChange: (filters: EventFilters) => void
}

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'Business', label: 'Business' },
  { value: 'Makerspace', label: 'Makerspace' },
  { value: 'Workshop', label: 'Workshop' },
  { value: 'Storytime', label: 'Storytime' },
  { value: 'Book Club', label: 'Book Club' },
  { value: 'Tech Class', label: 'Tech Class' },
  { value: 'Community', label: 'Community' },
  { value: 'Reading', label: 'Reading' },
  { value: 'Other', label: 'Other' },
]

const AUDIENCES = [
  { value: '', label: 'All Audiences' },
  { value: 'Children', label: 'Children' },
  { value: 'Teens', label: 'Teens' },
  { value: 'Adults', label: 'Adults' },
  { value: 'Seniors', label: 'Seniors' },
  { value: 'Families', label: 'Families' },
  { value: 'Beginner', label: 'Beginner' },
  { value: 'All Levels', label: 'All Levels' },
  { value: 'All Ages', label: 'All Ages' },
]

export default function EventFilters({ filters, onChange }: EventFiltersProps): React.ReactElement {
  const activeFilterCount = [
    filters.category,
    filters.audience,
    filters.search,
  ].filter(Boolean).length

  const handleClearFilters = () => {
    onChange({})
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            Filters
          </h2>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            onClick={handleClearFilters}
            className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Clear All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60 dark:text-lsc-cream/80" />
          <input
            type="text"
            placeholder="Search events..."
            value={filters.search || ''}
            onChange={(e) => { const rest = { ...filters }; delete rest.search; onChange(e.target.value ? { ...rest, search: e.target.value } : rest); }}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream placeholder-earth-600 dark:text-lsc-cream/70 dark:placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          />
        </div>

        {/* Category Dropdown */}
        <div>
          <label htmlFor="event-category-filter" className="sr-only">Filter by category</label>
          <select
            id="event-category-filter"
            value={filters.category || ''}
            onChange={(e) => { const rest = { ...filters }; delete rest.category; onChange(e.target.value ? { ...rest, category: e.target.value } : rest); }}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Audience Dropdown */}
        <div>
          <label htmlFor="event-audience-filter" className="sr-only">Filter by audience</label>
          <select
            id="event-audience-filter"
            value={filters.audience || ''}
            onChange={(e) => { const rest = { ...filters }; delete rest.audience; onChange(e.target.value ? { ...rest, audience: e.target.value } : rest); }}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          >
            {AUDIENCES.map((aud) => (
              <option key={aud.value} value={aud.value}>
                {aud.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
