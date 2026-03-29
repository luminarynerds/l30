/**
 * AmaQuestionCard
 * Displays a single AMA question with upvote, featured badge, and author answer.
 */
import { useState } from 'react'
import { ThumbsUp, Star, MessageCircle } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { AmaQuestion } from '@/api/domains/content/amas-api'

interface AmaQuestionCardProps {
  question: AmaQuestion
  onUpvote?: (id: number) => void
  isAuthenticated?: boolean
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

export default function AmaQuestionCard({
  question,
  onUpvote,
  isAuthenticated = false,
}: AmaQuestionCardProps): React.ReactElement {
  const [optimisticUpvoted, setOptimisticUpvoted] = useState(question.patron_has_upvoted)
  const [optimisticCount, setOptimisticCount] = useState(question.upvote_count)

  const handleUpvote = () => {
    if (!onUpvote) return
    setOptimisticUpvoted((prev: boolean) => !prev)
    setOptimisticCount((prev: number) => (optimisticUpvoted ? prev - 1 : prev + 1))
    onUpvote(question.id)
  }

  const displayName = question.patron_display_name || 'Anonymous'

  return (
    <article
      className={clsx(
        'bg-lsc-white dark:bg-earth-800 rounded-lg border p-4 space-y-3 transition-colors',
        question.is_featured
          ? 'border-lsc-orange/40 ring-1 ring-lsc-orange/20'
          : 'border-lsc-border dark:border-earth-700',
      )}
      aria-label={`Question from ${displayName}`}
    >
      {/* Featured badge */}
      {question.is_featured && (
        <div className="flex items-center gap-1 text-lsc-orange text-xs font-semibold">
          <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          Featured Question
        </div>
      )}

      <div className="flex items-start gap-3">
        {/* Upvote button */}
        <button
          onClick={handleUpvote}
          disabled={!isAuthenticated || !onUpvote}
          className={clsx(
            'shrink-0 flex flex-col items-center gap-0.5 pt-0.5 transition-colors',
            optimisticUpvoted
              ? 'text-lsc-orange'
              : 'text-lsc-dark/30 dark:text-lsc-cream/40 hover:text-lsc-orange dark:hover:text-lsc-orange-light',
            (!isAuthenticated || !onUpvote) && 'cursor-default',
          )}
          aria-label={`${optimisticUpvoted ? 'Remove upvote from' : 'Upvote'} question`}
        >
          <ThumbsUp
            className={clsx('w-5 h-5', optimisticUpvoted && 'fill-current')}
            aria-hidden="true"
          />
          <span className="text-xs font-medium">{optimisticCount}</span>
        </button>

        <div className="flex-1 min-w-0">
          {/* Question text */}
          <p className="text-lsc-dark dark:text-lsc-cream">{question.question_text}</p>

          {/* Meta: name + timestamp */}
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
            {displayName} &middot; {formatRelativeTime(question.created_at)}
          </p>

          {/* Author answer */}
          {question.answer_text && (
            <div className="mt-4 pl-4 border-l-2 border-lsc-orange/30">
              <div className="flex items-center gap-1 text-sm font-semibold text-lsc-orange dark:text-lsc-orange-light mb-1">
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Author&apos;s Answer
              </div>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap">
                {question.answer_text}
              </p>
              {question.answered_at && (
                <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 mt-1">
                  {formatRelativeTime(question.answered_at)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
