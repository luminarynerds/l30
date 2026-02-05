import { CheckCircle, X } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import type { Event } from '@/services/api'

interface EventReviewFormProps {
  event: Event
  onClose: () => void
  onSuccess?: () => void
}

export default function EventReviewForm({ event, onClose, onSuccess: _onSuccess }: EventReviewFormProps): React.ReactElement {
  // Form is temporarily disabled to prevent spam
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
              Leave a Review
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

            {/* Form temporarily disabled */}
            <div className="text-center py-6">
              <CheckCircle aria-hidden="true" className="w-16 h-16 text-blue-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Thank You for Your Interest
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                Online event reviews are temporarily unavailable while we improve our system.
              </p>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
                We appreciate your feedback! Please email{' '}
                <a href="mailto:events@littleschitt.com" className="text-lsc-orange hover:underline">
                  events@littleschitt.com
                </a>{' '}
                to share your experience.
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
