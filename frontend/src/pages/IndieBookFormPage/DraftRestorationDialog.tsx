import React from 'react'
import { RefreshCw } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface DraftRestorationDialogProps {
  draft: { title: string; description: string; savedAt: number }
  onRestore: () => void
  onDiscard: () => void
}

export default function DraftRestorationDialog({
  draft,
  onRestore,
  onDiscard,
}: DraftRestorationDialogProps): React.ReactElement {
  const { t } = useTranslation()
  const savedDate = new Date(draft.savedAt)
  const formattedDate = savedDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full shadow-lg border border-brand-border dark:border-earth-700">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
            <RefreshCw className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream">
              {t('indieBookForm.restoreYourDraft')}
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              {t('indieBookForm.unsavedDraftFound', { date: formattedDate })}
            </p>
          </div>
        </div>

        <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-3 mb-4">
          <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate">
            {draft.title || t('indieBookForm.untitled')}
          </p>
          {draft.description && (
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1 line-clamp-2">
              {draft.description}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onDiscard}
            className="flex-1 px-4 py-2 text-sm border border-brand-border dark:border-earth-500 text-brand-dark dark:text-brand-cream rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
          >
            {t('indieBookForm.discard')}
          </button>
          <button
            onClick={onRestore}
            className="flex-1 px-4 py-2 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
          >
            {t('indieBookForm.restoreDraft')}
          </button>
        </div>
      </div>
    </div>
  )
}
