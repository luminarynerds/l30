/**
 * Expandable panel for a single vetting track result.
 * Shows track status badge, score, and detailed findings.
 * Flagged tracks are expanded by default (spec 5.1).
 */
import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  CheckCircle,
  AlertTriangle,
  XCircle,
  AlertCircle,
  MinusCircle,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { TrackStatus } from '@/api/indie-api'

const STATUS_CONFIG: Record<TrackStatus, { icon: typeof CheckCircle; label: string; color: string }> = {
  pass: { icon: CheckCircle, label: 'Pass', color: 'text-green-600 dark:text-green-400' },
  flag: { icon: AlertTriangle, label: 'Flagged', color: 'text-amber-600 dark:text-amber-400' },
  fail: { icon: XCircle, label: 'Failed', color: 'text-red-600 dark:text-red-400' },
  error: { icon: AlertCircle, label: 'Error', color: 'text-red-600 dark:text-red-400' },
  skipped: { icon: MinusCircle, label: 'Skipped', color: 'text-lsc-dark/50 dark:text-lsc-cream/50' },
}

interface TrackPanelProps {
  title: string
  status: TrackStatus
  score?: number | null
  scoreLabel?: string
  defaultOpen?: boolean
  children: React.ReactNode
}

export function TrackPanel({
  title,
  status,
  score,
  scoreLabel,
  defaultOpen,
  children,
}: TrackPanelProps) {
  const [open, setOpen] = useState(defaultOpen ?? (status === 'flag' || status === 'fail'))
  const config = STATUS_CONFIG[status]
  const Icon = config.icon

  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        <Icon className={clsx('w-4 h-4 flex-shrink-0', config.color)} />
        <span className="flex-1 font-medium text-sm text-lsc-dark dark:text-lsc-cream">
          {title}
        </span>
        <span className={clsx('text-xs font-medium', config.color)}>
          {config.label}
        </span>
        {score != null && (
          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
            {scoreLabel || `${score}%`}
          </span>
        )}
        {open ? (
          <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
        ) : (
          <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-lsc-border dark:border-earth-700 text-sm space-y-2">
          {children}
        </div>
      )}
    </div>
  )
}
