/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { LucideIcon } from 'lucide-react'
import { CheckCircle2, AlertCircle, XCircle, Info, MinusCircle } from 'lucide-react'

export type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface StatusBadgeProps {
  variant: StatusVariant
  children: React.ReactNode
  icon?: LucideIcon
  size?: 'sm' | 'md'
  className?: string
}

const defaultIcons: Record<StatusVariant, LucideIcon> = {
  success: CheckCircle2,
  warning: AlertCircle,
  danger: XCircle,
  info: Info,
  neutral: MinusCircle,
}

const variantClasses: Record<StatusVariant, string> = {
  success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  danger:  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  info:    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
  neutral: 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80',
}

export function StatusBadge({
  variant,
  children,
  icon,
  size = 'sm',
  className = '',
}: StatusBadgeProps): React.ReactElement {
  const Icon = icon ?? defaultIcons[variant]

  const sizeClasses =
    size === 'md'
      ? 'px-3 py-1.5 text-sm'
      : 'px-2.5 py-1 text-xs'

  const iconSizeClass = size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${sizeClasses} ${variantClasses[variant]} ${className}`}
    >
      <Icon className={iconSizeClass} aria-hidden="true" />
      {children}
    </span>
  )
}
