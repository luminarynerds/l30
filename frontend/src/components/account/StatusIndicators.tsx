/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Status Indicators for Account Page
 *
 * Provides clear, accessible status displays with:
 * - Color + icon + text (not just color alone)
 * - High contrast options
 * - Screen reader friendly labels
 * - Consistent styling across the page
 */
import React from 'react'
import {
  Check,
  Clock,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Loader2,
  Calendar,
  BookOpen,
  RefreshCw,
} from 'lucide-react'

type StatusType = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'loading'

interface StatusBadgeProps {
  status: StatusType
  label: string
  size?: 'sm' | 'md' | 'lg'
  showIcon?: boolean
}

const statusConfig: Record<StatusType, { icon: React.ReactNode; bgClass: string; textClass: string; borderClass: string }> = {
  success: {
    icon: <Check className="w-3.5 h-3.5" />,
    bgClass: 'bg-status-success-100 dark:bg-status-success-900/30',
    textClass: 'text-status-success-800 dark:text-status-success-200',
    borderClass: 'border-status-success-200 dark:border-status-success-800',
  },
  warning: {
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    bgClass: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    textClass: 'text-status-warning-800 dark:text-status-warning-200',
    borderClass: 'border-status-warning-200 dark:border-status-warning-800',
  },
  error: {
    icon: <XCircle className="w-3.5 h-3.5" />,
    bgClass: 'bg-status-danger-100 dark:bg-status-danger-900/30',
    textClass: 'text-status-danger-800 dark:text-status-danger-200',
    borderClass: 'border-status-danger-200 dark:border-status-danger-800',
  },
  info: {
    icon: <AlertCircle className="w-3.5 h-3.5" />,
    bgClass: 'bg-earth-100 dark:bg-earth-800/30',
    textClass: 'text-earth-800 dark:text-lsc-rose-light/80',
    borderClass: 'border-lsc-border dark:border-earth-700',
  },
  neutral: {
    icon: <Clock className="w-3.5 h-3.5" />,
    bgClass: 'bg-earth-100 dark:bg-earth-800',
    textClass: 'text-lsc-dark/70 dark:text-lsc-cream/70',
    borderClass: 'border-lsc-border dark:border-earth-700',
  },
  loading: {
    icon: <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />,
    bgClass: 'bg-sage/20 dark:bg-earth-700',
    textClass: 'text-lsc-dark/70 dark:text-lsc-cream/70',
    borderClass: 'border-sage/30 dark:border-earth-700',
  },
}

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs gap-1',
  md: 'px-3 py-1 text-sm gap-1.5',
  lg: 'px-4 py-1.5 text-base gap-2',
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  size = 'md',
  showIcon = true,
}) => {
  const config = statusConfig[status]

  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full border
        ${config.bgClass} ${config.textClass} ${config.borderClass}
        ${sizeClasses[size]}
      `}
      role="status"
    >
      {showIcon && <span aria-hidden="true">{config.icon}</span>}
      <span>{label}</span>
    </span>
  )
}

/**
 * Due date display with clear visual status
 */
interface DueDateProps {
  dueDate: string
  showRelative?: boolean
}

export const DueDate: React.FC<DueDateProps> = ({ dueDate, showRelative = true }) => {
  const due = new Date(dueDate)
  const now = new Date()
  const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  let status: StatusType
  let relativeText: string

  if (diffDays < 0) {
    status = 'error'
    relativeText = Math.abs(diffDays) === 1 ? '1 day overdue' : `${Math.abs(diffDays)} days overdue`
  } else if (diffDays === 0) {
    status = 'warning'
    relativeText = 'Due today'
  } else if (diffDays === 1) {
    status = 'warning'
    relativeText = 'Due tomorrow'
  } else if (diffDays <= 3) {
    status = 'warning'
    relativeText = `Due in ${diffDays} days`
  } else {
    status = 'neutral'
    relativeText = `Due in ${diffDays} days`
  }

  const formattedDate = due.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div className="flex items-center gap-2">
      <Calendar className={`w-4 h-4 ${statusConfig[status].textClass}`} aria-hidden="true" />
      <span className={statusConfig[status].textClass}>
        {showRelative ? (
          <>
            <span className="font-medium">{relativeText}</span>
            <span className="text-lsc-dark/70 dark:text-lsc-cream/70"> ({formattedDate})</span>
          </>
        ) : (
          formattedDate
        )}
      </span>
    </div>
  )
}

/**
 * Progress bar with clear labels
 */
interface ProgressBarProps {
  current: number
  max: number
  label: string
  showNumbers?: boolean
  colorScheme?: 'default' | 'warning' | 'success'
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  max,
  label,
  showNumbers = true,
  colorScheme = 'default',
}) => {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0
  const isNearLimit = percentage >= 80

  const colorClasses = {
    default: isNearLimit ? 'bg-status-warning-500' : 'bg-lsc-rose',
    warning: 'bg-status-warning-500',
    success: 'bg-status-success-500',
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{label}</span>
        {showNumbers && (
          <span className={`font-medium ${isNearLimit ? 'text-status-warning-600 dark:text-status-warning-400' : 'text-lsc-dark dark:text-lsc-cream'}`}>
            {current} of {max}
          </span>
        )}
      </div>
      <div
        className="h-3 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={`${label}: ${current} of ${max}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClasses[colorScheme]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {isNearLimit && colorScheme === 'default' && (
        <p className="text-xs text-status-warning-600 dark:text-status-warning-400 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          Getting close to your limit - return or renew items to free up space
        </p>
      )}
    </div>
  )
}

