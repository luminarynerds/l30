import React, { useState, useEffect } from 'react'
import {
  AlertCircle,
  RefreshCw,
  Calendar,
  CheckCircle,
} from 'lucide-react'
import { CloseTodayButton, ClosuresList } from '../components/closure-management'
import { listUpcomingClosures } from '../api/branch-api'
import { TOAST_DURATION_MS } from '@/constants/timeouts'

interface BranchClosure {
  id: number
  branch_id: number
  start_date: string
  end_date: string
  start_time?: string
  end_time?: string
  reason: string
  description?: string
  closure_documentation?: string
  reopening_announcement?: string
  patrons_with_holds_notified: boolean
  staff_notified: boolean
  partner_organizations_notified: boolean
  website_updated: boolean
  phone_message_updated: boolean
  social_media_updated: boolean
  google_maps_updated: boolean
  apple_maps_updated: boolean
  events_canceled: boolean
  programs_rescheduled: boolean
  created_at: string
  created_by_id?: number
}

interface ClosureManagementPageProps {
  branchId: number
  branchName: string
}

export const ClosureManagementPage: React.FC<ClosureManagementPageProps> = ({
  branchId,
  branchName,
}) => {
  const [closures, setClosures] = useState<BranchClosure[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadClosures = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await listUpcomingClosures(branchId)
      setClosures(data)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load closures'
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadClosures()
  }, [branchId])

  const handleClosureSuccess = (closure: BranchClosure) => {
    setSuccessMessage(
      `Branch closed for today: ${closure.reason}`
    )
    loadClosures()
    setTimeout(() => setSuccessMessage(null), TOAST_DURATION_MS)
  }

  const handleError = (message: string) => {
    setError(message)
    setTimeout(() => setError(null), TOAST_DURATION_MS)
  }

  return (
    <div className="min-h-screen bg-earth-100 dark:bg-earth-700">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div>
                <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                  Closure Management
                </h1>
                <p className="text-earth-600 dark:text-earth-300 mt-1">
                  {branchName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={loadClosures}
                disabled={isLoading}
                className="px-4 py-2 text-earth-700 dark:text-earth-200 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded font-medium flex items-center gap-2 transition disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>

              <CloseTodayButton
                branchId={branchId}
                onSuccess={handleClosureSuccess}
                onError={handleError}
              />
            </div>
          </div>

          {/* Info Cards */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-4">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="font-medium text-red-900 dark:text-red-200">Active Closures</span>
              </div>
              <p className="text-3xl font-bold text-red-600 mt-2">
                {closures.filter(
                  (c) =>
                    new Date(c.start_date) <= new Date() &&
                    new Date(c.end_date) >= new Date()
                ).length}
              </p>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded p-4">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="w-5 h-5 text-yellow-600" />
                <span className="font-medium text-yellow-900 dark:text-yellow-200">
                  Upcoming
                </span>
              </div>
              <p className="text-3xl font-bold text-yellow-600 mt-2">
                {closures.filter(
                  (c) => new Date(c.start_date) > new Date()
                ).length}
              </p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-900 dark:text-green-200">
                  Total Managed
                </span>
              </div>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {closures.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-900 dark:text-red-200">Error</h3>
              <p className="text-red-800 dark:text-red-300 text-sm mt-1">{error}</p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-6 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-green-900 dark:text-green-200">Success</h3>
              <p className="text-green-800 dark:text-green-300 text-sm mt-1">{successMessage}</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow">
          <div className="p-6">
            <ClosuresList
              closures={closures}
              isLoading={isLoading}
              onRefresh={loadClosures}
            />
          </div>
        </div>
      </div>

      {/* Quick Reference */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow">
          <div className="p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">
              Closure Management Checklist
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  1
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">Click "Close Today"</h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    Use the one-click button to immediately create a closure for today.
                    Provide a reason and optional documentation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  2
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">
                    Notify Patrons & Staff
                  </h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    Automatic notifications are sent to patrons with holds and all
                    branch staff. Supervisors are notified in the cascade.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  3
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">
                    Update External Services
                  </h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    Update your website, phone message, social media, Google Maps,
                    and Apple Maps. Check off each item as completed.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  4
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">
                    Manage Events & Programs
                  </h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    Cancel events scheduled for today and reschedule programs as
                    needed. Attendees will be automatically notified.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  5
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">
                    Coordinate with Partners
                  </h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    Notify partner organizations who need to be aware of your
                    closure. This ensures continuity of service for shared patrons.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5">
                  6
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-earth-50">
                    Plan Reopening
                  </h3>
                  <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">
                    When ready to reopen, craft an announcement message and schedule
                    it. Patrons will be notified when doors reopen.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
