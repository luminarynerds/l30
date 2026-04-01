/**
 * Traffic light badge for vetting pipeline results.
 * Shows green/yellow/red with icon and label.
 */
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'
import { clsx } from '@/utils/helpers'

const LIGHT_CONFIG = {
  green: {
    icon: CheckCircle,
    label: 'All Clear',
    classes: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700',
  },
  yellow: {
    icon: AlertTriangle,
    label: 'Flagged',
    classes: 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700',
  },
  red: {
    icon: XCircle,
    label: 'Auto-Returned',
    classes: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700',
  },
} as const

interface TrafficLightBadgeProps {
  light: 'green' | 'yellow' | 'red' | null | undefined
  size?: 'sm' | 'md'
  showLabel?: boolean
}

export function TrafficLightBadge({ light, size = 'sm', showLabel = true }: TrafficLightBadgeProps) {
  if (!light) return null

  const config = LIGHT_CONFIG[light]
  const Icon = config.icon
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded border font-medium',
        size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1',
        config.classes,
      )}
    >
      <Icon className={iconSize} />
      {showLabel && config.label}
    </span>
  )
}
