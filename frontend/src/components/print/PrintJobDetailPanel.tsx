/**
 * Print Job Detail Panel
 *
 * Shows detailed information about a selected print job and provides
 * a button to release it for pickup. Used in the left side of the kiosk layout.
 */

import { useState } from 'react'
import api from '../../api/api'
import PrintJobStatusBadge from './PrintJobStatusBadge'
import type { PrintJob } from '../../hooks/usePrintQueue'

// ==================== Types ====================

interface PrintJobDetailPanelProps {
  /** The print job to display */
  job: PrintJob | null
  /** Callback when release succeeds */
  onReleaseSuccess?: () => void
  /** Callback when close is requested */
  onClose?: () => void
  /** Optional CSS class name */
  className?: string
}

// ==================== Component ====================

export default function PrintJobDetailPanel({
  job,
  onReleaseSuccess,
  onClose,
  className = '',
}: PrintJobDetailPanelProps) {
  const [isReleasing, setIsReleasing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleRelease = async () => {
    if (!job) return

    setError(null)
    setSuccess(null)
    setIsReleasing(true)

    try {
      await api.post('/api/v1/print/release', {
        job_id: job.id,
      })

      setSuccess('Print job released successfully!')

      setTimeout(() => {
        onReleaseSuccess?.()
      }, 1500)
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail || 'Failed to release print job'
      setError(errorMessage)
    } finally {
      setIsReleasing(false)
    }
  }

  if (!job) {
    return (
      <div
        className={`flex flex-col items-center justify-center py-12 text-earth-600 ${className}`}
      >
        <p className="text-lg font-semibold">No job selected</p>
        <p className="text-sm">Select a job from the queue to see details</p>
      </div>
    )
  }

  const totalPages = job.pages * job.copies
  const isReadyForRelease = job.status === 'ready'
  const isAlreadyReleased = job.status === 'released'
  const isFailed = job.status === 'failed'

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-earth-800">Job Details</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-earth-600 hover:text-earth-800 text-xl"
          >
            ✕
          </button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {/* Job Details Card */}
      <div className="bg-earth-50 rounded-lg p-6 mb-6 flex-1 min-h-0 overflow-y-auto">
        {/* Status */}
        <div className="mb-6">
          <p className="text-sm font-medium text-earth-600 mb-2">Status</p>
          <PrintJobStatusBadge status={job.status} size="lg" />
        </div>

        {/* Release Code */}
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm font-medium text-blue-700 mb-1">Release Code</p>
          <p className="font-mono text-2xl font-bold text-blue-900 text-center">
            {job.release_code}
          </p>
          <p className="text-xs text-blue-600 text-center mt-2">
            Use this code to release your prints
          </p>
        </div>

        {/* Job Name */}
        <div className="mb-4">
          <p className="text-sm font-medium text-earth-600">Job Name</p>
          <p className="text-lg font-semibold text-earth-800">{job.job_name}</p>
        </div>

        {/* Pages and Copies */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div>
            <p className="text-sm text-earth-600">Pages</p>
            <p className="text-2xl font-bold text-earth-800">{job.pages}</p>
          </div>
          <div>
            <p className="text-sm text-earth-600">Copies</p>
            <p className="text-2xl font-bold text-earth-800">{job.copies}</p>
          </div>
          <div>
            <p className="text-sm text-earth-600">Total</p>
            <p className="text-2xl font-bold text-earth-800">{totalPages}</p>
          </div>
        </div>

        {/* Cost */}
        <div className="bg-white border border-earth-200 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-earth-600">Total Cost</p>
          <p className="text-3xl font-bold text-green-700">
            ${job.cost.toFixed(2)}
          </p>
        </div>

        {/* Timestamps */}
        <div className="text-xs text-earth-600 space-y-2">
          <div>
            <p className="font-medium">Created:</p>
            <p>{new Date(job.created_at).toLocaleString()}</p>
          </div>
          {job.released_at && (
            <div>
              <p className="font-medium">Released:</p>
              <p>{new Date(job.released_at).toLocaleString()}</p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        {isReadyForRelease && (
          <button
            onClick={handleRelease}
            disabled={isReleasing}
            className="w-full px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-earth-400 font-bold text-lg transition-colors"
          >
            {isReleasing ? 'Releasing...' : 'Release Print Job'}
          </button>
        )}

        {isAlreadyReleased && (
          <div className="w-full px-6 py-4 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-center font-semibold">
            Job already released
          </div>
        )}

        {isFailed && (
          <div className="w-full px-6 py-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-center font-semibold">
            Job failed - contact staff
          </div>
        )}

        {job.status === 'pending' && (
          <div className="w-full px-6 py-4 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-center font-semibold">
            Still processing... please wait
          </div>
        )}
      </div>
    </div>
  )
}
