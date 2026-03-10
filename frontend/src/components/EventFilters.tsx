import { useState } from 'react'
import { Search, X, Filter, History, Tag, ChevronDown, Users, Layers } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import type { EventFilters } from '@/api/api'

// Normalize raw/snake_case categories to display names and deduplicate
const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
  'book_club': 'Book clubs', 'children': "Children's programs",
  'childrens_programs': "Children's programs", 'social': 'Community',
  'workshop': 'Workshop', 'community_meetings': 'Community meetings',
  'crafts_and_maker_events': 'Crafts and maker events',
  'movie_screenings': 'Movie screenings', 'stem_programs': 'STEM programs',
  'author_visits': 'Author visits', 'teen_programs': 'Teen programs',
  'all_ages_events': 'All-ages events', 'sports cards': 'Community', 'wnba': 'Community',
}
function deduplicateCategories(categories: string[]): { display: string; value: string }[] {
  const seen = new Map<string, string>()
  for (const cat of categories) {
    const display = CATEGORY_DISPLAY_NAMES[cat.toLowerCase()] ?? cat
    if (!seen.has(display)) seen.set(display, cat)
  }
  return Array.from(seen.entries()).map(([display, value]) => ({ display, value }))
}

interface EventFiltersProps {
  filters: EventFilters
  onChange: (filters: EventFilters) => void
  showPastEvents?: boolean
  onTogglePastEvents?: (show: boolean) => void
  availableTags?: string[]
  availableCategories?: string[]
  availableAudiences?: string[]
}

// Note: Categories and audiences are now fetched dynamically from the backend
// and passed as props to this component

const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
  'book_club': 'Book clubs', 'children': "Children's programs",
  'childrens_programs': "Children's programs", 'social': 'Community',
  'workshop': 'Workshop', 'community_meetings': 'Community meetings',
  'crafts_and_maker_events': 'Crafts and maker events',
  'movie_screenings': 'Movie screenings', 'stem_programs': 'STEM programs',
  'author_visits': 'Author visits', 'teen_programs': 'Teen programs',
  'all_ages_events': 'All-ages events', 'sports cards': 'Community', 'wnba': 'Community',
}

function deduplicateCategories(categories: string[]): { display: string; value: string }[] {
  const seen = new Map<string, string>()
  for (const cat of categories) {
    const display = CATEGORY_DISPLAY_NAMES[cat.toLowerCase()] ?? cat
    if (!seen.has(display)) seen.set(display, cat)
  }
  return Array.from(seen.entries()).map(([display, value]) => ({ display, value }))
}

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
          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-earth-600 border border-lsc-border dark:border-earth-500'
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
          className={`w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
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
  availableCategories = [],
  availableAudiences = [],
}: EventFiltersProps): React.ReactElement {
  const { t } = useTranslation()
  // Track which sections are expanded
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    category: true,
    audience: false,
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
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 space-y-4 w-full">
      {/* Header - click to collapse/expand */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-1 rounded-lg"
          aria-expanded={!isCollapsed}
          aria-controls="event-filters-body"
        >
          <Filter className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('events.filters.title')}
          </h2>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70 transition-transform ${isCollapsed ? '' : 'rotate-180'}`}
            aria-hidden="true"
          />
        </button>
        {activeFilterCount > 0 && !isCollapsed && (
          <button
            onClick={handleClearFilters}
            className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            {t('events.filters.clearAll')}
          </button>
        )}
      </div>

      {!isCollapsed && (<div id="event-filters-body" className="space-y-4">
      {/* Active Filters Pills - Show what's currently selected */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-lsc-border/50 dark:border-earth-700/50">
          {filters.search && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light">
              <Search className="w-3 h-3" aria-hidden="true" />
              "{filters.search}"
              <button
                onClick={() => clearFilter('search')}
                className="ml-1 hover:bg-earth-200 dark:hover:bg-earth-800/50 rounded-full p-0.5"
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
                className="ml-1 hover:bg-green-200 dark:bg-green-900/40 dark:hover:bg-green-800/50 rounded-full p-0.5"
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
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
        <input
          type="text"
          placeholder={t('events.filters.searchPlaceholder')}
          aria-label={t('events.filters.searchPlaceholder')}
          value={filters.search || ''}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
        />
        {filters.search && (
          <button
            onClick={() => clearFilter('search')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/40 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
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
          title={t('events.filters.filterByCategory')}
          icon={<Layers className="w-4 h-4" />}
          isExpanded={expandedSections.category}
          onToggle={() => toggleSection('category')}
          hasActiveFilter={!!filters.category}
        >
          <div className="flex flex-wrap gap-2">
            {deduplicateCategories(availableCategories).map(({ display, value }) => (
              <FilterChip
                key={value}
                label={display}
                isSelected={filters.category === value}
                onClick={() => handleCategoryClick(value)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Audience & Skill Level Section */}
        <FilterSection
          title={t('events.filters.filterByAudience')}
          icon={<Users className="w-4 h-4" />}
          isExpanded={expandedSections.audience}
          onToggle={() => toggleSection('audience')}
          hasActiveFilter={!!filters.audience}
        >
          <div className="flex flex-wrap gap-2">
            {availableAudiences.map((audience) => (
              <FilterChip
                key={audience}
                label={audience}
                isSelected={filters.audience === audience}
                onClick={() => handleAudienceClick(audience)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Tags Section */}
        {availableTags.length > 0 && (
          <FilterSection
            title={t('events.filters.filterByTag')}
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
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-earth-600 border border-lsc-border dark:border-earth-500'
            }`}
            role="switch"
            aria-checked={showPastEvents}
            aria-label={showPastEvents ? t('events.filters.showingPastEvents') : t('events.filters.showPastEvents')}
          >
            <History className="w-4 h-4" aria-hidden="true" />
            <span>{showPastEvents ? t('events.filters.showingPastEvents') : t('events.filters.showPastEvents')}</span>
          </button>
          {showPastEvents && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 ml-4">
              {t('events.filters.browsingArchive')}
            </p>
          )}
        </div>
      )}
    </div>)}
    </div>
  )
}
