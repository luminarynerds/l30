/**
 * Print Release Station Page
 *
 * A two-panel kiosk interface for releasing print jobs.
 * Left panel: Lookup form and job details
 * Right panel: Live queue with auto-refresh every 5 seconds
 *
 * Design optimized for:
 * - Large touch screens
 * - Self-service kiosks
 * - Quick job lookups via code or card scan
 */

import React, { useState, useCallback, useMemo } from 'react'
import api from '../api/api'
import { usePrintQueue } from '../hooks/usePrintQueue'
import { PrintJobQueue, PrintJobDetailPanel } from '../components/print'
import PrintJobStatusBadge from '../components/print/PrintJobStatusBadge'
import type { PrintJob } from '../hooks/usePrintQueue'
import { API_BASE } from '@/api/types'

// ==================== Component ====================

export default function PrintReleaseStationPage() {
  // ==================== State ====================

  // Lookup form state
  const [releaseCode, setReleaseCode] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)

  // Selected job state
  const [selectedJob, setSelectedJob] = useState<PrintJob | null>(null)
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>()

  // Queue polling
  const { jobs, isLoading: queueLoading, error: queueError, refetch } = usePrintQueue({
    enabled: true,
    pollInterval: 5000,
    refetchOnMount: true,
  })

  // ==================== Handlers ====================

  // Handle lookup form submission
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLookupError(null)
    setLookupLoading(true)

    try {
      if (!releaseCode && !cardNumber) {
        throw new Error('Please enter a release code or scan your library card')
      }

      const response = await api.post<{ job: PrintJob }>(`${API_BASE}/print/lookup`, {
        release_code: releaseCode || undefined,
        card_number: cardNumber || undefined,
      })

      const job = response.data.job
      setSelectedJob(job)
      setSelectedJobId(job.id)
      setReleaseCode('')
      setCardNumber('')
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail || err.message || 'Failed to look up print job'
      setLookupError(errorMessage)
    } finally {
      setLookupLoading(false)
    }
  }

  // Clear selection
  const handleClearSelection = useCallback(() => {
    setSelectedJob(null)
    setSelectedJobId(undefined)
    setLookupError(null)
    refetch()
  }, [refetch])

  // Handle successful release
  const handleReleaseSuccess = useCallback(() => {
    handleClearSelection()
  }, [handleClearSelection])

  // When a job is selected from queue, fetch its details
  const handleQueueJobSelect = useCallback(
    (jobId: number) => {
      const job = jobs.find((j) => j.id === jobId)
      if (job) {
        setSelectedJob(job)
        setSelectedJobId(job.id)
        setLookupError(null)
      }
    },
    [jobs]
  )

  // ==================== Computed Values ====================

  const readyJobsCount = useMemo(() => jobs.filter((j) => j.status === 'ready').length, [jobs])

  // ==================== Render ====================

  return (
    <div className="h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex flex-col">
      {/* Header */}
      <div className="bg-lsc-orange text-white px-8 py-4 shadow-lg">
        <h1 className="text-3xl font-bold">Print Release Station</h1>
        <p className="text-earth-100 mt-1">Release your print jobs with a code or library card</p>
      </div>

      {/* Main Two-Panel Layout */}
      <div className="flex-1 flex overflow-hidden gap-4 p-4">
        {/* Left Panel: Lookup Form & Job Details */}
        <div className="flex-1 flex flex-col bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
          {/* Lookup Form */}
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 border-b border-earth-200 dark:border-earth-700">
            <h2 className="text-xl font-bold text-earth-800 dark:text-earth-100 mb-4">Find Your Job</h2>

            {lookupError && (
              <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
                <p className="font-semibold">Error</p>
                <p className="text-sm">{lookupError}</p>
              </div>
            )}

            <form onSubmit={handleLookup} className="space-y-4">
              {/* Release Code Input */}
              <div>
                <label className="block text-sm font-semibold text-earth-700 dark:text-earth-200 mb-2">
                  Release Code
                </label>
                <input
                  type="text"
                  value={releaseCode}
                  onChange={(e) => setReleaseCode(e.target.value.toUpperCase())}
                  placeholder="Enter 4-6 digit code"
                  maxLength={6}
                  autoFocus
                  disabled={!!selectedJob}
                  className="w-full px-4 py-4 border-2 border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:border-lsc-orange text-center text-3xl font-mono font-bold tracking-widest disabled:bg-earth-100 dark:bg-earth-700"
                />
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 border-t border-earth-300 dark:border-earth-500"></div>
                <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase">OR</p>
                <div className="flex-1 border-t border-earth-300 dark:border-earth-500"></div>
              </div>

              {/* Card Scan Input */}
              <div>
                <label className="block text-sm font-semibold text-earth-700 dark:text-earth-200 mb-2">
                  Library Card Scan
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="Scan your library card..."
                  disabled={!!selectedJob}
                  className="w-full px-4 py-4 border-2 border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:border-lsc-orange text-lg disabled:bg-earth-100 dark:bg-earth-700"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={lookupLoading || !!selectedJob}
                className="w-full px-4 py-4 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:bg-earth-400 font-bold text-lg transition-colors"
              >
                {lookupLoading ? 'Looking up...' : 'Find Job'}
              </button>
            </form>
          </div>

          {/* Job Details Panel */}
          <div className="flex-1 overflow-y-auto p-6">
            <PrintJobDetailPanel
              job={selectedJob}
              onReleaseSuccess={handleReleaseSuccess}
              onClose={selectedJob ? handleClearSelection : undefined}
            />
          </div>
        </div>

        {/* Right Panel: Live Queue */}
        <div className="w-96 flex flex-col bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
          {/* Queue Header */}
          <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 border-b border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold text-earth-800 dark:text-earth-100">Print Queue</h2>
              <span className="text-2xl font-bold text-green-600">{jobs.length}</span>
            </div>

            {readyJobsCount > 0 && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-2 mb-3">
                <p className="text-sm text-green-700 dark:text-green-300 font-semibold">
                  {readyJobsCount} {readyJobsCount === 1 ? 'job' : 'jobs'} ready for pickup
                </p>
              </div>
            )}

            {queueError && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-3 py-2 rounded text-xs font-semibold">
                Connection error - retrying...
              </div>
            )}
          </div>

          {/* Queue List */}
          <div className="flex-1 overflow-y-auto p-4">
            <PrintJobQueue
              jobs={jobs}
              selectedJobId={selectedJobId}
              onSelectJob={handleQueueJobSelect}
              isLoading={queueLoading}
            />
          </div>

          {/* Queue Footer */}
          <div className="bg-earth-50 dark:bg-earth-900 border-t border-earth-200 dark:border-earth-700 p-3 text-xs text-earth-600 dark:text-earth-300 text-center">
            <p className="mb-1">Auto-refreshing every 5 seconds</p>
            <p className="text-xs text-earth-600 dark:text-earth-300">Last updated: {new Date().toLocaleTimeString()}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-earth-800 text-earth-100 px-8 py-3 text-center text-sm">
        <p>
          Need help? Please ask a staff member at the front desk.
          {' '}
          <span className="text-earth-300">•</span>
          {' '}
          For technical issues, call: 1-800-LIBRARY
        </p>
      </div>
    </div>
  )
}