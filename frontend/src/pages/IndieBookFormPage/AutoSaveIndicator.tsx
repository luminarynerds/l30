import React from 'react'
import { Cloud, CloudOff, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface AutoSaveIndicatorProps {
  lastSaved: Date | null
  isSaving: boolean
  error: string | null
  onSaveNow: () => void
}

export default function AutoSaveIndicator({
  lastSaved,
  isSaving,
  error,
  onSaveNow,
}: AutoSaveIndicatorProps): React.ReactElement {
  const { t } = useTranslation()

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return t('indieBookForm.justNow')
    if (diffMins === 1) return t('indieBookForm.oneMinAgo')
    if (diffMins < 60) return t('indieBookForm.minsAgo', { count: diffMins })
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (error) {
    return (
      <button
        onClick={onSaveNow}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
        title={t('indieBookForm.clickToRetrySaving')}
      >
        <CloudOff className="w-3.5 h-3.5" />
        <span>{t('indieBookForm.saveFailed')}</span>
      </button>
    )
  }

  if (isSaving) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-brand-dark/70 dark:text-brand-cream/70">
        <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />
        <span>{t('indieBookForm.saving')}</span>
      </div>
    )
  }

  if (lastSaved) {
    return (
      <button
        onClick={onSaveNow}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-full hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
        title={t('indieBookForm.draftSavedClickToSave')}
      >
        <Cloud className="w-3.5 h-3.5" />
        <span>{t('indieBookForm.savedTimeAgo', { time: formatTime(lastSaved) })}</span>
      </button>
    )
  }

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-brand-dark/60 dark:text-brand-cream/70">
      <Cloud className="w-3.5 h-3.5" />
      <span>{t('indieBookForm.autoSaveEnabled')}</span>
    </div>
  )
}
