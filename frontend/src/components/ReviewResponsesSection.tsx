/**
 * Review Responses Section Component
 * Displays author/staff responses to reviews with compose dialog
 */

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Plus, Loader2, Trash2 } from 'lucide-react'
import { clsx, formatDate } from '@/utils/helpers'
import toast from 'react-hot-toast'
import { ReviewResponse, eventReviewResponseAPI, strainReviewResponseAPI, indieEbookReviewResponseAPI } from '@/api/review-response-api'
import ResponseComposerDialog from './ResponseComposerDialog'
import { useTranslation } from '@/i18n'

interface ReviewResponsesSectionProps {
  reviewType: 'event' | 'strain' | 'indie-ebook'
  reviewId: number
  borrowId?: number
  canRespond: boolean
  currentUserId?: number
}

export default function ReviewResponsesSection({
  reviewType,
  reviewId,
  borrowId,
  canRespond,
  currentUserId,
}: ReviewResponsesSectionProps): React.ReactElement {
  const { t } = useTranslation()
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const queryClient = useQueryClient()

  // Determine which API to use based on review type
  const getApiModule = () => {
    if (reviewType === 'event') {
      return eventReviewResponseAPI
    } else if (reviewType === 'strain') {
      return strainReviewResponseAPI
    } else {
      return indieEbookReviewResponseAPI
    }
  }

  const api = getApiModule()
  const responseId = reviewType === 'indie-ebook' ? borrowId : reviewId

  // Fetch responses
  const { data: responses = [], isLoading } = useQuery({
    queryKey: [`review-responses-${reviewType}`, responseId],
    queryFn: () => api.get(responseId!, true),
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return api.delete(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`review-responses-${reviewType}`, responseId],
      })
      toast.success('Response deleted')
    },
    onError: (error: unknown) => {
      const axiosErr = error as { response?: { data?: { detail?: string } } }
      const errorMessage = axiosErr?.response?.data?.detail || 'Failed to delete response'
      toast.error(errorMessage)
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8" role="status" aria-live="polite" aria-label="Loading responses">
        <Loader2 className="w-5 h-5 motion-safe:animate-spin motion-reduce:animate-none text-lsc-orange" aria-hidden="true" />
      </div>
    )
  }

  const shouldShowComposer = canRespond && !responses.some((r: ReviewResponse) => r.author_id === currentUserId)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            Responses ({responses.length})
          </h3>
        </div>
        {shouldShowComposer && (
          <button
            onClick={() => setIsComposerOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors text-sm font-medium"
            aria-label="Add response"
          >
            <Plus className="w-4 h-4" />
            Respond
          </button>
        )}
      </div>

      {/* Responses List */}
      {responses.length === 0 ? (
        <div className="py-6 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          <p className="text-sm">No responses yet</p>
          {shouldShowComposer && (
            <p className="text-xs mt-2">{t('components.reviewResponsesSection.beTheFirstToRespond')}</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {responses.map((response: ReviewResponse) => (
            <ResponseItem
              key={response.id}
              response={response}
              onDelete={() => deleteMutation.mutate(response.id)}
              isDeleting={deleteMutation.isPending}
              canDelete={response.author_id === currentUserId}
              reviewType={reviewType}
            />
          ))}
        </div>
      )}

      {/* Composer Dialog */}
      {shouldShowComposer && (
        <ResponseComposerDialog
          isOpen={isComposerOpen}
          onClose={() => setIsComposerOpen(false)}
          reviewType={reviewType}
          reviewId={reviewId}
          {...(borrowId != null ? { borrowId } : {})}
          onSuccess={() => {
            setIsComposerOpen(false)
            queryClient.invalidateQueries({
              queryKey: [`review-responses-${reviewType}`, responseId],
            })
          }}
        />
      )}
    </div>
  )
}

interface ResponseItemProps {
  response: ReviewResponse
  onDelete: () => void
  isDeleting: boolean
  canDelete: boolean
  reviewType: string
}

function ResponseItem({
  response,
  onDelete,
  isDeleting,
  canDelete,
}: ResponseItemProps): React.ReactElement {
  const statusColors = {
    APPROVED: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    REJECTED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  }

  return (
    <div className="bg-lsc-cream dark:bg-earth-700 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
      {/* Author Badge */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-1">
          <div>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
              {response.author_name || 'Anonymous'}
            </p>
            <div className="flex items-center gap-2 mt-1">
              {response.is_staff_response && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-lsc-orange/20 text-lsc-orange">
                  Staff
                </span>
              )}
              <span className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                statusColors[response.moderation_status]
              )}>
                {response.moderation_status === 'APPROVED' ? 'Approved' :
                 response.moderation_status === 'PENDING' ? 'Pending Review' : 'Rejected'}
              </span>
            </div>
          </div>
        </div>

        {/* Delete Button */}
        {canDelete && (
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="p-1 text-lsc-dark/70 hover:text-lsc-dark hover:bg-lsc-white/50 dark:text-lsc-cream/70 dark:hover:text-lsc-cream dark:hover:bg-earth-600/50 rounded transition-colors disabled:opacity-50"
            aria-label="Delete response"
          >
            {isDeleting ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Content */}
      <p className="text-lsc-dark/80 dark:text-lsc-cream/80 text-sm leading-relaxed mb-3">
        {response.content}
      </p>

      {/* Timestamp */}
      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
        {formatDate(new Date(response.created_at))}
      </p>

      {/* Moderation Note (if rejected) */}
      {response.moderation_status === 'REJECTED' && (
        <div className="mt-3 p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
          <p className="text-xs text-red-700 dark:text-red-200">
            This response was not approved and is not displayed publicly.
          </p>
        </div>
      )}
    </div>
  )
}
