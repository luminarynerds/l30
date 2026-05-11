/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Search,
  Phone,
  FileEdit,
  Send,
  CheckCircle,
  XCircle,
  LogOut,
} from 'lucide-react'
import type {
  ServiceEnrollment,
  EnrollmentFacilitationStatus,
} from '@/api/domains/services/parent-onboarding-api'

interface ServiceEnrollmentTrackerProps {
  enrollment: ServiceEnrollment
}

interface StageConfig {
  key: EnrollmentFacilitationStatus
  label: string
  icon: typeof Search
}

const PIPELINE_STAGES: StageConfig[] = [
  { key: 'identified', label: 'Identified', icon: Search },
  { key: 'contacted', label: 'Contacted', icon: Phone },
  { key: 'application_started', label: 'App Started', icon: FileEdit },
  { key: 'application_submitted', label: 'Submitted', icon: Send },
  { key: 'enrolled', label: 'Enrolled', icon: CheckCircle },
]

const TERMINAL_STATUSES: Record<string, { label: string; icon: typeof XCircle; color: string }> = {
  denied: {
    label: 'Denied',
    icon: XCircle,
    color: 'text-status-danger-600 dark:text-status-danger-400',
  },
  withdrawn: {
    label: 'Withdrawn',
    icon: LogOut,
    color: 'text-earth-600 dark:text-earth-400',
  },
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getStageIndex(status: EnrollmentFacilitationStatus): number {
  return PIPELINE_STAGES.findIndex(s => s.key === status)
}

export default function ServiceEnrollmentTracker({ enrollment }: ServiceEnrollmentTrackerProps) {
  const isTerminal = enrollment.status === 'denied' || enrollment.status === 'withdrawn'
  const activeIndex = getStageIndex(enrollment.status)
  const terminalInfo = isTerminal ? TERMINAL_STATUSES[enrollment.status] : null

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 shadow-sm p-5">
      {/* Header */}
      <div className="mb-4">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-base">
          {enrollment.service_name}
        </h3>
        {enrollment.service_provider && (
          <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">
            {enrollment.service_provider}
          </p>
        )}
        {enrollment.patron_name && (
          <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">
            Patron: {enrollment.patron_name}
          </p>
        )}
      </div>

      {/* Pipeline visualization */}
      {isTerminal ? (
        <div className="mb-4">
          {/* Show how far they got + terminal status */}
          <div className="flex items-center gap-1 mb-3">
            {PIPELINE_STAGES.map((stage, index) => {
              // Show stages up to where the process stopped
              const reachedIndex = getStageIndex(
                enrollment.status === 'denied' || enrollment.status === 'withdrawn'
                  ? (enrollment.application_date
                      ? 'application_submitted'
                      : enrollment.contacted_date
                        ? 'contacted'
                        : 'identified')
                  : enrollment.status
              )
              const isReached = index <= reachedIndex
              const Icon = stage.icon

              return (
                <div key={stage.key} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isReached
                          ? 'bg-earth-300 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70'
                          : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs text-earth-600 dark:text-earth-400 mt-1 text-center">
                      {stage.label}
                    </span>
                  </div>
                  {index < PIPELINE_STAGES.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 -mx-1 ${
                        isReached && index < reachedIndex
                          ? 'bg-earth-300 dark:bg-earth-600'
                          : 'bg-earth-200 dark:bg-earth-700'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>

          {/* Terminal badge */}
          {terminalInfo && (
            <div className={`flex items-center gap-2 p-3 rounded-lg bg-earth-50 dark:bg-earth-700/50 ${terminalInfo.color}`}>
              <terminalInfo.icon className="w-4 h-4" />
              <span className="text-sm font-medium">{terminalInfo.label}</span>
              {enrollment.status === 'denied' && enrollment.denial_reason && (
                <span className="text-xs ml-1">— {enrollment.denial_reason}</span>
              )}
              {enrollment.status === 'withdrawn' && enrollment.withdrawal_reason && (
                <span className="text-xs ml-1">— {enrollment.withdrawal_reason}</span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1 mb-4">
          {PIPELINE_STAGES.map((stage, index) => {
            const isCompleted = index < activeIndex
            const isCurrent = index === activeIndex
            const Icon = stage.icon

            return (
              <div key={stage.key} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isCompleted
                        ? 'bg-status-success-500 text-white'
                        : isCurrent
                          ? 'bg-lsc-rose text-white ring-2 ring-lsc-rose/30'
                          : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-600'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <span
                    className={`text-xs mt-1 text-center ${
                      isCurrent
                        ? 'text-lsc-rose font-semibold'
                        : 'text-earth-600 dark:text-earth-400'
                    }`}
                  >
                    {stage.label}
                  </span>
                </div>
                {index < PIPELINE_STAGES.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 -mx-1 ${
                      isCompleted
                        ? 'bg-status-success-500'
                        : 'bg-earth-200 dark:bg-earth-700'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Date details */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-earth-600 dark:text-earth-400">
        <span>Identified: {formatDate(enrollment.identified_date)}</span>
        {enrollment.contacted_date && (
          <span>Contacted: {formatDate(enrollment.contacted_date)}</span>
        )}
        {enrollment.application_date && (
          <span>Applied: {formatDate(enrollment.application_date)}</span>
        )}
        {enrollment.enrollment_date && (
          <span>Enrolled: {formatDate(enrollment.enrollment_date)}</span>
        )}
      </div>

      {/* Coordinator & notes */}
      {enrollment.coordinator_name && (
        <p className="text-xs text-earth-600 dark:text-earth-400 mt-2">
          Coordinator: {enrollment.coordinator_name}
        </p>
      )}
      {enrollment.notes && (
        <p className="text-sm text-earth-600 dark:text-earth-400 mt-2 italic">
          {enrollment.notes}
        </p>
      )}
    </div>
  )
}
