/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { AITool } from '../data/ai-tools-data'

function StatusBadge({ status }: { status: AITool['status'] }): React.ReactElement {
  const styles = {
    'available': 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-300',
    'in-library': 'bg-lsc-cream text-lsc-rose dark:bg-lsc-dark/30 dark:text-lsc-rose-light',
    'coming-soon': 'bg-lsc-cream text-lsc-rose dark:bg-lsc-dark/30 dark:text-lsc-rose-light',
  }
  const labels = {
    'available': 'Available now',
    'in-library': 'In-library only',
    'coming-soon': 'Coming soon',
  }
  return (
    <span className={clsx('text-xs px-2 py-1 rounded-full font-medium', styles[status])}>
      {labels[status]}
    </span>
  )
}

export default function AIToolCard({ tool, expanded, onToggle }: {
  tool: AITool
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`Expand details for ${tool.name}`}
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <tool.icon className={clsx('w-6 h-6', tool.iconColor || 'text-lsc-rose')} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {tool.name}
          </h2>
          <p className="text-sm text-lsc-rose dark:text-lsc-rose-light italic mt-0.5">
            {tool.tagline}
          </p>
          {tool.summary && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {tool.summary}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={tool.status} />
          <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{tool.description}</p>
            {tool.link && (
              <Link
                to={tool.link}
                className="inline-flex items-center gap-2 mt-3 text-sm font-medium text-lsc-rose dark:text-lsc-rose-light hover:underline"
              >
                Explore
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
