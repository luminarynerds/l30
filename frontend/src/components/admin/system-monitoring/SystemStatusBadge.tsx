/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { CheckCircle, AlertTriangle, XCircle, Settings } from 'lucide-react'

type SystemStatus = 'healthy' | 'degraded' | 'down' | 'configured' | 'unknown'

interface SystemStatusBadgeProps {
  status: SystemStatus
  label?: string | undefined
  className?: string
}

const CONFIG: Record<SystemStatus, { icon: typeof CheckCircle; label: string; ariaLabel: string; classes: string }> = {
  healthy: {
    icon: CheckCircle,
    label: 'Healthy',
    ariaLabel: 'System status: Healthy',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  degraded: {
    icon: AlertTriangle,
    label: 'Degraded',
    ariaLabel: 'System status: Degraded',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
  down: {
    icon: XCircle,
    label: 'Down',
    ariaLabel: 'System status: Down',
    classes: 'bg-status-danger-50 text-status-danger-700 border-status-danger-200 dark:bg-status-danger-900/20 dark:text-status-danger-300 dark:border-status-danger-800',
  },
  configured: {
    icon: Settings,
    label: 'Configured',
    ariaLabel: 'System status: Configured',
    classes: 'bg-earth-50 text-earth-600 border-lsc-border dark:bg-earth-800/30 dark:text-earth-300 dark:border-earth-700',
  },
  unknown: {
    icon: AlertTriangle,
    label: 'Unknown',
    ariaLabel: 'System status: Unknown',
    classes: 'bg-earth-50 text-earth-600 border-lsc-border dark:bg-earth-800/30 dark:text-earth-300 dark:border-earth-700',
  },
}

export type { SystemStatus }

export function SystemStatusBadge({ status, label: customLabel, className = '' }: SystemStatusBadgeProps) {
  const config = CONFIG[status]
  const { icon: Icon, ariaLabel, classes } = config
  const displayLabel = customLabel || config.label
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={ariaLabel}
      role="status"
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {displayLabel}
    </span>
  )
}
