/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePrintJobs } from './usePrintJobs'

export function PrintRelease() {
  const { jobs, loading, fetchJobs, releaseJob } = usePrintJobs()

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  const heldJobs = jobs.filter(j => j.status === 'held' || j.status === 'submitted')

  if (loading) return <div className="motion-safe:animate-pulse h-32 bg-earth-100 dark:bg-earth-800 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Release Print Jobs</CardTitle>
      </CardHeader>
      <CardContent>
        {heldJobs.length === 0 ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">No jobs waiting for release</p>
        ) : (
          <div className="space-y-3">
            {heldJobs.map((job) => (
              <div key={job.id} className="flex justify-between items-center p-4 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-800">
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">{job.job_name}</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {job.pages} pages | {job.copies} copies | {job.color_mode}
                  </div>
                  {job.release_code && (
                    <div className="text-xs font-mono bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 inline-block px-2 py-1 rounded mt-1">
                      Release Code: {job.release_code}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-1">${job.cost.toFixed(2)}</div>
                  <button
                    onClick={() => releaseJob(job.id)}
                    className="px-4 py-2 bg-status-success-600 text-white rounded hover:bg-status-success-700"
                  >
                    Release & Pay
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
