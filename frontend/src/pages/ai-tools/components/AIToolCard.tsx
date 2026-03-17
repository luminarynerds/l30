import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { AITool } from '../data/ai-tools-data'

function StatusBadge({ status }: { status: AITool['status'] }): React.ReactElement {
  const styles = {
    'available': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    'in-library': 'bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light',
    'coming-soon': 'bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light',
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
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`Expand details for ${tool.name}`}
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center flex-shrink-0">
          <tool.icon className={clsx('w-6 h-6', tool.iconColor || 'text-brand-accent')} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {tool.name}
          </h3>
          <p className="text-sm text-brand-accent dark:text-brand-accent-light italic mt-0.5">
            {tool.tagline}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={tool.status} />
          <div className="text-brand-dark/70 dark:text-brand-cream/80">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-brand-border dark:border-earth-700 pt-4">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{tool.description}</p>
            {tool.link && (
              <Link
                to={tool.link}
                className="inline-flex items-center gap-2 mt-3 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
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
