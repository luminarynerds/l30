/**
 * Security Checklist Banner
 *
 * Calm, encouraging overview of account security status.
 * No scores or pressure colors — just helpful action chips.
 * Hidden in Essentials Mode.
 */
import React from 'react'
import { Shield, Check, ChevronRight } from 'lucide-react'
import { useTranslation } from '@/i18n'
import type { SecurityOverview } from '@/api/account-security-api'

interface SecurityChecklistProps {
  overview: SecurityOverview
  onScrollTo: (section: string) => void
}

export const SecurityChecklist: React.FC<SecurityChecklistProps> = ({
  overview,
  onScrollTo,
}) => {
  const { t } = useTranslation()

  const items = [
    {
      label: 'Two-factor authentication',
      done: overview.totp_enabled,
      action: 'Enable 2FA',
      section: '2fa',
    },
    {
      label: 'Recovery email',
      done: overview.recovery_email_set && overview.recovery_email_verified,
      action: overview.recovery_email_set ? 'Verify email' : 'Add recovery email',
      section: 'recovery',
    },
    {
      label: 'Security alerts',
      done: overview.security_alert_new_login && overview.security_alert_changes,
      action: 'Review alerts',
      section: 'alerts',
    },
  ]

  const completedCount = items.filter(i => i.done).length

  return (
    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20">
          <Shield className="w-5 h-5 text-lsc-orange" />
        </div>
        <div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('account.security.checklist.title', 'Account Security')}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('account.security.checklist.subtitle', 'Here are some ways to protect your account')}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.section}
            className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-lsc-brown"
          >
            <div className="flex items-center gap-3">
              {item.done ? (
                <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-sage/30 dark:border-earth-500" />
              )}
              <span className={`text-sm ${item.done ? 'text-lsc-dark/70 dark:text-lsc-cream/70' : 'text-lsc-dark dark:text-lsc-cream font-medium'}`}>
                {item.label}
              </span>
            </div>
            {!item.done && (
              <button
                type="button"
                onClick={() => onScrollTo(item.section)}
                className="flex items-center gap-1 text-xs text-lsc-orange hover:text-lsc-orange/80 font-medium"
              >
                {item.action}
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
