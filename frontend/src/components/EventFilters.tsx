import { useState } from 'react'
import { Search, X, Filter, History, Tag, ChevronDown, Users, Layers, GraduationCap } from 'lucide-react'
import type { EventFilters } from '@/services/api'

interface EventFiltersProps {
  filters: EventFilters
  onChange: (filters: EventFilters) => void
  showPastEvents?: boolean
  onTogglePastEvents?: (show: boolean) => void
  availableTags?: string[]
}

const CATEGORIES = [
  'Business',
  'Makerspace',
  'Workshop',
  'Storytime',
  'Book Club',
  'Tech Class',
  'Community',
  'Reading',
  'Other',
]

// Separated: Age-based audiences
const AUDIENCES = [
  'Children',
  'Teens',
  'Adults',
  'Seniors',
  'Families',
  'All Ages',
]

// Separated: Skill levels (previously mixed with audiences)
const SKILL_LEVELS = [
  'Beginner',
  'All Levels',
]

// Chip component for filter selection
interface FilterChipProps {
  label: string
  isSelected: boolean
  onClick: () => void
}

function FilterChip({ label, isSelected, onClick }: FilterChipProps): React.ReactElement {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-1 ${
        isSelected
          ? 'bg-lsc-orange text-white shadow-sm'
          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-earth-600 border border-lsc-border dark:border-earth-600'
      }`}
      aria-pressed={isSelected}
    >
      {label}
      {isSelected && (
        <X className="w-3 h-3 ml-1.5 inline-block" aria-hidden="true" />
      )}
    </button>
  )
}

// Expandable filter section
interface FilterSectionProps {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  isExpanded: boolean
  onToggle: () => void
  hasActiveFilter?: boolean
}

function FilterSection({ title, icon, children, isExpanded, onToggle, hasActiveFilter }: FilterSectionProps): React.ReactElement {
  return (
    <div className="border-b border-lsc-border/50 dark:border-earth-700/50 last:border-b-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-2 text-left focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-inset rounded-lg"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-2">
          <span className="text-lsc-orange dark:text-lsc-orange-light">{icon}</span>
          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{title}</span>
          {hasActiveFilter && (
            <span className="w-2 h-2 rounded-full bg-lsc-orange animate-pulse" aria-label="Filter active" />
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {isExpanded && (
        <div className="pb-3 pt-1">
          {children}
        </div>
      )}
    </div>
  )
}

export default function EventFilters({
  filters,
  onChange,
  showPastEvents = false,
  onTogglePastEvents,
  availableTags = [],
}: EventFiltersProps): React.ReactElement {
  // Track which sections are expanded
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    category: true,
    audience: false,
    level: false,
    tags: false,
  })

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  const activeFilterCount = [
    filters.category,
    filters.audience,
    filters.search,
    filters.tag,
  ].filter(Boolean).length

  const handleClearFilters = () => {
    onChange({})
  }

  const handleCategoryClick = (category: string) => {
    const rest = { ...filters }
    if (filters.category === category) {
      delete rest.category
    } else {
      rest.category = category
    }
    onChange(rest)
  }

  const handleAudienceClick = (audience: string) => {
    const rest = { ...filters }
    if (filters.audience === audience) {
      delete rest.audience
    } else {
      rest.audience = audience
    }
    onChange(rest)
  }

  const handleTagClick = (tag: string) => {
    const rest = { ...filters }
    if (filters.tag === tag) {
      delete rest.tag
    } else {
      rest.tag = tag
    }
    onChange(rest)
  }

  const handleSearchChange = (value: string) => {
    const rest = { ...filters }
    if (value) {
      rest.search = value
    } else {
      delete rest.search
    }
    onChange(rest)
  }

  const clearFilter = (filterKey: 'category' | 'audience' | 'tag' | 'search') => {
    const rest = { ...filters }
    delete rest[filterKey]
    onChange(rest)
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl p-4 space-y-4 w-full">
      {/* Header */}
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
            className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Clear All
          </button>
        )}
      </div>

      {/* Active Filters Pills - Show what's currently selected */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-lsc-border/50 dark:border-earth-700/50">
          {filters.search && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
              <Search className="w-3 h-3" aria-hidden="true" />
              "{filters.search}"
              <button
                onClick={() => clearFilter('search')}
                className="ml-1 hover:bg-blue-200 dark:hover:bg-blue-800/50 rounded-full p-0.5"
                aria-label={`Remove search filter: ${filters.search}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.category && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
              <Layers className="w-3 h-3" aria-hidden="true" />
              {filters.category}
              <button
                onClick={() => clearFilter('category')}
                className="ml-1 hover:bg-purple-200 dark:hover:bg-purple-800/50 rounded-full p-0.5"
                aria-label={`Remove category filter: ${filters.category}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.audience && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
              <Users className="w-3 h-3" aria-hidden="true" />
              {filters.audience}
              <button
                onClick={() => clearFilter('audience')}
                className="ml-1 hover:bg-green-200 dark:hover:bg-green-800/50 rounded-full p-0.5"
                aria-label={`Remove audience filter: ${filters.audience}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.tag && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
              <Tag className="w-3 h-3" aria-hidden="true" />
              {filters.tag}
              <button
                onClick={() => clearFilter('tag')}
                className="ml-1 hover:bg-amber-200 dark:hover:bg-amber-800/50 rounded-full p-0.5"
                aria-label={`Remove tag filter: ${filters.tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />
        <input
          type="text"
          placeholder="Search events..."
          value={filters.search || ''}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
        />
        {filters.search && (
          <button
            onClick={() => clearFilter('search')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-dark dark:hover:text-lsc-cream"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Sections */}
      <div className="space-y-1">
        {/* Category Section */}
        <FilterSection
          title="Category"
          icon={<Layers className="w-4 h-4" />}
          isExpanded={expandedSections.category}
          onToggle={() => toggleSection('category')}
          hasActiveFilter={!!filters.category}
        >
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <FilterChip
                key={category}
                label={category}
                isSelected={filters.category === category}
                onClick={() => handleCategoryClick(category)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Audience Section (Age Groups) */}
        <FilterSection
          title="Audience"
          icon={<Users className="w-4 h-4" />}
          isExpanded={expandedSections.audience}
          onToggle={() => toggleSection('audience')}
          hasActiveFilter={AUDIENCES.includes(filters.audience || '')}
        >
          <div className="flex flex-wrap gap-2">
            {AUDIENCES.map((audience) => (
              <FilterChip
                key={audience}
                label={audience}
                isSelected={filters.audience === audience}
                onClick={() => handleAudienceClick(audience)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Skill Level Section */}
        <FilterSection
          title="Skill Level"
          icon={<GraduationCap className="w-4 h-4" />}
          isExpanded={expandedSections.level}
          onToggle={() => toggleSection('level')}
          hasActiveFilter={SKILL_LEVELS.includes(filters.audience || '')}
        >
          <div className="flex flex-wrap gap-2">
            {SKILL_LEVELS.map((level) => (
              <FilterChip
                key={level}
                label={level}
                isSelected={filters.audience === level}
                onClick={() => handleAudienceClick(level)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Tags Section */}
        {availableTags.length > 0 && (
          <FilterSection
            title="Tags"
            icon={<Tag className="w-4 h-4" />}
            isExpanded={expandedSections.tags}
            onToggle={() => toggleSection('tags')}
            hasActiveFilter={!!filters.tag}
          >
            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => (
                <FilterChip
                  key={tag}
                  label={tag}
                  isSelected={filters.tag === tag}
                  onClick={() => handleTagClick(tag)}
                />
              ))}
            </div>
          </FilterSection>
        )}
      </div>

      {/* Past Events Toggle */}
      {onTogglePastEvents && (
        <div className="flex items-center justify-between pt-3 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={() => onTogglePastEvents(!showPastEvents)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
              showPastEvents
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-earth-600 border border-lsc-border dark:border-earth-600'
            }`}
            role="switch"
            aria-checked={showPastEvents}
            aria-label={showPastEvents ? 'Showing past events' : 'Show past events'}
          >
            <History className="w-4 h-4" aria-hidden="true" />
            <span>{showPastEvents ? 'Showing Past Events' : 'Show Past Events'}</span>
          </button>
          {showPastEvents && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 ml-4">
              Browsing historical events from the archive
            </p>
          )}
        </div>
      )}
    </div>
  )
}
