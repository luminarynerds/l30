import React from 'react'
import { Settings, Save, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface LendingSettingsCardProps {
  lendingEnabled: boolean
  setLendingEnabled: (v: boolean) => void
  totalCopies: number
  setTotalCopies: (v: number) => void
  borrowDays: number
  setBorrowDays: (v: number) => void
  showLendingSettings: boolean
  setShowLendingSettings: (v: boolean) => void
  onSave: () => void
  isSaving: boolean
}

export default function LendingSettingsCard({
  lendingEnabled,
  setLendingEnabled,
  totalCopies,
  setTotalCopies,
  borrowDays,
  setBorrowDays,
  showLendingSettings,
  setShowLendingSettings,
  onSave,
  isSaving,
}: LendingSettingsCardProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 space-y-4">
      <button
        type="button"
        onClick={() => setShowLendingSettings(!showLendingSettings)}
        className="flex items-center justify-between w-full"
      >
        <h2 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream flex items-center gap-2">
          <Settings className="w-5 h-5" />
          {t('indieBookForm.lendingSettings')}
        </h2>
        <span className="text-brand-dark/70 dark:text-brand-cream/70">
          {showLendingSettings ? '\u2212' : '+'}
        </span>
      </button>

      {showLendingSettings && (
        <div className="space-y-4 pt-4 border-t border-brand-border dark:border-earth-500">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="lending-enabled"
              checked={lendingEnabled}
              onChange={(e) => setLendingEnabled(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="lending-enabled" className="text-brand-dark dark:text-brand-cream">
              {t('indieBookForm.enableLending')}
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="copies" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                {t('indieBookForm.totalCopiesAvailable')}
              </label>
              <input
                type="number"
                id="copies"
                value={totalCopies}
                onChange={(e) => setTotalCopies(Number(e.target.value))}
                min={1}
                max={100}
                className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              />
              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                {t('indieBookForm.moreCopiesHelp')}
              </p>
            </div>

            <div>
              <label htmlFor="borrow-days" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                {t('indieBookForm.borrowDuration')}
              </label>
              <input
                type="number"
                id="borrow-days"
                value={borrowDays}
                onChange={(e) => setBorrowDays(Number(e.target.value))}
                min={1}
                max={60}
                className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {t('indieBookForm.saveLendingSettings')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
