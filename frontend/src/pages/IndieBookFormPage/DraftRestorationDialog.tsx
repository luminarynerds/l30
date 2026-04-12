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
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full shadow-lg border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
            <RefreshCw className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
              {t('indieBookForm.restoreYourDraft')}
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('indieBookForm.unsavedDraftFound', { date: formattedDate })}
            </p>
          </div>
        </div>

        <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3 mb-4">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={draft.title || t('indieBookForm.untitled')}>
            {draft.title || t('indieBookForm.untitled')}
          </p>
          {draft.description && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2" title={draft.description}>
              {draft.description}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onDiscard}
            className="flex-1 px-4 py-2 text-sm border border-lsc-border dark:border-earth-500 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
          >
            {t('indieBookForm.discard')}
          </button>
          <button
            onClick={onRestore}
            className="flex-1 px-4 py-2 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
          >
            {t('indieBookForm.restoreDraft')}
          </button>
        </div>
      </div>
    </div>
  )
}
