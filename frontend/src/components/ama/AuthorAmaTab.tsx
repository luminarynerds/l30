/**
 * Author AMA Tab
 * Shows the author's AMA sessions in the indie author dashboard.
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Clock, Radio, Archive, MessageCircle, Loader2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  listAmaSessions,
  type AmaSessionListItem,
  type AmaSessionStatus,
} from '@/api/domains/content/amas-api'

const STATUS_CONFIG: Record<
  AmaSessionStatus,
  { icon: React.ReactNode; color: string; label: string }
> = {
  upcoming: {
    icon: <Clock className="w-4 h-4" />,
    color: 'text-blue-500 dark:text-blue-400',
    label: 'Upcoming',
  },
  live: {
    icon: <Radio className="w-4 h-4" />,
    color: 'text-red-500 dark:text-red-400',
    label: 'Live',
  },
  grace_period: {
    icon: <Clock className="w-4 h-4" />,
    color: 'text-amber-500 dark:text-amber-400',
    label: 'Grace Period',
  },
  archived: {
    icon: <Archive className="w-4 h-4" />,
    color: 'text-gray-400 dark:text-gray-500',
    label: 'Archived',
  },
}

function SessionCard({ session }: { session: AmaSessionListItem }): React.ReactElement {
  const statusCfg = STATUS_CONFIG[session.status] ?? STATUS_CONFIG.archived

  const scheduledDate = session.scheduled_start
    ? new Date(session.scheduled_start).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null

  return (
    <Link
      to={`/ama/${session.id}`}
      className="flex items-start gap-4 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
    >
      {/* Status icon */}
      <div className={`mt-0.5 flex-shrink-0 ${statusCfg.color}`}>
        {statusCfg.icon}
      </div>

      {/* Session info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">{session.title}</h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <span className={`font-medium ${statusCfg.color}`}>{statusCfg.label}</span>

          {scheduledDate && (
            <span>{scheduledDate}</span>
          )}

          <span>
            {session.total_questions} question{session.total_questions !== 1 ? 's' : ''}
            {' · '}
            {session.total_answered} answered
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function AuthorAmaTab(): React.ReactElement {
  const { token } = useAuth()

  const { data, isLoading, error } = useQuery({
    queryKey: ['author-ama-sessions'],
    queryFn: () => listAmaSessions(),
    enabled: !!token,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl text-red-600 dark:text-red-400">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <p className="text-sm">Failed to load AMA sessions.</p>
      </div>
    )
  }

  const sessions = data?.items ?? []

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
        <MessageCircle className="w-12 h-12 mx-auto mb-3 text-lsc-dark/20 dark:text-lsc-cream/20" />
        <p className="text-lsc-dark/60 dark:text-lsc-cream/60">No AMA sessions yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} />
      ))}
    </div>
  )
}
