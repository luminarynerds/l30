import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, MessageCircle, ThumbsUp, Send, Star, Clock, CheckCircle, XCircle, Users, Radio } from 'lucide-react'
import { useAmaDetail, useAmaModeration, useAmaPending } from '@/hooks/useAma'
import { useAuth } from '@/contexts/AuthContext'

const STAFF_ROLES = new Set(['STAFF', 'ADMIN', 'SUPER_ADMIN', 'DIRECTOR'])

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
  const canSubmitQuestion = session && session.status !== 'archived'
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
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          <div className="h-24 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 dark:text-gray-400">AMA session not found.</p>
        <Link to="/amas" className="mt-4 inline-block text-lsc-orange hover:underline">Back to AMAs</Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link to="/amas" className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-lsc-orange mb-6">
        <ArrowLeft className="w-4 h-4" /> All AMAs
      </Link>

      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {session.status === 'live' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                  LIVE
                </span>
              )}
              {session.status === 'grace_period' && (
                <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full">
                  Grace Period
                </span>
              )}
              {session.status === 'upcoming' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
                  <Clock className="w-3 h-3" /> Upcoming
                </span>
              )}
              {session.status === 'archived' && (
                <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 rounded-full">
                  Archived
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{session.event_title}</h1>
            {session.event_start_time && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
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
              <div className="w-12 h-12 rounded-full bg-lsc-orange/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-lsc-orange" />
              </div>
            )}
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100">{session.author.name}</p>
              {session.author.bio && (
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 max-w-xs">{session.author.bio}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 mt-4 text-sm text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1"><MessageCircle className="w-4 h-4" />{session.total_questions} questions</span>
          <span className="flex items-center gap-1"><CheckCircle className="w-4 h-4" />{session.total_answered} answered</span>
        </div>

        {/* Staff controls */}
        {isStaff && session.status !== 'archived' && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
            {session.status === 'upcoming' && (
              <button
                onClick={() => handleUpdateStatus('live')}
                className="px-3 py-1.5 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5" /> Go Live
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
              className="px-3 py-1.5 text-sm font-medium bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      {/* Staff moderation queue */}
      {isStaff && pendingQuestions && pendingQuestions.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-6">
          <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-3">
            Pending Moderation ({pendingQuestions.length})
          </h2>
          <div className="space-y-3">
            {pendingQuestions.map((q) => (
              <div key={q.id} className="bg-white dark:bg-gray-800 rounded-lg p-3 flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="text-sm text-gray-700 dark:text-gray-300">{q.question_text}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{q.asked_by_name || 'Anonymous'}</p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() => handleModerate(q.id, 'approved')}
                    className="p-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 transition-colors"
                    title="Approve"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleModerate(q.id, 'rejected', 'Not appropriate')}
                    className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 transition-colors"
                    title="Reject"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question submission */}
      {canSubmitQuestion && user && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Ask a question</h2>
          <div className="flex gap-2">
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="What would you like to ask the author? (min 10 characters)"
              className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:text-gray-100"
              rows={2}
            />
            <button
              onClick={onSubmitQuestion}
              disabled={questionText.length < 10 || isSubmitting}
              className="self-end px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Your question will be reviewed by staff before appearing.
          </p>
        </div>
      )}

      {/* Q&A Thread */}
      <div className="space-y-4">
        {questions.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <MessageCircle className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>No questions yet. Be the first to ask!</p>
          </div>
        ) : (
          questions.map((q) => (
            <div
              key={q.id}
              className={`bg-white dark:bg-gray-800 rounded-xl border ${
                q.is_featured
                  ? 'border-lsc-orange/50 ring-1 ring-lsc-orange/20'
                  : 'border-gray-200 dark:border-gray-700'
              } p-4`}
            >
              {q.is_featured && (
                <div className="flex items-center gap-1 text-lsc-orange text-xs font-semibold mb-2">
                  <Star className="w-3.5 h-3.5 fill-current" /> Featured
                </div>
              )}

              <div className="flex items-start gap-3">
                <button
                  onClick={() => handleToggleUpvote(q.id)}
                  className={`shrink-0 flex flex-col items-center gap-0.5 pt-0.5 ${
                    q.user_has_upvoted
                      ? 'text-lsc-orange'
                      : 'text-gray-400 dark:text-gray-500 hover:text-lsc-orange'
                  } transition-colors`}
                  disabled={session.status === 'archived'}
                >
                  <ThumbsUp className={`w-5 h-5 ${q.user_has_upvoted ? 'fill-current' : ''}`} />
                  <span className="text-xs font-medium">{q.upvote_count}</span>
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-gray-100">{q.question_text}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {q.asked_by_name || 'Anonymous'} &middot; {new Date(q.created_at).toLocaleDateString()}
                  </p>

                  {q.answer_text && (
                    <div className="mt-3 pl-4 border-l-2 border-lsc-orange/30">
                      <p className="text-sm font-medium text-lsc-orange mb-1">{session.author.name}</p>
                      <p className="text-gray-700 dark:text-gray-300 text-sm whitespace-pre-wrap">{q.answer_text}</p>
                      {q.answered_at && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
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
                            className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:text-gray-100"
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
                              className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAnswerDrafts((prev) => ({ ...prev, [q.id]: '' }))}
                          className="text-xs text-lsc-orange hover:underline"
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
                        className="text-xs text-gray-500 hover:text-lsc-orange"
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
