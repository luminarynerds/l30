import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Star, Loader2, CheckCircle, X } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { submitEventReview, type Event, type EventReviewCreate } from '@/services/api'

interface EventReviewFormProps {
  event: Event
  onClose: () => void
  onSuccess?: () => void
}

export default function EventReviewForm({ event, onClose, onSuccess }: EventReviewFormProps): React.ReactElement {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [email, setEmail] = useState('')
  const [success, setSuccess] = useState(false)

  const mutation = useMutation({
    mutationFn: (data: EventReviewCreate) => submitEventReview(event.id, data),
    onSuccess: () => {
      setSuccess(true)
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['event-reviews', event.id] })
      onSuccess?.()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0) return

    mutation.mutate({
      patron_email: email,
      rating,
      comment: comment.trim() || undefined,
    })
  }

  const getRatingLabel = (value: number): string => {
    const labels: Record<number, string> = {
      1: 'Poor',
      2: 'Fair',
      3: 'Good',
      4: 'Very Good',
      5: 'Excellent',
    }
    return labels[value] || ''
  }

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
          aria-labelledby="review-modal-title"
          className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
            <h2
              id="review-modal-title"
              className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
            >
              {success ? 'Review Submitted' : 'Leave a Review'}
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label="Close review form"
            >
              <X aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            </button>
          </div>

          <div className="p-4">
            {success ? (
              <div className="text-center py-6">
                <CheckCircle aria-hidden="true" className="w-16 h-16 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  Thank you for your feedback!
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  Your review helps other community members discover great events.
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {event.title}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    {new Date(event.start_time).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Star Rating */}
                  <div>
                    <span id="rating-label" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                      How would you rate this event? <span className="text-red-600" aria-label="required">*</span>
                    </span>
                    <div className="flex items-center gap-1" role="radiogroup" aria-labelledby="rating-label">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={rating === value}
                          aria-label={`${value} star${value !== 1 ? 's' : ''} - ${getRatingLabel(value)}`}
                          onClick={() => setRating(value)}
                          onMouseEnter={() => setHoverRating(value)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="p-1 focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-8 h-8 transition-colors ${
                              value <= (hoverRating || rating)
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-gray-300 dark:text-gray-600'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                    {(hoverRating || rating) > 0 && (
                      <p className="mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        {getRatingLabel(hoverRating || rating)}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="review_email"
                      className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                    >
                      Email Address <span className="text-red-600" aria-label="required">*</span>
                    </label>
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
                      Use the same email you registered with
                    </p>
                    <input
                      type="email"
                      id="review_email"
                      required
                      aria-required="true"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder="john@example.com"
                    />
                  </div>

                  {/* Comment */}
                  <div>
                    <label
                      htmlFor="review_comment"
                      className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                    >
                      Comments (optional)
                    </label>
                    <textarea
                      id="review_comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                      placeholder="Share your experience..."
                    />
                    <p className="mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-right">
                      {comment.length}/2000
                    </p>
                  </div>

                  {mutation.isError && (
                    <div
                      role="alert"
                      className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm"
                    >
                      {mutation.error.message}
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={mutation.isPending || rating === 0}
                      className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 disabled:cursor-not-allowed text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                          Submitting...
                        </>
                      ) : (
                        'Submit Review'
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
