/**
 * Security Alerts Component
 *
 * Toggle switches for email notification preferences.
 */
import React, { useState } from 'react'
import { Bell } from 'lucide-react'
import { updateSecurityAlertPreferences } from '@/api/account-security-api'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { useTranslation } from '@/i18n'

interface SecurityAlertsProps {
  alertNewLogin: boolean
  alertChanges: boolean
  onStatusChange: () => void
}

export const SecurityAlerts: React.FC<SecurityAlertsProps> = ({
  alertNewLogin,
  alertChanges,
  onStatusChange,
}) => {
  const { simplifiedView, focusMode } = useNeurodivergentUX()
  const { t } = useTranslation()
  const [newLogin, setNewLogin] = useState(alertNewLogin)
  const [changes, setChanges] = useState(alertChanges)
  const [saving, setSaving] = useState(false)

  const handleToggle = async (field: 'new_login' | 'changes', value: boolean) => {
    const newPrefs = {
      security_alert_new_login: field === 'new_login' ? value : newLogin,
      security_alert_changes: field === 'changes' ? value : changes,
    }

    if (field === 'new_login') setNewLogin(value)
    else setChanges(value)

    setSaving(true)
    try {
      await updateSecurityAlertPreferences(newPrefs)
      onStatusChange()
    } catch {
      // Revert on failure
      if (field === 'new_login') setNewLogin(!value)
      else setChanges(!value)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        {!focusMode && <Bell className="w-5 h-5" />}
        {simplifiedView ? 'Email notifications' : t('accountSecurity.alerts.title')}
      </h3>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
        {t('accountSecurity.alerts.description')}
      </p>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3 bg-white dark:bg-lsc-brown rounded-xl cursor-pointer">
          <div>
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {t('accountSecurity.alerts.newSignIn')}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('accountSecurity.alerts.newSignInDesc')}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={newLogin}
            onClick={() => handleToggle('new_login', !newLogin)}
            disabled={saving}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              newLogin ? 'bg-lsc-orange' : 'bg-earth-300 dark:bg-earth-600'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                newLogin ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </label>

        <label className="flex items-center justify-between p-3 bg-white dark:bg-lsc-brown rounded-xl cursor-pointer">
          <div>
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {t('accountSecurity.alerts.securityChange')}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('accountSecurity.alerts.securityChangeDesc')}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={changes}
            onClick={() => handleToggle('changes', !changes)}
            disabled={saving}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              changes ? 'bg-lsc-orange' : 'bg-earth-300 dark:bg-earth-600'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                changes ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </label>
      </div>
    </div>
  )
}
