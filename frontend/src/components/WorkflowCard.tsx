/**
 * WorkflowCard Component
 * Container for multi-step processes with priority levels, time estimates, and completion tracking
 * Wraps StepByStepGuide with collapsible interface and visual priority indicators
 */

import React, { useState } from 'react'
import { Clock, ChevronDown, Star } from 'lucide-react'
import { clsx } from '../utils/helpers'
import { StepByStepGuide, type Step } from './StepByStepGuide'

export type WorkflowPriority = 'essential' | 'recommended' | 'optional'

interface WorkflowCardProps {
  id: string
  title: string
  description: string
  steps: Step[]
  priority?: WorkflowPriority
  estimatedTime: string // e.g., "10 minutes", "30-45 minutes"
  onStepChange?: (stepIndex: number) => void
  markedComplete?: string[]
  onMarkComplete?: (stepId: string) => void
  isExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}

/**
 * Priority badge component
 */
function PriorityBadge({
  priority,
}: {
  priority: WorkflowPriority
}): React.ReactElement | null {
  if (priority === 'optional' || priority === 'recommended') {
    return null
  }

  return (
    <div className="flex items-center gap-1 px-3 py-1 bg-brand-accent/20 dark:bg-brand-accent/30 rounded-full">
      <Star className="w-4 h-4 text-brand-accent dark:text-brand-accent-light fill-current" aria-hidden="true" />
      <span className="text-xs font-semibold text-brand-accent dark:text-brand-accent-light uppercase tracking-wide">
        Start Here
      </span>
    </div>
  )
}

/**
 * Header section of the workflow card
 */
function WorkflowHeader({
  title,
  description,
  priority,
  estimatedTime,
  isExpanded,
  onToggle,
}: {
  title: string
  description: string
  priority: WorkflowPriority
  estimatedTime: string
  isExpanded: boolean
  onToggle: () => void
}): React.ReactElement {
  const isEssential = priority === 'essential'

  return (
    <button
      onClick={onToggle}
      className={clsx(
        'w-full px-6 py-4 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent rounded-t-2xl hover:bg-brand-surface/5 dark:hover:bg-brand-surface/50',
        isEssential
          ? 'border-b-4 border-brand-accent bg-brand-cream dark:bg-brand-surface/40'
          : 'border-b border-brand-border dark:border-brand-surface/50'
      )}
      aria-expanded={isExpanded}
      aria-controls={`workflow-steps-${title.replace(/\+/g, '-').toLowerCase()}`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Header content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              {title}
            </h2>
            <PriorityBadge priority={priority} />
          </div>

          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3 line-clamp-2">
            {description}
          </p>

          {/* Time estimate */}
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium text-brand-dark dark:text-brand-cream">
              {estimatedTime}
            </span>
          </div>
        </div>

        {/* Expand/collapse chevron */}
        <div className="flex-shrink-0 pt-1">
          <ChevronDown
            className={clsx(
              'w-6 h-6 text-brand-dark dark:text-brand-cream transition-transform duration-200',
              isExpanded && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </div>
      </div>
    </button>
  )
}

/**
 * WorkflowCard - Main component combining header and steps
 * Supports collapsible interface with time estimates and priority indicators
 */
export function WorkflowCard({
  id,
  title,
  description,
  steps,
  priority = 'optional',
  estimatedTime,
  onStepChange,
  markedComplete = [],
  onMarkComplete,
  isExpanded = false,
  onExpandedChange,
}: WorkflowCardProps): React.ReactElement {
  const [localExpanded, setLocalExpanded] = useState(isExpanded)

  const handleToggle = () => {
    const newState = !localExpanded
    setLocalExpanded(newState)
    onExpandedChange?.(newState)
  }

  const cardId = id || title.replace(/\s+/g, '-').toLowerCase()

  return (
    <article
      className={clsx(
        'rounded-xl shadow-sm transition-all duration-200 overflow-hidden border border-brand-border dark:border-brand-surface/50',
        'bg-brand-white dark:bg-earth-800 hover:shadow-md'
      )}
      id={cardId}
    >
      {/* Card header - always visible */}
      <WorkflowHeader
        title={title}
        description={description}
        priority={priority}
        estimatedTime={estimatedTime}
        isExpanded={localExpanded}
        onToggle={handleToggle}
      />

      {/* Card content - collapsible */}
      {localExpanded && (
        <div
          id={`workflow-steps-${cardId}`}
          className="px-6 py-4 bg-brand-white dark:bg-earth-800 border-t border-brand-border dark:border-brand-surface/50 animate-in fade-in duration-200"
          role="region"
          aria-label={`Steps for ${title}`}
        >
          <StepByStepGuide
            steps={steps}
            onStepChange={onStepChange}
            markedComplete={markedComplete}
            onMarkComplete={onMarkComplete}
          />
        </div>
      )}
    </article>
  )
}

export default WorkflowCard
