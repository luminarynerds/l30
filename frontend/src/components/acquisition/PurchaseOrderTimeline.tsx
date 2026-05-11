/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import { Check, Clock, X } from 'lucide-react'
import { POStatus, STATUS_CONFIG } from './StatusBadge'
import { t } from '@/i18n'

interface TimelineStep {
  status: POStatus
  label: string
  description?: string
  completedAt?: string | null
  performedBy?: string | null
  notes?: string | null
}

// Define the standard workflow steps
const WORKFLOW_STEPS: { status: POStatus; label: string }[] = [
  { status: 'draft', label: 'Draft' },
  { status: 'pending_approval', label: 'Pending Approval' },
  { status: 'approved', label: 'Approved' },
  { status: 'submitted', label: 'Submitted to Vendor' },
  { status: 'partially_received', label: 'Receiving' },
  { status: 'received', label: 'Received' }
]

// Status order for comparison
const STATUS_ORDER: POStatus[] = [
  'draft',
  'pending_approval',
  'approved',
  'submitted',
  'partially_received',
  'received'
]

interface StatusHistory {
  status: string
  timestamp: string | null
  performed_by_name?: string | null
  notes?: string | null
}

interface PurchaseOrderTimelineProps {
  currentStatus: POStatus | string
  statusHistory?: StatusHistory[]
  rejectionNotes?: string | null
  createdAt?: string | null
  approvedAt?: string | null
  approvedByName?: string | null
  className?: string
  orientation?: 'horizontal' | 'vertical'
}

function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
}

function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  return formatDateTime(dateStr)
}

