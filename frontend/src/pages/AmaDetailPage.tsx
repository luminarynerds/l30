import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, MessageCircle, ThumbsUp, Send, Star, Clock,
  CheckCircle, XCircle, Users, Radio, Loader, AlertCircle,
} from 'lucide-react'
import { useAmaDetail, useAmaModeration, useAmaPending } from '@/hooks/useAma'
import { useAuth } from '@/contexts/AuthContext'
import { clsx } from '@/utils/helpers'

const STAFF_ROLES = new Set(['STAFF', 'ADMIN', 'SUPER_ADMIN', 'DIRECTOR'])

function StatusBadge({ status }: { status: string }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full">
        <span className="w-1.5 h-1.5 bg-red-500 rounded-full motion-safe:animate-pulse" aria-hidden="true" />
        LIVE
      </span>
    )
  }
  if (status === 'grace_period') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full">
        Grace Period
      </span>
    )
  }
  if (status === 'upcoming') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
        <Clock className="w-3 h-3" aria-hidden="true" /> Upcoming
      </span>
    )
  }
  if (status === 'archived') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-300 rounded-full">
        Archived
      </span>
    )
  }
  return null
}

export default function AmaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const sessionId = Number(id) || 0
  const { session, questions, isLoading, isSubmitting, handleSubmitQuestion, handleToggleUpvote } = useAmaDetail(sessionId)
  const { data: pendingQuestions } = useAmaPending(sessionId)
  const { handleModerate, handleFeature, handleUpdateStatus, handleAnswer } = useAmaModeration(sessionId)
  const { user } = useAuth()

  const [questionText, setQuestionText] = useState('')
  const [answerDrafts, setAnswerDrafts] = useState<Record<number, string>>({})

  const isStaff = user && STAFF_ROLES.has(user.role?.toUpperCase?.() || '')
  const canSubmitQuestion = session && session.status !== 'archived' && user
  const isLiveOrGrace = session && (session.status === 'live' || session.status === 'grace_period')

  const onSubmitQuestion = async () => {
    if (!questionText.trim() || questionText.length < 10) return
    await handleSubmitQuestion(questionText)
    setQuestionText('')
  }

  const onAnswer = async (questionId: number) => {
    const text = answerDrafts[questionId]
    if (!text?.trim()) return
    await handleAnswer(questionId, text)
    setAnswerDrafts((prev) => {
      const next = { ...prev }
      delete next[questionId]
      return next
    })
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-4">
          <div className="h-8 bg-lsc-cream dark:bg-earth-800 rounded w-1/3 motion-safe:animate-pulse" aria-hidden="true" />
          <div className="h-40 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
          <div className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
          <div className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30" aria-hidden="true" />
        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-lg">AMA session not found.</p>
        <Link to="/amas" className="mt-4 inline-flex items-center gap-1 text-lsc-orange hover:underline">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to AMAs
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Back link */}
      <Link
        to="/amas"
        className="inline-flex items-center gap-1 text-sm text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All AMAs
      </Link>

      {/* Session Header */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl border border-lsc-border dark:border-earth-700 p-6">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <StatusBadge status={session.status} />
            </div>
            <h1 className="text-xl md:text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {session.event_title}
            </h1>
            {session.event_start_time && (
              <p className="mt-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/60 flex items-center gap-1">
                <Clock className="w-4 h-4" aria-hidden="true" />
                {new Date(session.event_start_time).toLocaleDateString(undefined, {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
                })}
              </p>
            )}
          </div>

          {/* Author */}
          <div className="flex items-center gap-3 shrink-0">
            {session.author.photo_url ? (
              <img src={session.author.photo_url} alt="" className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                <Users className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              </div>
            )}
            <div>
              <p className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{session.author.name}</p>
              {session.author.bio && (
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 line-clamp-2 max-w-xs">{session.author.bio}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 text-sm text-lsc-dark/50 dark:text-lsc-cream/60">
          <span className="flex items-center gap-1">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            {session.total_questions} questions
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle className="w-4 h-4" aria-hidden="true" />
            {session.total_answered} answered
          </span>
        </div>

        {/* Staff controls */}
        {isStaff && session.status !== 'archived' && (
          <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 flex flex-wrap gap-2">
            {session.status === 'upcoming' && (
              <button
                onClick={() => handleUpdateStatus('live')}
                className="px-3 py-1.5 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" /> Go Live
              </button>
            )}
            {session.status === 'live' && (
              <button
                onClick={() => handleUpdateStatus('grace_period')}
                className="px-3 py-1.5 text-sm font-medium bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
              >
                Start Grace Period
              </button>
            )}
            <button
              onClick={() => handleUpdateStatus('archived')}
              className="px-3 py-1.5 text-sm font-medium bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      {/* Staff moderation queue */}
      {isStaff && pendingQuestions && pendingQuestions.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            Pending Moderation ({pendingQuestions.length})
          </h2>
          <div className="space-y-3">
            {pendingQuestions.map((q) => (
              <div
                key={q.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 flex items-start justify-between gap-3 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">{q.question_text}</p>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
                    {q.asked_by_name || 'Anonymous'} -- {new Date(q.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() => handleModerate(q.id, 'approved')}
                    className="p-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50 transition-colors"
                    title="Approve"
                    aria-label={`Approve question from ${q.asked_by_name || 'Anonymous'}`}
                  >
                    <CheckCircle className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => handleModerate(q.id, 'rejected', 'Not appropriate')}
                    className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors"
                    title="Reject"
                    aria-label={`Reject question from ${q.asked_by_name || 'Anonymous'}`}
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question submission */}
      {canSubmitQuestion && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
          <h2 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            Ask a question
          </h2>
          <div className="flex gap-3">
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="What would you like to ask the author? (min 10 characters)"
              className="flex-1 resize-none rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:border-lsc-orange"
              rows={2}
            />
            <button
              onClick={onSubmitQuestion}
              disabled={questionText.length < 10 || isSubmitting}
              className="self-end px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              Send
            </button>
          </div>
          <p className="mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
            Your question will be reviewed by staff before appearing publicly.
          </p>
        </div>
      )}

      {/* Not logged in prompt */}
      {!user && session.status !== 'archived' && (
        <div className="bg-lsc-cream/50 dark:bg-earth-900/50 border border-lsc-border dark:border-earth-700 rounded-xl p-5 text-center">
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
            <Link to="/login" className="text-lsc-orange hover:underline font-medium">Sign in</Link> to ask a question or upvote.
          </p>
        </div>
      )}

      {/* Q&A Thread */}
      <div className="space-y-4">
        <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          Questions & Answers
          {questions.length > 0 && (
            <span className="text-sm font-normal text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
              ({questions.length})
            </span>
          )}
        </h2>

        {questions.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-10 h-10 mx-auto mb-3 text-lsc-dark/20 dark:text-lsc-cream/20" aria-hidden="true" />
            <p className="text-lsc-dark/50 dark:text-lsc-cream/60">No questions yet. Be the first to ask!</p>
          </div>
        ) : (
          questions.map((q) => (
            <div
              key={q.id}
              className={clsx(
                'bg-lsc-white dark:bg-earth-800 rounded-xl border p-5 transition-colors',
                q.is_featured
                  ? 'border-lsc-orange/40 ring-1 ring-lsc-orange/20'
                  : 'border-lsc-border dark:border-earth-700'
              )}
            >
              {q.is_featured && (
                <div className="flex items-center gap-1 text-lsc-orange text-xs font-semibold mb-3">
                  <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Featured Question
                </div>
              )}

              <div className="flex items-start gap-3">
                {/* Upvote button */}
                <button
                  onClick={() => handleToggleUpvote(q.id)}
                  className={clsx(
                    'shrink-0 flex flex-col items-center gap-0.5 pt-0.5 transition-colors',
                    q.user_has_upvoted
                      ? 'text-lsc-orange'
                      : 'text-lsc-dark/30 dark:text-lsc-cream/40 hover:text-lsc-orange dark:hover:text-lsc-orange-light'
                  )}
                  disabled={session.status === 'archived' || !user}
                  aria-label={`${q.user_has_upvoted ? 'Remove upvote from' : 'Upvote'} question: ${q.question_text.slice(0, 40)}`}
                >
                  <ThumbsUp className={clsx('w-5 h-5', q.user_has_upvoted && 'fill-current')} aria-hidden="true" />
                  <span className="text-xs font-medium">{q.upvote_count}</span>
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-lsc-dark dark:text-lsc-cream">{q.question_text}</p>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
                    {q.asked_by_name || 'Anonymous'} &middot; {new Date(q.created_at).toLocaleDateString()}
                  </p>

                  {/* Answer */}
                  {q.answer_text && (
                    <div className="mt-4 pl-4 border-l-2 border-lsc-orange/30">
                      <p className="text-sm font-semibold text-lsc-orange dark:text-lsc-orange-light mb-1">
                        {session.author.name}
                      </p>
                      <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap">
                        {q.answer_text}
                      </p>
                      {q.answered_at && (
                        <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 mt-1">
                          {new Date(q.answered_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Staff: answer input for unanswered questions */}
                  {isStaff && !q.answer_text && isLiveOrGrace && (
                    <div className="mt-3">
                      {answerDrafts[q.id] !== undefined ? (
                        <div className="flex gap-2">
                          <textarea
                            value={answerDrafts[q.id] ?? ''}
                            onChange={(e) => setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="Type the author's answer..."
                            className="flex-1 resize-none rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-500 focus:outline-none focus:border-lsc-orange"
                            rows={2}
                          />
                          <div className="flex flex-col gap-1 self-end">
                            <button
                              onClick={() => onAnswer(q.id)}
                              disabled={!answerDrafts[q.id]?.trim()}
                              className="px-3 py-1.5 text-xs font-medium bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors"
                            >
                              Post
                            </button>
                            <button
                              onClick={() => setAnswerDrafts((prev) => { const n = { ...prev }; delete n[q.id]; return n })}
                              className="px-3 py-1.5 text-xs text-lsc-dark/50 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAnswerDrafts((prev) => ({ ...prev, [q.id]: '' }))}
                          className="text-xs text-lsc-orange hover:underline font-medium"
                        >
                          Answer this question
                        </button>
                      )}
                    </div>
                  )}

                  {/* Staff feature toggle */}
                  {isStaff && (
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => handleFeature(q.id)}
                        className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
                      >
                        {q.is_featured ? 'Unfeature' : 'Feature'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
