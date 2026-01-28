import { Filter, X } from 'lucide-react'
import { ReadingProgramFilters } from '@/services/api'

interface ProgramFiltersProps {
  filters: ReadingProgramFilters
  onChange: (filters: ReadingProgramFilters) => void
}

const PROGRAM_TYPES = [
  { value: 'summer', label: '☀️ Summer Reading' },
  { value: 'winter', label: '❄️ Winter Reading' },
  { value: 'year_round', label: '📚 Year-Round' },
  { value: 'special', label: '🎉 Special Challenge' },
] as const

export default function ProgramFilters({ filters, onChange }: ProgramFiltersProps): React.ReactElement {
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

  const hasActiveFilters = filters.program_type || filters.active_only

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Filters</h3>
      </div>

      {/* Active programs toggle */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
          Program Status
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => handleActiveChange(false)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              !filters.active_only
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            All Programs
          </button>
          <button
            onClick={() => handleActiveChange(true)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              filters.active_only
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            Active Only
          </button>
        </div>
      </div>

      {/* Program type filter */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
          Program Type
        </label>
        <div className="space-y-2">
          <button
            onClick={() => handleTypeChange(null)}
            className={`w-full px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors ${
              !filters.program_type
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
            }`}
          >
            All Types
          </button>
          {PROGRAM_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => handleTypeChange(type.value)}
              className={`w-full px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors ${
                filters.program_type === type.value
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/80'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clear filters */}
      {hasActiveFilters && (
        <button
          onClick={() => onChange({})}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 dark:hover:text-lsc-orange/80 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          Clear all filters
        </button>
      )}
    </div>
  )
}
