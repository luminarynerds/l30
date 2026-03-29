/**
 * AmaSessionHeader
 * Displays session title, status badge, author info, description,
 * and question/answer counts.
 */
import {
  Clock,
  Radio,
  CheckCircle,
  Archive,
  MessageCircle,
  Users,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { AmaSessionDetail, AmaAuthorSummary } from '@/api/domains/content/amas-api'

interface AmaSessionHeaderProps {
  session: AmaSessionDetail
}

/* Status badge configuration */
const STATUS_CONFIG: Record<
  string,
  { label: string; icon: React.ElementType; className: string; pulse?: boolean }
> = {
  upcoming: {
    label: 'Upcoming',
    icon: Clock,
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  },
  live: {
    label: 'LIVE',
    icon: Radio,
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    pulse: true,
  },
  grace_period: {
    label: 'Grace Period',
    icon: CheckCircle,
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  },
  archived: {
    label: 'Archived',
    icon: Archive,
    className: 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-300',
  },
}

function StatusBadge({ status }: { status: string }): React.ReactElement | null {
  const config = STATUS_CONFIG[status]
  if (!config) return null
  const Icon = config.icon

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full',
        config.className,
      )}
    >
      {config.pulse === true && (
        <span
          className="w-1.5 h-1.5 bg-red-500 rounded-full motion-safe:animate-pulse"
          aria-hidden="true"
        />
      )}
      <Icon className="w-3 h-3" aria-hidden="true" />
      {config.label}
    </span>
  )
}

/* Author info helpers — extract display name/bio/photo from either indie or guest fields */
function getAuthorName(author: AmaAuthorSummary): string {
  return author.pen_name ?? author.guest_author_name ?? 'Unknown Author'
}

function getAuthorBio(author: AmaAuthorSummary): string | null {
  return author.bio ?? author.guest_author_bio
}

function getAuthorPhoto(author: AmaAuthorSummary): string | null {
  return author.profile_image_url ?? author.guest_author_photo_url
}

export default function AmaSessionHeader({
  session,
}: AmaSessionHeaderProps): React.ReactElement {
  const authorName = getAuthorName(session.author)
  const authorBio = getAuthorBio(session.author)
  const authorPhoto = getAuthorPhoto(session.author)

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
      {/* Status + title */}
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            <StatusBadge status={session.status} />
          </div>
          <h1 className="text-xl md:text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {session.title}
          </h1>
          {session.description && (
            <p className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {session.description}
            </p>
          )}
          {session.scheduled_start && (
            <p className="mt-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/60 flex items-center gap-1">
              <Clock className="w-4 h-4" aria-hidden="true" />
              {new Date(session.scheduled_start).toLocaleDateString(undefined, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          )}
        </div>

        {/* Author info */}
        <div className="flex items-center gap-3 shrink-0">
          {authorPhoto ? (
            <img
              src={authorPhoto}
              alt={`${authorName}'s photo`}
              className="w-12 h-12 rounded-full object-cover"
              onError={(e) => {
                ;(e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
              <Users className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            </div>
          )}
          <div>
            <p className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {authorName}
            </p>
            {authorBio && (
              <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 line-clamp-2 max-w-xs">
                {authorBio}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 pt-4 border-t border-lsc-border dark:border-earth-700 text-sm text-lsc-dark/50 dark:text-lsc-cream/60">
        <span className="flex items-center gap-1">
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          {session.total_questions} question{session.total_questions !== 1 ? 's' : ''}
        </span>
        <span className="flex items-center gap-1">
          <CheckCircle className="w-4 h-4" aria-hidden="true" />
          {session.total_answered} answered
        </span>
      </div>
    </div>
  )
}
