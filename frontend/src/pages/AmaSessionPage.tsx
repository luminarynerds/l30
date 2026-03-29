/**
 * AmaSessionPage
 * Public AMA session detail page with live Q&A feed, SSE updates,
 * question submission, and upvoting.
 */
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import AmaSessionHeader from '@/components/ama/AmaSessionHeader'
import AmaQuestionFeed from '@/components/ama/AmaQuestionFeed'
import AmaSubmitForm from '@/components/ama/AmaSubmitForm'
import { useAmaStream } from '@/hooks/useAmaStream'
import {
  getAmaDetail,
  submitQuestion,
  toggleUpvote,
} from '@/api/domains/content/amas-api'
import type { AmaDetailResponse } from '@/api/domains/content/amas-api'
import { Loader, WifiOff, Wifi, ArrowLeft, AlertCircle } from 'lucide-react'

export default function AmaSessionPage() {
  const { id } = useParams<{ id: string }>()
  const sessionId = Number(id) || 0
  const queryClient = useQueryClient()
  const { token, isAuthenticated } = useAuth()

  const queryKey = ['ama', sessionId] as const

  const { data, isLoading, isError } = useQuery<AmaDetailResponse>({
    queryKey,
    queryFn: () => getAmaDetail(sessionId, token ?? undefined),
    enabled: sessionId > 0,
    refetchInterval: 30_000,
  })

  const session = data?.session ?? null
  const questions = data?.questions ?? []

  const isLive = session?.status === 'live'
  const isGracePeriod = session?.status === 'grace_period'
  const isStreaming = isLive || isGracePeriod

  // SSE for real-time updates during live/grace sessions
  const { isConnected } = useAmaStream({
    sessionId,
    enabled: isStreaming && sessionId > 0,
  })

  // Submit question mutation
  const submitMutation = useMutation({
    mutationFn: async (questionText: string) => {
      if (!token) throw new Error('You must be signed in to ask a question.')
      return submitQuestion(token, sessionId, questionText)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey })
    },
  })

  // Upvote mutation
  const upvoteMutation = useMutation({
    mutationFn: async (questionId: number) => {
      if (!token) throw new Error('You must be signed in to upvote.')
      return toggleUpvote(token, questionId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey })
    },
  })

  const handleSubmitQuestion = async (text: string) => {
    await submitMutation.mutateAsync(text)
  }

  const handleUpvote = (questionId: number) => {
    upvoteMutation.mutate(questionId)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Loader
          className="w-8 h-8 mx-auto mb-4 text-lsc-orange motion-safe:animate-spin"
          aria-hidden="true"
        />
        <p className="text-lsc-dark/60 dark:text-lsc-cream/70">Loading session...</p>
      </div>
    )
  }

  // Error / not found
  if (isError || !session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <AlertCircle
          className="w-12 h-12 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30"
          aria-hidden="true"
        />
        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-lg">
          AMA session not found.
        </p>
        <Link
          to="/amas"
          className="mt-4 inline-flex items-center gap-1 text-lsc-orange hover:underline"
        >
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

      {/* Session header */}
      <AmaSessionHeader session={session} />

      {/* Connection status indicator (only shown during live/grace sessions) */}
      {isStreaming && (
        <div className="flex items-center gap-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
          {isConnected ? (
            <>
              <Wifi className="w-4 h-4 text-green-500" aria-hidden="true" />
              <span>Live updates connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-400" aria-hidden="true" />
              <span>Reconnecting...</span>
            </>
          )}
        </div>
      )}

      {/* Question submission form (authenticated + live only) */}
      {isAuthenticated && isLive && (
        <AmaSubmitForm onSubmit={handleSubmitQuestion} />
      )}

      {/* Sign-in prompt for unauthenticated users during live sessions */}
      {!isAuthenticated && isLive && (
        <div className="bg-lsc-cream/50 dark:bg-earth-900/50 border border-lsc-border dark:border-earth-700 rounded-xl p-5 text-center">
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
            <Link
              to="/login"
              className="text-lsc-orange hover:underline font-medium"
            >
              Sign in
            </Link>{' '}
            to ask a question or upvote.
          </p>
        </div>
      )}

      {/* Question feed */}
      <div>
        <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Questions &amp; Answers
          {questions.length > 0 && (
            <span className="text-sm font-normal text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
              ({questions.length})
            </span>
          )}
        </h2>
        <AmaQuestionFeed
          questions={questions}
          {...(isAuthenticated ? { onUpvote: handleUpvote } : {})}
          isAuthenticated={isAuthenticated}
        />
      </div>
    </div>
  )
}
