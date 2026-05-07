/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

interface ProgressiveDisclosureProps {
  /** Title shown in the header */
  title: string
  /** Optional description/subtitle */
  description?: string
  /** Content to show when expanded */
  children: ReactNode
  /** Start expanded (default: false) */
  defaultExpanded?: boolean
  /** Icon to show next to title */
  icon?: ReactNode
  /** Optional CSS classes */
  className?: string
  /** Priority level - affects visual styling */
  priority?: 'primary' | 'secondary' | 'tertiary'
}

/**
 * Progressive Disclosure Component
 *
 * Reduces cognitive load by hiding advanced/secondary features until needed
 * Particularly helpful for neurodivergent users who may feel overwhelmed
 * by too many options at once
 *
 * Best practices:
 * - Primary actions always visible
 * - Secondary/advanced features in progressive disclosure
 * - Clear, descriptive labels
 * - Visual hierarchy through priority prop
 */
export default function ProgressiveDisclosure({
  title,
  description,
  children,
  defaultExpanded = false,
  icon,
  className = '',
  priority = 'secondary'
}: ProgressiveDisclosureProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  const priorityStyles = {
    primary: 'bg-lsc-orange/10 dark:bg-lsc-orange-light/20 border-lsc-orange dark:border-lsc-orange',
    secondary: 'bg-lsc-cream dark:bg-lsc-brown/30 border-lsc-border dark:border-earth-700',
    tertiary: 'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-earth-700'
  }

  const textStyles = {
    primary: 'text-lsc-orange dark:text-lsc-orange-light',
    secondary: 'text-lsc-dark dark:text-lsc-cream',
    tertiary: 'text-lsc-dark/70 dark:text-lsc-cream/70'
  }

  return (
    <div className={`rounded-xl border-2 overflow-hidden ${priorityStyles[priority]} ${className}`}>
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-black/5 dark:hover:bg-lsc-white dark:bg-earth-800/5 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-inset"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-3 flex-1">
          {icon && <div className={`flex-shrink-0 ${textStyles[priority]}`}>{icon}</div>}
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold ${textStyles[priority]}`}>{title}</h3>
            {description && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                {description}
              </p>
            )}
          </div>
        </div>
        <div className={`flex-shrink-0 ml-3 ${textStyles[priority]}`}>
          {isExpanded ? (
            <ChevronDown className="w-5 h-5" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-5 py-4 border-t-2 border-inherit">
          {children}
        </div>
      )}
    </div>
  )
}
