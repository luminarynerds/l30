/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePrintJobs } from './usePrintJobs'

export function PrintQueue() {
  const { jobs, loading, error, fetchJobs, cancelJob, releaseJob } = usePrintJobs()

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  if (loading) return <div className="motion-safe:animate-pulse h-32 bg-earth-100 dark:bg-earth-800 rounded-lg" />
  if (error) return <div className="text-status-danger-600 dark:text-status-danger-400 p-4">{error}</div>

  const pendingJobs = jobs.filter(j => ['submitted', 'held', 'queued'].includes(j.status))

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Print Queue ({pendingJobs.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {pendingJobs.length === 0 ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">No pending print jobs</p>
        ) : (
          <div className="space-y-3">
            {pendingJobs.map((job) => (
              <div key={job.id} className="flex justify-between items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg">
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">{job.job_name}</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {job.pages} pages - {job.color_mode} - ${job.cost.toFixed(2)}
                  </div>
                  <div className="text-xs text-earth-600 dark:text-earth-400">
                    Status: {job.status} | {new Date(job.submitted_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  {(job.status === 'submitted' || job.status === 'held') && (
                    <button
                      onClick={() => releaseJob(job.id)}
                      className="px-3 py-1 bg-status-success-600 text-white text-sm rounded hover:bg-status-success-700"
                    >
                      Release
                    </button>
                  )}
                  {job.status !== 'completed' && job.status !== 'cancelled' && (
                    <button
                      onClick={() => cancelJob(job.id)}
                      className="px-3 py-1 border border-status-danger-300 dark:border-status-danger-700 text-status-danger-600 dark:text-status-danger-400 text-sm rounded hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
