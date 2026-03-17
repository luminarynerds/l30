import React from 'react'
import { Send, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface SubmitForReviewCardProps {
  onSubmit: () => void
  isSubmitting: boolean
  hasUnsavedChanges: boolean
}

export default function SubmitForReviewCard({
  onSubmit,
  isSubmitting,
  hasUnsavedChanges,
}: SubmitForReviewCardProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-brand-cream dark:bg-earth-800 rounded-xl p-6 border border-brand-accent/30">
      <h3 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream mb-2">
        {t('indieBookForm.readyToShare')}
      </h3>
      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
        {t('indieBookForm.submitDescription')}
      </p>
      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || hasUnsavedChanges}
        className="px-6 py-3 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
      >
        {isSubmitting ? (
          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
        {t('indieBookForm.submitForReview')}
      </button>
      {hasUnsavedChanges && (
        <p className="text-xs text-amber-600 mt-2">
          {t('indieBookForm.saveBeforeSubmitting')}
        </p>
      )}
    </div>
  )
}
