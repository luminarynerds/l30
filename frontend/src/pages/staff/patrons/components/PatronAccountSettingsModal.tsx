import { X, Wrench } from "lucide-react"
import { t } from '@/i18n'

interface PatronAccountSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  patronId: number
  patronName?: string
}

export function PatronAccountSettingsModal({ isOpen, onClose, patronName }: PatronAccountSettingsModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Account Settings</h2>
          <button
            onClick={onClose}
            aria-label={t('aria.authModals.close')}
            className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="text-center py-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center">
            <Wrench className="w-8 h-8 text-lsc-orange" />
          </div>
          <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">Coming Soon</h3>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 max-w-xs mx-auto">
            {patronName
              ? `Account settings for ${patronName} will be available in a future update.`
              : 'Patron account settings will be available in a future update.'}
          </p>
          <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/60 mt-3">
            Notification preferences, privacy controls, and reading history settings.
          </p>
        </div>
        <div className="flex justify-end pt-2 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
