import { useEffect, useState } from 'react'
import { Loader2, Calendar } from 'lucide-react'
import { getPatronPasswordInfo, type PasswordInfo } from '@/api/staff-api'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

interface PasswordHistoryPanelProps {
  patronId: number
  token: string | null
}

export function PasswordHistoryPanel({ patronId, token }: PasswordHistoryPanelProps) {
  const { t } = useTranslation()
  const [passwordInfo, setPasswordInfo] = useState<PasswordInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadPasswordInfo()
  }, [patronId, token])

  const loadPasswordInfo = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const info = await getPatronPasswordInfo(token, patronId)
      setPasswordInfo(info)
    } catch {
      toast.error(t('passwordHistoryPanel.failedToLoadPasswordInformation'))
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!passwordInfo) {
    return (
      <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/70">
        <p>{t('passwordHistoryPanel.unableToLoadPasswordInformation')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">
          Password Change History
        </h3>

        <div className="space-y-3">
          {/* Last Password Change */}
          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 mt-1 flex-shrink-0 text-brand-accent" />
            <div>
              <p className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70">
                Last Password Change
              </p>
              <p className="text-brand-dark dark:text-brand-cream">
                {passwordInfo.last_password_change
                  ? new Date(passwordInfo.last_password_change).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Never'}
              </p>
            </div>
          </div>

          {/* Total Changes */}
          <div className="border-t border-brand-cream/50 dark:border-brand-surface/30 pt-3">
            <p className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70">
              Total Password Changes
            </p>
            <p className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              {passwordInfo.password_change_count}
            </p>
          </div>

          {/* Pending Reset */}
          {passwordInfo.has_pending_reset && (
            <div className="border-t border-brand-cream/50 dark:border-brand-surface/30 pt-3">
              <div className="inline-block px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded-full font-medium">
                Pending Password Reset
              </div>
              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-2">
                Patron has a pending password reset request
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Info Note */}
      <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700/30 rounded-lg text-xs text-brand-accent dark:text-brand-accent-light">
        <p>
          Password history helps verify account security and track potential unauthorized access
          attempts.
        </p>
      </div>
    </div>
  )
}
