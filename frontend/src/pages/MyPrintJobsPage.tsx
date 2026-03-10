import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Printer, Plus, Clock, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { usePrintJobs } from '../features/printing/usePrintJobs'
import type { PrintJob } from '../features/printing/usePrintJobs'

type Tab = 'active' | 'history'

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  submitted: { label: 'Submitted', color: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light', icon: Clock },
  held: { label: 'Held', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300', icon: AlertCircle },
  queued: { label: 'Queued', color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300', icon: Loader2 },
  printing: { label: 'Printing', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300', icon: Printer },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-400', icon: XCircle },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', icon: XCircle },
}

function StatusBadge({ status }: { status: string }) {
  const config = (STATUS_CONFIG[status] ?? STATUS_CONFIG.submitted)!
  const Icon = config.icon
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      <Icon aria-hidden="true" className="w-3 h-3" />
      {config.label}
    </span>
  )
}

function JobCard({
  job,
  showActions,
  onCancel,
  onRelease,
}: {
  job: PrintJob
  showActions: boolean
  onCancel: (id: number) => void
  onRelease: (id: number) => void
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-earth-900 dark:text-earth-50 truncate">{job.job_name}</span>
          <StatusBadge status={job.status} />
        </div>
        <div className="text-sm text-earth-600 dark:text-earth-300 mt-1">
          {job.pages} {job.pages === 1 ? 'page' : 'pages'}
          {job.copies > 1 && ` \u00d7 ${job.copies} copies`}
          {' \u2022 '}
          {job.color_mode === 'color' ? 'Color' : 'B&W'}
          {job.double_sided && ' \u2022 Double-sided'}
          {' \u2022 '}
          ${job.cost.toFixed(2)}
        </div>
        <div className="text-xs text-earth-500 dark:text-earth-400 mt-1">
          {new Date(job.submitted_at).toLocaleString()}
          {job.completed_at && ` \u2022 Finished ${new Date(job.completed_at).toLocaleString()}`}
        </div>
        {job.release_code && (job.status === 'submitted' || job.status === 'held') && (
          <div className="mt-2 text-sm">
            <span className="text-earth-500 dark:text-earth-400">Release code: </span>
            <code className="font-mono font-bold text-lsc-orange dark:text-lsc-orange-light bg-lsc-orange/10 px-2 py-0.5 rounded">
              {job.release_code}
            </code>
          </div>
        )}
      </div>
      {showActions && (
        <div className="flex gap-2 shrink-0">
          {(job.status === 'submitted' || job.status === 'held') && (
            <button
              onClick={() => onRelease(job.id)}
              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Release
            </button>
          )}
          {!['completed', 'cancelled', 'failed'].includes(job.status) && (
            <button
              onClick={() => onCancel(job.id)}
              className="px-3 py-1.5 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function MyPrintJobsPage() {
  const { user } = useAuth()
  const { jobs, loading, error, fetchJobs, cancelJob, releaseJob } = usePrintJobs()
  const [tab, setTab] = useState<Tab>('active')

  useEffect(() => {
    fetchJobs(1, 100)
  }, [fetchJobs])

  const activeStatuses = ['submitted', 'held', 'queued', 'printing']
  const historyStatuses = ['completed', 'cancelled', 'failed']

  const activeJobs = jobs.filter(j => activeStatuses.includes(j.status))
  const historyJobs = jobs.filter(j => historyStatuses.includes(j.status))

  const displayJobs = tab === 'active' ? activeJobs : historyJobs

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-lg">
            <Printer aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">My Print Jobs</h1>
            {user && (
              <p className="text-sm text-earth-600 dark:text-earth-300">
                {activeJobs.length} active {activeJobs.length === 1 ? 'job' : 'jobs'}
              </p>
            )}
          </div>
        </div>
        <Link
          to="/print"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg transition-colors"
        >
          <Plus aria-hidden="true" className="w-4 h-4" />
          Submit New Job
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-earth-200 dark:border-earth-700" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'active'}
          onClick={() => setTab('active')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'active'
              ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
              : 'border-transparent text-earth-600 dark:text-earth-400 hover:text-earth-900 dark:hover:text-earth-200'
          }`}
        >
          Active ({activeJobs.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'history'}
          onClick={() => setTab('history')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'history'
              ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
              : 'border-transparent text-earth-600 dark:text-earth-400 hover:text-earth-900 dark:hover:text-earth-200'
          }`}
        >
          History ({historyJobs.length})
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse h-24 bg-earth-100 dark:bg-earth-800 rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => fetchJobs(1, 100)}
            className="mt-3 text-sm text-lsc-orange hover:underline"
          >
            Try again
          </button>
        </div>
      ) : displayJobs.length === 0 ? (
        <div className="text-center py-12">
          <Printer className="w-10 h-10 text-earth-400 dark:text-earth-500 mx-auto mb-3" />
          <p className="text-earth-600 dark:text-earth-300 mb-4">
            {tab === 'active' ? 'No active print jobs' : 'No print history yet'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/print"
              className="text-sm text-lsc-orange hover:underline"
            >
              Submit a print job
            </Link>
            <span className="hidden sm:inline text-earth-400">&middot;</span>
            <Link
              to="/guides/check-print-jobs"
              className="text-sm text-lsc-orange hover:underline"
            >
              Learn about printing
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {displayJobs.map(job => (
            <JobCard
              key={job.id}
              job={job}
              showActions={tab === 'active'}
              onCancel={cancelJob}
              onRelease={releaseJob}
            />
          ))}
        </div>
      )}
    </div>
  )
}