export default function PurchaseOrderTimeline({
  currentStatus,
  statusHistory = [],
  rejectionNotes,
  createdAt,
  approvedAt,
  approvedByName,
  className = '',
  orientation = 'horizontal'
}: PurchaseOrderTimelineProps) {
  const normalizedStatus = currentStatus.toLowerCase().replace(/ /g, '_') as POStatus
  const currentStepIndex = STATUS_ORDER.indexOf(normalizedStatus)
  const isRejected = normalizedStatus === 'rejected'
  const isCancelled = normalizedStatus === 'cancelled'

  // Build timeline data from history or infer from current status
  const getStepData = (step: { status: POStatus; label: string }, _index: number): TimelineStep => {
    const historyEntry = statusHistory.find(h => h.status === step.status)

    // For created/draft status
    if (step.status === 'draft' && createdAt) {
      return {
        ...step,
        completedAt: createdAt,
        performedBy: historyEntry?.performed_by_name || null
      }
    }

    // For approved status
    if (step.status === 'approved' && approvedAt) {
      return {
        ...step,
        completedAt: approvedAt,
        performedBy: approvedByName || historyEntry?.performed_by_name || null
      }
    }

    if (historyEntry) {
      return {
        ...step,
        completedAt: historyEntry.timestamp,
        performedBy: historyEntry.performed_by_name || null,
        notes: historyEntry.notes || null
      }
    }

    return step
  }

  const steps = WORKFLOW_STEPS.map((step, index) => getStepData(step, index))

  // Determine step status for rendering
  const getStepStatus = (step: TimelineStep, index: number): 'completed' | 'current' | 'upcoming' | 'rejected' | 'cancelled' => {
    if (isRejected && step.status === 'pending_approval') return 'rejected'
    if (isCancelled) return index <= currentStepIndex ? 'cancelled' : 'upcoming'
    if (index < currentStepIndex) return 'completed'
    if (index === currentStepIndex) return 'current'
    return 'upcoming'
  }

  if (orientation === 'vertical') {
    return (
      <div className={`flex flex-col ${className}`}>
        <h3 className="sr-only">Purchase Order Progress</h3>

        {/* Rejection Alert */}
        {isRejected && rejectionNotes && (
          <div className="mb-4 p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl">
            <div className="flex items-start gap-3">
              <X className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-status-danger-800 dark:text-status-danger-200">Purchase Order Rejected</p>
                <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">{rejectionNotes}</p>
              </div>
            </div>
          </div>
        )}

        {/* Vertical Timeline */}
        <ol className="relative border-l-2 border-lsc-border dark:border-earth-700 ml-4 space-y-6" role="list">
          {steps.map((step, index) => {
            const stepStatus = getStepStatus(step, index)
            const config = STATUS_CONFIG[step.status]
            const Icon = config?.icon || Clock

            return (
              <li key={step.status} className="ml-6" role="listitem">
                <div
                  className={`
                    absolute -left-3 flex items-center justify-center w-6 h-6 rounded-full ring-4 ring-white dark:ring-earth-800
                    ${stepStatus === 'completed' ? 'bg-status-success-500' : ''}
                    ${stepStatus === 'current' ? config.bgColor : ''}
                    ${stepStatus === 'upcoming' ? 'bg-earth-200 dark:bg-earth-700' : ''}
                    ${stepStatus === 'rejected' ? 'bg-status-danger-500' : ''}
                    ${stepStatus === 'cancelled' ? 'bg-earth-400' : ''}
                  `}
                >
                  {stepStatus === 'completed' ? (
                    <Check className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                  ) : stepStatus === 'rejected' ? (
                    <X className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                  ) : stepStatus === 'current' ? (
                    <Icon className={`w-3.5 h-3.5 ${config.textColor}`} aria-hidden="true" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-earth-400 dark:bg-earth-500" />
                  )}
                </div>

                <div className={stepStatus === 'upcoming' ? 'opacity-50' : ''}>
                  <h4 className={`
                    font-medium
                    ${stepStatus === 'current' ? `${config.textColor} ${config.darkTextColor}` : 'text-lsc-dark dark:text-lsc-cream'}
                  `}>
                    {step.label}
                    {stepStatus === 'current' && (
                      <span className="ml-2 text-xs font-normal bg-lsc-rose/10 text-lsc-rose px-2 py-0.5 rounded-full">
                        Current
                      </span>
                    )}
                  </h4>

                  {step.completedAt && (
                    <time
                      dateTime={step.completedAt}
                      className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70"
                    >
                      {formatDateTime(step.completedAt)}
                    </time>
                  )}

                  {step.performedBy && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      by {step.performedBy}
                    </p>
                  )}

                  {step.notes && (
                    <p className="mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
                      "{step.notes}"
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    )
  }

  // Horizontal timeline (default)
  return (
    <div className={className}>
      <h3 className="sr-only">Purchase Order Progress</h3>

      {/* Rejection Alert */}
      {isRejected && rejectionNotes && (
        <div className="mb-4 p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl">
          <div className="flex items-start gap-3">
            <X className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-status-danger-800 dark:text-status-danger-200">Purchase Order Rejected</p>
              <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">{rejectionNotes}</p>
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Timeline - Responsive */}
      <nav aria-label={t('aria.acquisition.progress')}>
        <ol
          className="flex flex-wrap lg:flex-nowrap items-start gap-2 lg:gap-0"
          role="list"
        >
          {steps.map((step, index) => {
            const stepStatus = getStepStatus(step, index)
            const config = STATUS_CONFIG[step.status]
            const Icon = config?.icon || Clock
            const isLast = index === steps.length - 1

            return (
              <li
                key={step.status}
                className={`
                  flex-1 min-w-[140px] lg:min-w-0
                  ${!isLast ? 'lg:relative' : ''}
                `}
                role="listitem"
              >
                <div className="flex flex-col items-center text-center">
                  {/* Step Circle */}
                  <div
                    className={`
                      relative z-10 flex items-center justify-center w-10 h-10 rounded-full
                      transition-all duration-200
                      ${stepStatus === 'completed' ? 'bg-status-success-500 shadow-green-200 shadow-md' : ''}
                      ${stepStatus === 'current' ? `${config.bgColor} ${config.darkBgColor} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-earth-800 ring-lsc-rose` : ''}
                      ${stepStatus === 'upcoming' ? 'bg-earth-100 dark:bg-earth-700 border-2 border-lsc-border dark:border-earth-700' : ''}
                      ${stepStatus === 'rejected' ? 'bg-status-danger-500 shadow-red-200 shadow-md' : ''}
                      ${stepStatus === 'cancelled' ? 'bg-earth-400' : ''}
                    `}
                  >
                    {stepStatus === 'completed' ? (
                      <Check className="w-5 h-5 text-white" aria-hidden="true" />
                    ) : stepStatus === 'rejected' ? (
                      <X className="w-5 h-5 text-white" aria-hidden="true" />
                    ) : stepStatus === 'current' ? (
                      <Icon className={`w-5 h-5 ${config.textColor} ${config.darkTextColor}`} aria-hidden="true" />
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-earth-300 dark:bg-earth-500" />
                    )}
                  </div>

                  {/* Connector Line */}
                  {!isLast && (
                    <div
                      className={`
                        hidden lg:block absolute top-5 left-1/2 w-full h-0.5
                        ${index < currentStepIndex ? 'bg-status-success-500' : 'bg-earth-200 dark:bg-earth-700'}
                      `}
                      aria-hidden="true"
                    />
                  )}

                  {/* Step Label */}
                  <div className="mt-2">
                    <span
                      className={`
                        block text-xs font-medium
                        ${stepStatus === 'current' ? `${config.textColor} ${config.darkTextColor}` : ''}
                        ${stepStatus === 'completed' ? 'text-status-success-700 dark:text-status-success-400' : ''}
                        ${stepStatus === 'upcoming' ? 'text-lsc-dark/70 dark:text-lsc-cream/70' : ''}
                        ${stepStatus === 'rejected' ? 'text-status-danger-700 dark:text-status-danger-400' : ''}
                        ${stepStatus === 'cancelled' ? 'text-lsc-dark/70 dark:text-lsc-cream/70' : ''}
                      `}
                    >
                      {step.label}
                    </span>

                    {step.completedAt && (
                      <time
                        dateTime={step.completedAt}
                        className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5"
                        title={formatDateTime(step.completedAt)}
                      >
                        {formatRelativeTime(step.completedAt)}
                      </time>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </nav>
    </div>
  )
}

// Compact mini timeline for list views
interface MiniTimelineProps {
  currentStatus: POStatus | string
  className?: string
}

export function MiniTimeline({ currentStatus, className = '' }: MiniTimelineProps) {
  const normalizedStatus = currentStatus.toLowerCase().replace(/ /g, '_') as POStatus
  const currentStepIndex = STATUS_ORDER.indexOf(normalizedStatus)
  const isRejected = normalizedStatus === 'rejected'
  const isCancelled = normalizedStatus === 'cancelled'

  return (
    <div className={`flex items-center gap-1 ${className}`} aria-label={`Status: ${STATUS_CONFIG[normalizedStatus]?.label || normalizedStatus}`}>
      {STATUS_ORDER.slice(0, 6).map((status, index) => {
        const isCompleted = index < currentStepIndex
        const isCurrent = index === currentStepIndex
        const config = STATUS_CONFIG[status]

        return (
          <div
            key={status}
            className={`
              w-2 h-2 rounded-full transition-all
              ${isCompleted ? 'bg-status-success-500' : ''}
              ${isCurrent && !isRejected && !isCancelled ? config.bgColor : ''}
              ${isRejected && status === 'pending_approval' ? 'bg-status-danger-500' : ''}
              ${isCancelled && index <= currentStepIndex ? 'bg-earth-400' : ''}
              ${!isCompleted && !isCurrent ? 'bg-earth-200 dark:bg-earth-700' : ''}
            `}
            title={STATUS_CONFIG[status]?.label}
          />
        )
      })}
    </div>
  )
}

export { formatDateTime, formatRelativeTime }
