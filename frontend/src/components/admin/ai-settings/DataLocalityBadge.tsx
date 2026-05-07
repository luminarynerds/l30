/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Lock, Cloud } from 'lucide-react'

type Locality = 'local' | 'cloud' | 'mixed'

interface DataLocalityBadgeProps {
  locality: Locality
  className?: string
}

const CONFIG: Record<Locality, { icon: typeof Lock; label: string; ariaLabel: string; classes: string }> = {
  local: {
    icon: Lock,
    label: 'Runs locally',
    ariaLabel: 'All data stays on your server',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  cloud: {
    icon: Cloud,
    label: 'Uses cloud API',
    ariaLabel: 'Some data is sent to an external service',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
  mixed: {
    icon: Cloud,
    label: 'Mixed',
    ariaLabel: 'Some features use a cloud API, others run locally',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
}

export function DataLocalityBadge({ locality, className = '' }: DataLocalityBadgeProps) {
  const { icon: Icon, label, ariaLabel, classes } = CONFIG[locality]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={ariaLabel}
      role="status"
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label}
    </span>
  )
}
