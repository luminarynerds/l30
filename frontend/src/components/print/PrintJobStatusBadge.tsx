/**
 * Print Job Status Badge
 *
 * Displays the status of a print job with appropriate color coding and messaging.
 * Used in queue lists and detail views to quickly convey job state.
 */

import React from 'react'

// ==================== Types ====================

export type PrintJobStatus = 'pending' | 'ready' | 'released' | 'failed'

interface PrintJobStatusBadgeProps {
  /** The status to display */
  status: PrintJobStatus
  /** Optional CSS class name */
  className?: string
  /** Whether to show label text (default: true) */
  showLabel?: boolean
  /** Whether to show icon (default: true) */
  showIcon?: boolean
  /** Custom size variant (default: 'md') */
  size?: 'sm' | 'md' | 'lg'
}

// ==================== Status Configuration ====================

interface StatusConfig {
  label: string
  color: string
  bgColor: string
  borderColor: string
  icon: string
  description: string
}

const statusConfig: Record<PrintJobStatus, StatusConfig> = {
  pending: {
    label: 'Pending',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    icon: '⏳',
    description: 'Waiting to be printed',
  },
  ready: {
    label: 'Ready',
    color: 'text-green-700',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    icon: '✓',
    description: 'Ready for pickup',
  },
  released: {
    label: 'Released',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    icon: '→',
    description: 'Released for pickup',
  },
  failed: {
    label: 'Failed',
    color: 'text-red-700',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    icon: '✕',
    description: 'Print job failed',
  },
}

// ==================== Component ====================

export default function PrintJobStatusBadge({
  status,
  className = '',
  showLabel = true,
  showIcon = true,
  size = 'md',
}: PrintJobStatusBadgeProps) {
  const config = statusConfig[status]

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-4 py-3 text-base',
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border ${sizeClasses[size]} ${config.bgColor} ${config.borderColor} ${config.color} ${className}`}
      title={config.description}
    >
      {showIcon && <span className="font-bold">{config.icon}</span>}
      {showLabel && <span className="font-semibold">{config.label}</span>}
    </div>
  )
}

export { statusConfig }
export type { StatusConfig }
