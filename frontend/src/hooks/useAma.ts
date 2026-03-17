import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import {
  listAmaSessions,
  getAmaDetail,
  getAuthorSessions,
  submitQuestion,
  toggleUpvote,
  getPendingQuestions,
  moderateQuestion,
  featureQuestion,
  reorderQuestion,
  updateAmaStatus,
  answerQuestion,
} from '@/api/domains/content/amas-api'

const AMA_KEYS = {
  all: ['amas'] as const,
  list: (status?: string) => [...AMA_KEYS.all, 'list', status] as const,
  detail: (id: number) => [...AMA_KEYS.all, 'detail', id] as const,
  pending: (id: number) => [...AMA_KEYS.all, 'pending', id] as const,
  author: (authorId: number) => [...AMA_KEYS.all, 'author', authorId] as const,
}

export function useAmaList(status?: string) {
  return useQuery({
    queryKey: AMA_KEYS.list(status),
    queryFn: () => listAmaSessions(status ? { status } : undefined),
  })
}

export function useAmaDetail(sessionId: number) {
  const { token } = useAuth()
  const { announceToScreenReader } = useUnifiedAccessibility()
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const query = useQuery({
    queryKey: AMA_KEYS.detail(sessionId),
    queryFn: () => getAmaDetail(sessionId, token || undefined),
    enabled: sessionId > 0,
  })

  const handleSubmitQuestion = async (questionText: string) => {
    if (!token || !sessionId) return
    setIsSubmitting(true)
    try {
      await submitQuestion(token, sessionId, questionText)
      toast.success('Question submitted for review')
      announceToScreenReader('Question submitted for review')
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
    } catch {
      toast.error('Failed to submit question')
      announceToScreenReader('Failed to submit question')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleUpvote = async (questionId: number) => {
    if (!token) return
    try {
      const result = await toggleUpvote(token, questionId)
      const message = result.is_upvoted ? 'Upvoted' : 'Upvote removed'
      announceToScreenReader(message)
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
    } catch {
      toast.error('Failed to update vote')
    }
  }

  return {
    session: query.data?.session,
    questions: query.data?.questions ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isSubmitting,
    handleSubmitQuestion,
    handleToggleUpvote,
  }
}

export function useAmaPending(sessionId: number) {
  const { token } = useAuth()

  return useQuery({
    queryKey: AMA_KEYS.pending(sessionId),
    queryFn: () => getPendingQuestions(token!, sessionId),
    enabled: sessionId > 0 && !!token,
  })
}

export function useAmaModeration(sessionId: number) {
  const { token } = useAuth()
  const { announceToScreenReader } = useUnifiedAccessibility()
  const queryClient = useQueryClient()

  const handleModerate = async (questionId: number, action: string, reason?: string) => {
    if (!token) return
    try {
      await moderateQuestion(token, questionId, action, reason)
      const label = action === 'approve' ? 'approved' : 'rejected'
      toast.success(`Question ${label}`)
      announceToScreenReader(`Question ${label}`)
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.pending(sessionId) })
    } catch {
      toast.error('Failed to moderate question')
    }
  }

  const handleFeature = async (questionId: number) => {
    if (!token) return
    try {
      await featureQuestion(token, questionId)
      toast.success('Question featured')
      announceToScreenReader('Question featured')
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
    } catch {
      toast.error('Failed to feature question')
    }
  }

  const handleReorder = async (questionId: number, order: number) => {
    if (!token) return
    try {
      await reorderQuestion(token, questionId, order)
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
    } catch {
      toast.error('Failed to reorder question')
    }
  }

  const handleUpdateStatus = async (status: string) => {
    if (!token) return
    try {
      await updateAmaStatus(token, sessionId, status)
      toast.success(`Session ${status}`)
      announceToScreenReader(`Session ${status}`)
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.all })
    } catch {
      toast.error('Failed to update session status')
    }
  }

  const handleAnswer = async (questionId: number, answerText: string, guestToken?: string) => {
    if (!token) return
    try {
      await answerQuestion(token, questionId, answerText, guestToken)
      toast.success('Answer submitted')
      announceToScreenReader('Answer submitted')
      queryClient.invalidateQueries({ queryKey: AMA_KEYS.detail(sessionId) })
    } catch {
      toast.error('Failed to submit answer')
    }
  }

  return { handleModerate, handleFeature, handleReorder, handleUpdateStatus, handleAnswer }
}

export function useAuthorAmas(authorId: number) {
  return useQuery({
    queryKey: AMA_KEYS.author(authorId),
    queryFn: () => getAuthorSessions(authorId),
    enabled: authorId > 0,
  })
}