/**
 * Checkout/Hold status with renewal info
 */
interface ItemStatusProps {
  status: 'active' | 'overdue' | 'ready' | 'pending' | 'cancelled' | 'expired'
  renewalsRemaining?: number
  maxRenewals?: number
  position?: number
}

export const ItemStatus: React.FC<ItemStatusProps> = ({
  status,
  renewalsRemaining,
  maxRenewals,
  position,
}) => {
  const statusLabels: Record<string, { label: string; type: StatusType }> = {
    active: { label: 'Checked Out', type: 'success' },
    overdue: { label: 'Overdue', type: 'error' },
    ready: { label: 'Ready for Pickup', type: 'success' },
    pending: { label: 'In Queue', type: 'info' },
    cancelled: { label: 'Cancelled', type: 'neutral' },
    expired: { label: 'Expired', type: 'neutral' },
  }

  const { label, type } = statusLabels[status] || { label: status, type: 'neutral' }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge status={type} label={label} />

      {/* Renewal info for checkouts */}
      {renewalsRemaining !== undefined && maxRenewals !== undefined && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-cream dark:bg-lsc-dark text-lsc-dark/70 dark:text-lsc-cream/70">
          <RefreshCw className="w-3 h-3" />
          {renewalsRemaining} / {maxRenewals} renewals left
        </span>
      )}

      {/* Position for holds */}
      {position !== undefined && status === 'pending' && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light/80">
          <BookOpen className="w-3 h-3" />
          #{position} in queue - spot saved
        </span>
      )}
    </div>
  )
}

/**
 * Account summary stat card
 */
interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: number | string
  subtext?: string
  status?: StatusType
  onClick?: () => void
}

export const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  subtext,
  status = 'neutral',
  onClick,
}) => {
  const Wrapper = onClick ? 'button' : 'div'
  const config = statusConfig[status]

  return (
    <Wrapper
      onClick={onClick}
      className={`
        relative p-4 rounded-xl transition-all text-left w-full
        ${config.bgClass} border-2 ${config.borderClass}
        ${onClick ? 'cursor-pointer hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2' : ''}
      `}
    >
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${config.bgClass}`}>
          <span className={config.textClass}>{icon}</span>
        </div>
        <span className={`text-sm font-medium ${config.textClass}`}>{label}</span>
      </div>
      <p className={`text-3xl font-bold ${config.textClass}`}>{value}</p>
      {subtext && (
        <p className={`text-sm mt-1 ${config.textClass} opacity-70`}>{subtext}</p>
      )}
    </Wrapper>
  )
}
