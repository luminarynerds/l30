/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle, Clock } from 'lucide-react'

interface ClosureData {
  id: number
  reason: string
  start_date: string
  end_date: string
  patrons_with_holds_notified: boolean
  staff_notified: boolean
  website_updated: boolean
  events_canceled: boolean
  all_complete: boolean
}

interface ClosureStatusWidgetProps {
  branchId: number
  onClick?: () => void
  compact?: boolean
}

/**
 * Compact widget showing active closure status
 * Can be embedded in staff dashboard, header, or sidebar
 */
export const ClosureStatusWidget: React.FC<ClosureStatusWidgetProps> = ({
  branchId,
  onClick,
  compact = false,
}) => {
  const [closure, _setClosure] = useState<ClosureData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkActiveClosure = async () => {
      try {
        // This would call: GET /branches/{branchId}/closures/active
        setIsLoading(false)
      } catch (err: unknown) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
        setIsLoading(false)
      }
    }

    checkActiveClosure()
  }, [branchId])

  if (isLoading || !closure) {
    return null
  }

  const today = new Date().toISOString().split('T')[0]!
  const isActive =
    closure.start_date <= today && closure.end_date >= today

  if (!isActive) {
    return null
  }

  const completionPercentage = Math.round(
    (
      [
        closure.patrons_with_holds_notified,
        closure.staff_notified,
        closure.website_updated,
        closure.events_canceled,
      ].filter(Boolean).length / 4
    ) * 100
  )

  if (compact) {
    return (
      <button
        onClick={onClick}
        className="inline-flex items-center gap-2 px-3 py-2 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 hover:bg-status-danger-200 rounded-lg font-medium transition"
      >
        <AlertCircle className="w-4 h-4" />
        <span>Closure: {closure.reason}</span>
        {completionPercentage === 100 ? (
          <CheckCircle className="w-4 h-4 text-status-success-600" />
        ) : (
          <Clock className="w-4 h-4" />
        )}
      </button>
    )
  }

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      onClick={onClick}
      className="bg-status-danger-50 dark:bg-status-danger-900/20 border-l-4 border-status-danger-600 rounded p-4 cursor-pointer hover:bg-status-danger-100 transition"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <AlertCircle className="w-5 h-5 text-status-danger-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-serif font-bold text-status-danger-900 dark:text-status-danger-200">Active Closure</h4>
            <p className="text-status-danger-800 dark:text-status-danger-300 text-sm mt-1">{closure.reason}</p>

            {/* Status Grid */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="flex items-center gap-2 text-xs">
                {closure.patrons_with_holds_notified ? (
                  <CheckCircle className="w-3 h-3 text-status-success-600" />
                ) : (
                  <Clock className="w-3 h-3 text-status-warning-600" />
                )}
                <span className="text-status-danger-800 dark:text-status-danger-300">Patrons</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                {closure.staff_notified ? (
                  <CheckCircle className="w-3 h-3 text-status-success-600" />
                ) : (
                  <Clock className="w-3 h-3 text-status-warning-600" />
                )}
                <span className="text-status-danger-800 dark:text-status-danger-300">Staff</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                {closure.website_updated ? (
                  <CheckCircle className="w-3 h-3 text-status-success-600" />
                ) : (
                  <Clock className="w-3 h-3 text-status-warning-600" />
                )}
                <span className="text-status-danger-800 dark:text-status-danger-300">Website</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                {closure.events_canceled ? (
                  <CheckCircle className="w-3 h-3 text-status-success-600" />
                ) : (
                  <Clock className="w-3 h-3 text-status-warning-600" />
                )}
                <span className="text-status-danger-800 dark:text-status-danger-300">Events</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-status-danger-800 dark:text-status-danger-300">
                  Progress
                </span>
                <span className="text-xs font-bold text-status-danger-900 dark:text-status-danger-200">
                  {completionPercentage}%
                </span>
              </div>
              <div className="h-2 bg-status-danger-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-status-danger-600 rounded-full transition-all"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-2 font-medium">
              Click to manage closure details
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
