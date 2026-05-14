/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useEffect, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { t } from '@/i18n'

interface BranchClosure {
  id: number
  start_date: string
  end_date: string
  reason: string
  description?: string
  reopening_announcement?: string
}

interface PublicClosureAlertProps {
  branchId: number
  branchName: string
}

/**
 * Public-facing closure alert banner
 * Displayed prominently on the library website when there's an active closure
 */
export const PublicClosureAlert: React.FC<PublicClosureAlertProps> = ({
  branchId,
  branchName,
}) => {
  const [closure, setClosure] = useState<BranchClosure | null>(null)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    // In production, fetch actual closure data from the API
    // For now, check localStorage to simulate an active closure
    const checkActiveClosure = async () => {
      try {
        // This would call: GET /branches/{branchId}/closures/active
        // For demonstration, checking if we have a closure in sessionStorage
        const closureData = sessionStorage.getItem(`closure_${branchId}`)
        if (closureData) {
          setClosure(JSON.parse(closureData))
        }
      } catch (err: unknown) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
      }
    }

    checkActiveClosure()
  }, [branchId])

  if (!closure || !isVisible) {
    return null
  }

  const today = new Date().toISOString().split('T')[0]!
  const isActive =
    closure.start_date <= today && closure.end_date >= today

  if (!isActive) {
    return null
  }

  return (
    <div className="bg-status-danger-600 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif font-bold text-lg">
                {branchName} is Closed Today
              </h3>
              <p className="text-status-danger-100 mt-1 font-medium">
                {closure.reason}
              </p>
              {closure.description && (
                <p className="text-status-danger-100 mt-2 text-sm">
                  {closure.description}
                </p>
              )}
              <p className="text-status-danger-100 mt-3 text-sm">
                We apologize for any inconvenience. We will reopen tomorrow.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="text-status-danger-100 hover:text-white transition flex-shrink-0"
            aria-label={t('aria.account.dismiss')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
