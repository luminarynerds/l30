/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import * as Sentry from '@sentry/browser'
import toast from 'react-hot-toast'
import {
  User,
  Clock,
  CalendarCheck,
  AlertTriangle,
  Phone,
  MessageSquare,
  Home,
  CheckCircle2,
} from 'lucide-react'
import {
  getCareAssignment,
  listCheckIns,
} from '@/api/domains/services/parent-onboarding-api'
import type {
  CareCoordinatorAssignment,
  CareCheckIn,
  RiskLevel,
} from '@/api/domains/services/parent-onboarding-api'
import { t } from '@/i18n'

interface CareCoordinatorPanelProps {
  assignmentId: number
}

const RISK_STYLES: Record<RiskLevel, { bg: string; text: string; label: string }> = {
  low: { bg: 'bg-status-success-100 dark:bg-status-success-900/30', text: 'text-status-success-700 dark:text-status-success-400', label: 'Low' },
  medium: { bg: 'bg-status-warning-100 dark:bg-status-warning-900/30', text: 'text-status-warning-700 dark:text-status-warning-400', label: 'Medium' },
  high: { bg: 'bg-status-danger-100 dark:bg-status-danger-900/30', text: 'text-status-danger-700 dark:text-status-danger-400', label: 'High' },
}

const METHOD_ICON: Record<string, typeof Phone> = {
  phone: Phone,
  in_person: Home,
  text: MessageSquare,
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function CareCoordinatorPanel({ assignmentId }: CareCoordinatorPanelProps) {
  const [assignment, setAssignment] = useState<CareCoordinatorAssignment | null>(null)
  const [checkIns, setCheckIns] = useState<CareCheckIn[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [a, c] = await Promise.all([
          getCareAssignment(assignmentId),
          listCheckIns(assignmentId, { limit: 20 }),
        ])
        if (cancelled) return
        setAssignment(a)
        setCheckIns(c.check_ins)
      } catch (err) {
        Sentry.captureException(err)
        toast.error(t('toast.parent-onboarding.failedToLoadCareAssignment'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [assignmentId])

  if (loading) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:animate-pulse">
        <div className="h-5 bg-earth-200 dark:bg-earth-700 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          <div className="h-4 bg-earth-200 dark:bg-earth-700 rounded w-2/3" />
          <div className="h-4 bg-earth-200 dark:bg-earth-700 rounded w-1/2" />
        </div>
      </div>
    )
  }

  if (!assignment) return null

  const risk = RISK_STYLES[assignment.risk_level]
  const isOverdue =
    !!(assignment.next_check_in_due && new Date(assignment.next_check_in_due) < new Date())

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-lsc-border dark:border-earth-700">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Care Assignment
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">
              {assignment.patron_name}
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium ${risk.bg} ${risk.text}`}
          >
            {risk.label} Risk
          </span>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-4 p-5 border-b border-lsc-border dark:border-earth-700">
        <DetailItem
          icon={User}
          label="Coordinator"
          value={assignment.coordinator_name ?? 'Unassigned'}
        />
        <DetailItem
          icon={Clock}
          label="Frequency"
          value={assignment.check_in_frequency}
          capitalize
        />
        <DetailItem
          icon={CalendarCheck}
          label="Last Check-in"
          value={assignment.last_check_in ? formatDate(assignment.last_check_in) : 'None yet'}
        />
        <DetailItem
          icon={isOverdue ? AlertTriangle : CalendarCheck}
          label="Next Due"
          value={
            assignment.next_check_in_due ? formatDate(assignment.next_check_in_due) : 'Not set'
          }
          highlight={isOverdue}
        />
      </div>

      {/* Goals */}
      {assignment.goals && assignment.goals.length > 0 && (
        <div className="p-5 border-b border-lsc-border dark:border-earth-700">
          <h4 className="text-sm font-semibold text-earth-800 dark:text-earth-200 mb-2">Goals</h4>
          <ul className="space-y-1">
            {assignment.goals.map((goal, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70"
              >
                <CheckCircle2 className="w-4 h-4 text-lsc-rose mt-0.5 flex-shrink-0" />
                {goal}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Check-in timeline */}
      <div className="p-5">
        <h4 className="text-sm font-semibold text-earth-800 dark:text-earth-200 mb-4">
          Check-in History
        </h4>

        {checkIns.length === 0 ? (
          <p className="text-sm text-earth-600 dark:text-earth-400 italic">
            No check-ins recorded yet.
          </p>
        ) : (
          <div className="relative">
            {/* timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-earth-200 dark:bg-earth-600" />

            <ul className="space-y-4">
              {checkIns.map((ci) => {
                const MethodIcon = METHOD_ICON[ci.method] ?? MessageSquare
                const ciRisk = RISK_STYLES[ci.risk_level]
                return (
                  <li key={ci.id} className="relative pl-10">
                    {/* dot */}
                    <div className="absolute left-2.5 top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-earth-800 bg-lsc-rose" />

                    <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-earth-600 dark:text-earth-400">
                          {formatDate(ci.check_in_date)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1 text-xs text-earth-600 dark:text-earth-400 capitalize">
                            <MethodIcon className="w-3 h-3" />
                            {ci.method.replace('_', ' ')}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-medium ${ciRisk.bg} ${ciRisk.text}`}
                          >
                            {ciRisk.label}
                          </span>
                        </div>
                      </div>

                      {ci.notes && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          {ci.notes}
                        </p>
                      )}

                      {ci.actions_taken && ci.actions_taken.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {ci.actions_taken.map((a, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-earth-200 dark:bg-earth-600 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      )}

                      {ci.follow_up_needed && (
                        <p className="text-xs text-status-warning-600 dark:text-status-warning-400 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Follow-up needed
                          {ci.follow_up_notes ? `: ${ci.follow_up_notes}` : ''}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function DetailItem({
  icon: Icon,
  label,
  value,
  capitalize,
  highlight,
}: {
  icon: typeof User
  label: string
  value: string
  capitalize?: boolean
  highlight?: boolean
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon
        className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
          highlight ? 'text-status-danger-500' : 'text-earth-600 dark:text-earth-600'
        }`}
      />
      <div>
        <p className="text-xs text-earth-600 dark:text-earth-400">{label}</p>
        <p
          className={`text-sm font-medium ${
            highlight
              ? 'text-status-danger-600 dark:text-status-danger-400'
              : 'text-earth-800 dark:text-earth-200'
          } ${capitalize ? 'capitalize' : ''}`}
        >
          {value}
        </p>
      </div>
    </div>
  )
}
