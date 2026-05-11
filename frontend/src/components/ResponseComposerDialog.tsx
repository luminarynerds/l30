/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Response Composer Dialog Component
 * Dialog for authors/staff to compose responses to reviews
 */

import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X, Send, Loader2, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import toast from 'react-hot-toast'
import {
  eventReviewResponseAPI,
  strainReviewResponseAPI,
  indieEbookReviewResponseAPI,
  type CreateReviewResponseRequest,
} from '@/api/review-response-api'
import { useTranslation} from '@/i18n'

interface ResponseComposerDialogProps {
  isOpen: boolean
  onClose: () => void
  reviewType: 'event' | 'strain' | 'indie-ebook'
  reviewId: number
  borrowId?: number
  onSuccess?: () => void
}

const MIN_CONTENT_LENGTH = 10
const MAX_CONTENT_LENGTH = 2000

export default function ResponseComposerDialog({
  isOpen,
  onClose,
  reviewType,
  reviewId,
  borrowId,
  onSuccess,
}: ResponseComposerDialogProps): React.ReactElement | null {
  const { t } = useTranslation()
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Select API based on review type
  const getApi = () => {
    switch (reviewType) {
      case 'event':
        return eventReviewResponseAPI
      case 'strain':
        return strainReviewResponseAPI
      case 'indie-ebook':
        return indieEbookReviewResponseAPI
    }
  }

  const api = getApi()
  const responseId = reviewType === 'indie-ebook' ? borrowId : reviewId

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: CreateReviewResponseRequest) => {
      return api.create(responseId!, data)
    },
    onSuccess: () => {
      toast.success(t('components.responseComposerDialog.responseSubmittedForModeration'))
      setContent('')
      setError(null)
      onSuccess?.()
    },
    onError: (error: unknown) => {
      const axiosErr = error as { response?: { data?: { detail?: string } } }
      const message = axiosErr?.response?.data?.detail || 'Failed to submit response'
      setError(message)
      toast.error(message)
    },
  })

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (content.trim().length < MIN_CONTENT_LENGTH) {
      setError(`Response must be at least ${MIN_CONTENT_LENGTH} characters`)
      return
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      setError(`Response cannot exceed ${MAX_CONTENT_LENGTH} characters`)
      return
    }

    setError(null)
    createMutation.mutate({ content: content.trim() })
  }

  const contentLength = content.length
  const isValid = contentLength >= MIN_CONTENT_LENGTH && contentLength <= MAX_CONTENT_LENGTH
  const charCountColor =
    contentLength < MIN_CONTENT_LENGTH ? 'text-status-danger-600' :
    contentLength > MAX_CONTENT_LENGTH ? 'text-status-danger-600' :
    'text-lsc-dark/70 dark:text-lsc-cream/70'

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        role="presentation"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="composer-title"
          className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700 sticky top-0 bg-lsc-white dark:bg-earth-800">
            <h2
              id="composer-title"
              className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
            >
              Respond to Review
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose"
              aria-label={t('aria.responseComposerDialog.closeDialog')}
            >
              <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Info */}
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
              <p className="text-sm text-earth-800 dark:text-lsc-rose-light/80">
                Your response will be reviewed by library staff before being published.
                Keep your response professional and constructive.
              </p>
            </div>

            {/* Text Area */}
            <div>
              <label
                htmlFor="response-content"
                className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
              >
                Your Response
              </label>
              <textarea
                id="response-content"
                value={content}
                onChange={(e) => {
                  setContent(e.target.value)
                  setError(null)
                }}
                placeholder={t('components.responseComposerDialog.shareYourPerspectiveOnThis')}
                className="w-full px-4 py-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-rose resize-none"
                rows={6}
                maxLength={MAX_CONTENT_LENGTH}
                disabled={createMutation.isPending}
              />
              <div className="flex items-center justify-between mt-2">
                <span className={clsx(charCountColor, 'text-xs font-medium')}>
                  {contentLength} / {MAX_CONTENT_LENGTH}
                </span>
                {contentLength < MIN_CONTENT_LENGTH && (
                  <span className="text-xs text-status-danger-600">
                    {MIN_CONTENT_LENGTH - contentLength} more characters needed
                  </span>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg">
                <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-status-danger-800 dark:text-status-danger-200">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={createMutation.isPending}
                className="px-6 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/30 dark:hover:bg-earth-700 rounded-lg transition-colors font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isValid || createMutation.isPending}
                className="flex items-center gap-2 px-6 py-2 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 text-white rounded-lg transition-colors font-medium disabled:cursor-not-allowed"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Response
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </FocusTrap>
  )
}

// Helper function (import clsx)
function clsx(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}
