import React from 'react'
import { AlertCircle } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface ConflictResolutionDialogProps {
  localDraft: { title: string; savedAt: number }
  onUseLocal: () => void
  onUseServer: () => void
}

export default function ConflictResolutionDialog({
  localDraft,
  onUseLocal,
  onUseServer,
}: ConflictResolutionDialogProps): React.ReactElement {
  const { t } = useTranslation()
  const savedDate = new Date(localDraft.savedAt)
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
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream">
              {t('indieBookForm.versionConflict')}
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              {t('indieBookForm.localDraftDiffers')}
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <div className="bg-earth-50 dark:bg-earth-800/20 rounded-lg p-3 border border-earth-200 dark:border-earth-700">
            <p className="text-xs font-medium text-brand-accent dark:text-brand-accent-light mb-1">
              {t('indieBookForm.yourLocalDraft')}
            </p>
            <p className="text-sm text-brand-dark dark:text-brand-cream truncate">
              {localDraft.title || t('indieBookForm.untitled')}
            </p>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              {t('indieBookForm.saved', { date: formattedDate })}
            </p>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800">
            <p className="text-xs font-medium text-green-700 dark:text-green-300 mb-1">
              {t('indieBookForm.serverVersion')}
            </p>
            <p className="text-sm text-brand-dark dark:text-brand-cream">
              {t('indieBookForm.mostRecentlySaved')}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onUseServer}
            className="flex-1 px-4 py-2 text-sm border border-brand-border dark:border-earth-500 text-brand-dark dark:text-brand-cream rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
          >
            {t('indieBookForm.useServer')}
          </button>
          <button
            onClick={onUseLocal}
            className="flex-1 px-4 py-2 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
          >
            {t('indieBookForm.useLocalDraft')}
          </button>
        </div>
      </div>
    </div>
  )
}
