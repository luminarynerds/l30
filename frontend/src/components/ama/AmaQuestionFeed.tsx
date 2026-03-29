/**
 * AmaQuestionFeed
 * Renders a list of AmaQuestionCard components with an empty state.
 */
import { MessageCircle } from 'lucide-react'
import type { AmaQuestion } from '@/api/domains/content/amas-api'
import AmaQuestionCard from './AmaQuestionCard'

interface AmaQuestionFeedProps {
  questions: AmaQuestion[]
  onUpvote?: (id: number) => void
  isAuthenticated?: boolean
}

export default function AmaQuestionFeed({
  questions,
  onUpvote,
  isAuthenticated = false,
}: AmaQuestionFeedProps): React.ReactElement {
  if (questions.length === 0) {
    return (
      <div className="text-center py-12">
        <MessageCircle
          className="w-10 h-10 mx-auto mb-3 text-lsc-dark/20 dark:text-lsc-cream/20"
          aria-hidden="true"
        />
        <p className="text-lg font-serif font-semibold text-lsc-dark/60 dark:text-lsc-cream/60">
          No questions yet
        </p>
        <p className="text-sm text-lsc-dark/40 dark:text-lsc-cream/40 mt-1">
          Be the first to ask!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {questions.map((q) => (
        <AmaQuestionCard
          key={q.id}
          question={q}
          {...(onUpvote ? { onUpvote } : {})}
          isAuthenticated={isAuthenticated}
        />
      ))}
    </div>
  )
}
