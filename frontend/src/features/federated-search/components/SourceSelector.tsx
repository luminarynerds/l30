/**
 * SourceSelector Component
 *
 * Allows users to select which search sources to query
 * Shows source status and configuration options
 */

import React, { useState, useEffect } from 'react'
import { Check, AlertCircle, Zap } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import * as api from '../services/federatedSearchApi'
import type { SearchSource, SearchSourceConfig } from '../types/federated-search.types'

// ==================== Types ====================

interface SourceSelectorProps {
  /** Currently selected sources */
  selectedSources: SearchSource[]
  /** Called when selection changes */
  onSelectionChange: (sources: SearchSource[]) => void
  /** Show all sources or only enabled ones */
  showAllSources?: boolean
  /** CSS class name */
  className?: string
  /** Authentication token for API calls */
  token?: string
}

// ==================== Component ====================

/**
 * SourceSelector Component
 *
 * Checkbox group for selecting search sources with real-time status.
 * Shows source descriptions and estimated response times.
 *
 * Accessibility:
 * - Proper checkbox ARIA labels
 * - Grouped checkbox fieldset
 * - Keyboard navigable
 * - Status indicators with text
 * - Focus management
 *
 * @example
 * <SourceSelector
 *   selectedSources={['local-catalog']}
 *   onSelectionChange={(sources) => handleSourceChange(sources)}
 * />
 */
export function SourceSelector({
  selectedSources,
  onSelectionChange,
  showAllSources = false,
  className,
  token,
}: SourceSelectorProps): React.ReactElement {
  const [sources, setSources] = useState<SearchSourceConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch available sources
  useEffect(() => {
    let isMounted = true

    const fetchSources = async () => {
      try {
        setLoading(true)
        const availableSources = await api.getAvailableSources(token)
        if (isMounted) {
          setSources(availableSources)
          setError(null)
        }
      } catch (_err) {
        if (isMounted) {
          setError('Failed to load sources')
          setSources([])
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchSources()

    return () => {
      isMounted = false
    }
  }, [token])

  const visibleSources = showAllSources ? sources : sources.filter(s => s.enabled)

  if (loading) {
    return (
      <div className={clsx('space-y-2', className)}>
        <div className="text-sm font-medium text-earth-700 dark:text-earth-200">Search Sources</div>
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-earth-200 dark:bg-earth-700 rounded motion-safe:animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={clsx('space-y-2', className)}>
        <div className="text-sm font-medium text-earth-700 dark:text-earth-200">Search Sources</div>
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      </div>
    )
  }

  const toggleSource = (source: SearchSource) => {
    if (selectedSources.includes(source)) {
      onSelectionChange(selectedSources.filter(s => s !== source))
    } else {
      onSelectionChange([...selectedSources, source])
    }
  }

  const selectAll = () => {
    onSelectionChange(visibleSources.map(s => s.id))
  }

  const selectNone = () => {
    onSelectionChange([])
  }

  return (
    <fieldset className={clsx('space-y-3', className)}>
      <legend className="text-sm font-semibold text-earth-900 dark:text-white">Search Sources</legend>

      {/* Select All/None Buttons */}
      <div className="flex gap-2">
        <button
          onClick={selectAll}
          className="text-xs px-2 py-1 rounded text-brand-accent dark:text-brand-accent-light hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2"
          aria-label="Select all sources"
        >
          All
        </button>
        <button
          onClick={selectNone}
          className="text-xs px-2 py-1 rounded text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 focus:outline-none focus:ring-2 focus:ring-earth-500 focus:ring-offset-2"
          aria-label="Deselect all sources"
        >
          None
        </button>
      </div>

      {/* Source Checkboxes */}
      <div className="space-y-2 border-t border-earth-200 dark:border-earth-700 pt-3">
        {visibleSources.map(source => (
          <SourceCheckbox
            key={source.id}
            source={source}
            isSelected={selectedSources.includes(source.id)}
            onChange={() => toggleSource(source.id)}
          />
        ))}
      </div>

      {/* Selected Count */}
      <div className="text-xs text-earth-600 dark:text-earth-300 pt-2 border-t border-earth-200 dark:border-earth-700">
        {selectedSources.length === 0
          ? 'No sources selected'
          : `${selectedSources.length} source${selectedSources.length === 1 ? '' : 's'} selected`}
      </div>
    </fieldset>
  )
}

// ==================== Subcomponent ====================

interface SourceCheckboxProps {
  source: SearchSourceConfig
  isSelected: boolean
  onChange: () => void
}

/**
 * Individual source checkbox
 *
 * @internal
 */
function SourceCheckbox({ source, isSelected, onChange }: SourceCheckboxProps): React.ReactElement {
  return (
    <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800/50 cursor-pointer transition-colors">
      {/* Checkbox */}
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onChange}
        className="w-4 h-4 mt-0.5 rounded border-earth-300 dark:border-earth-500 text-brand-accent dark:text-brand-accent-light focus:ring-2 focus:ring-brand-accent cursor-pointer"
        aria-label={`Include ${source.name} in search`}
        aria-describedby={`source-desc-${source.id}`}
      />

      {/* Source Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-earth-900 dark:text-white">{source.name}</span>

          {/* Status Badge */}
          {!source.enabled && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-earth-100 dark:bg-earth-800 text-earth-600 dark:text-earth-300">
              <AlertCircle className="w-3 h-3" aria-hidden="true" />
              Disabled
            </span>
          )}
          {source.requiresAuth && (
            <span
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"
              title="Requires authentication"
            >
              <Zap className="w-3 h-3" aria-hidden="true" />
              Auth
            </span>
          )}
        </div>

        {/* Description */}
        <p id={`source-desc-${source.id}`} className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">
          {source.description}
        </p>

        {/* Metadata */}
        <div className="flex items-center justify-between mt-1.5 text-xs text-earth-600 dark:text-earth-300">
          <span>Avg. confidence: {source.averageConfidence}%</span>
          <span>~{source.estimatedResponseTime}ms</span>
        </div>
      </div>

      {/* Checkmark */}
      {isSelected && <Check className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />}
    </label>
  )
}

export default SourceSelector
