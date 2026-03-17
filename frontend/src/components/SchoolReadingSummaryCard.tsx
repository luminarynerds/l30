/**
 * SchoolReadingSummaryCard
 *
 * Shows a child's weekly school reading progress when in proxy mode.
 * Only renders if the child has an active school reading partnership.
 */

import { useEffect, useState } from 'react'
import { BookOpen, School, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

interface StudentReadingSummary {
  school_name: string | null
  teacher_name: string | null
  weekly_target_minutes: number
  weekly_logged_minutes: number
  status: 'on_track' | 'behind' | 'ahead' | 'no_partnership'
  current_book: string | null
}

interface SchoolReadingSummaryCardProps {
  userId: number
}

const statusConfig = {
  ahead: { label: 'Ahead', color: 'text-green-700 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30', icon: TrendingUp },
  on_track: { label: 'On Track', color: 'text-brand-accent dark:text-brand-accent-light', bg: 'bg-earth-100 dark:bg-earth-800/30', icon: Minus },
  behind: { label: 'Behind', color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', icon: TrendingDown },
  no_partnership: { label: '', color: '', bg: '', icon: Minus },
}

export default function SchoolReadingSummaryCard({ userId }: SchoolReadingSummaryCardProps) {
  const [summary, setSummary] = useState<StudentReadingSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    api.get(`${API_BASE}/school-partnerships/student-summary/${userId}`)
      .then((data: StudentReadingSummary) => {
        if (!cancelled) {
          setSummary(data.status !== 'no_partnership' ? data : null)
        }
      })
      .catch(() => {
        if (!cancelled) setSummary(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [userId])

  if (loading || !summary) return null

  const config = statusConfig[summary.status] || statusConfig.on_track
  const StatusIcon = config.icon
  const progressPercent = summary.weekly_target_minutes > 0
    ? Math.min(100, Math.round((summary.weekly_logged_minutes / summary.weekly_target_minutes) * 100))
    : 0

  return (
    <div className="p-4 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
      <div className="flex items-center gap-2 mb-3">
        <School className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
        <h3 className="font-semibold text-earth-900 dark:text-earth-50 text-sm">School Reading</h3>
        <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${config.bg} ${config.color}`}>
          <StatusIcon className="w-3 h-3 inline mr-1" />
          {config.label}
        </span>
      </div>

      {summary.school_name && (
        <p className="text-xs text-earth-600 dark:text-earth-300 mb-2">{summary.school_name}</p>
      )}

      {/* Progress bar */}
      <div className="mb-2">
        <div className="flex items-center justify-between text-xs text-earth-600 dark:text-earth-400 mb-1">
          <span className="flex items-center gap-1">
            <BookOpen className="w-3 h-3" />
            {summary.weekly_logged_minutes} min this week
          </span>
          <span>{summary.weekly_target_minutes} min goal</span>
        </div>
        <div className="w-full h-2 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              progressPercent >= 100
                ? 'bg-green-500'
                : progressPercent >= 70
                  ? 'bg-earth-500'
                  : 'bg-amber-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {summary.current_book && (
        <p className="text-xs text-earth-500 dark:text-earth-400 mt-2">
          Currently reading: <span className="font-medium">{summary.current_book}</span>
        </p>
      )}
    </div>
  )
}