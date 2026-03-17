import { CheckCircle, X } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import type { Event } from '@/api/api'
import { useTranslation } from '@/i18n/I18nContext'
import { libraryConfig } from '@/config/library'

interface EventReviewFormProps {
  event: Event
  onClose: () => void
  onSuccess?: () => void
}

export default function EventReviewForm({ event, onClose, onSuccess: _onSuccess }: EventReviewFormProps): React.ReactElement {
  const { t } = useTranslation()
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
          className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
            <h2
              id="review-modal-title"
              className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream"
            >
              {t('events.detail.leaveReview')}
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
              aria-label={t('common.close')}
            >
              <X aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
            </button>
          </div>

          <div className="p-4">
            <div className="mb-4 p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">
                {event.title}
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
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
              <CheckCircle aria-hidden="true" className="w-16 h-16 text-earth-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                {t('events.review.thankYou')}
              </h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                {t('events.review.temporarilyUnavailable')}
              </p>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-4">
                {t('events.review.feedbackPrefix')}{' '}
                <a href={`mailto:${libraryConfig.email}`} className="text-brand-accent hover:underline">
                  {libraryConfig.email}
                </a>{' '}
                {t('events.review.feedbackSuffix')}
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl transition-colors"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
