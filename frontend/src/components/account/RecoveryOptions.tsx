/**
 * Recovery Options Component
 *
 * Manages:
 * - Recovery email (set, verify, remove)
 * - Recovery codes count + regenerate
 */
import React, { useState } from 'react'
import { LifeBuoy, Mail, Key, Loader2, Trash2 } from 'lucide-react'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { useTranslation } from '@/i18n'
import {
  setRecoveryEmail,
  removeRecoveryEmail,
  regenerateRecoveryCodes,
} from '@/api/account-security-api'

interface RecoveryOptionsProps {
  totpEnabled: boolean
  recoveryEmailSet: boolean
  recoveryEmailVerified: boolean
  recoveryCodesRemaining: number
  onStatusChange: () => void
}

export const RecoveryOptions: React.FC<RecoveryOptionsProps> = ({
  totpEnabled,
  recoveryEmailSet,
  recoveryEmailVerified,
  recoveryCodesRemaining,
  onStatusChange,
}) => {
  const { simplifiedView, focusMode } = useNeurodivergentUX()
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Regenerate form
  const [showRegenerate, setShowRegenerate] = useState(false)
  const [regenPassword, setRegenPassword] = useState('')
  const [regenCode, setRegenCode] = useState('')
  const [newCodes, setNewCodes] = useState<string[]>([])

  const handleSetEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const res = await setRecoveryEmail(email)
      setSuccess(res.message)
      setEmail('')
      onStatusChange()
    } catch (err: any) {
      setError(err?.message || 'Failed to set recovery email.')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveEmail = async () => {
    setLoading(true)
    setError('')
    try {
      await removeRecoveryEmail()
      onStatusChange()
    } catch (err: any) {
      setError(err?.message || 'Failed to remove recovery email.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await regenerateRecoveryCodes(regenPassword, regenCode)
      setNewCodes(res.recovery_codes)
      setRegenPassword('')
      setRegenCode('')
      onStatusChange()
    } catch (err: any) {
      setError(err?.message || 'Failed to regenerate codes.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
        {!focusMode && <LifeBuoy className="w-5 h-5" />}
        {simplifiedView ? 'Backup options' : t('accountSecurity.recovery.title')}
      </h3>

      {/* Recovery Email */}
      <div className="mb-4 p-4 bg-white dark:bg-brand-surface rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <Mail className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{t('accountSecurity.recovery.recoveryEmail')}</span>
        </div>

        {recoveryEmailSet ? (
          <div className="flex items-center justify-between">
            <div>
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
                recoveryEmailVerified
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
              }`}>
                {recoveryEmailVerified ? t('accountSecurity.recovery.verified') : t('accountSecurity.recovery.pendingVerification')}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRemoveEmail}
              disabled={loading}
              className="text-sm text-red-600 dark:text-red-400 hover:underline flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              {t('accountSecurity.recovery.remove')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetEmail} className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="backup@example.com"
              className="flex-1 px-3 py-1.5 text-sm border border-sage/30 dark:border-earth-500 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('accountSecurity.recovery.add')}
            </button>
          </form>
        )}
      </div>

      {/* Recovery Codes */}
      {totpEnabled && (
        <div className="p-4 bg-white dark:bg-brand-surface rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{simplifiedView ? 'Backup login codes' : t('accountSecurity.recovery.recoveryCodes')}</span>
            </div>
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              {t('accountSecurity.recovery.remaining', { count: recoveryCodesRemaining })}
            </span>
          </div>

          {newCodes.length > 0 ? (
            <div>
              <div className="grid grid-cols-2 gap-1 mb-3">
                {newCodes.map((code, i) => (
                  <code key={i} className="px-2 py-1 text-xs font-mono text-center bg-cream dark:bg-earth-800 rounded text-brand-dark dark:text-brand-cream">
                    {code}
                  </code>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setNewCodes([])}
                className="text-xs text-brand-accent hover:underline"
              >
                {t('accountSecurity.recovery.doneSaved')}
              </button>
            </div>
          ) : showRegenerate ? (
            <form onSubmit={handleRegenerate} className="space-y-3 mt-2">
              <input
                type="password"
                value={regenPassword}
                onChange={e => setRegenPassword(e.target.value)}
                placeholder={t('accountSecurity.recovery.currentPassword')}
                className="w-full px-3 py-1.5 text-sm border border-sage/30 dark:border-earth-500 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream"
                required
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={regenCode}
                onChange={e => setRegenCode(e.target.value.replace(/\D/g, ''))}
                placeholder={t('accountSecurity.recovery.twoFACode')}
                className="w-full px-3 py-1.5 text-sm border border-sage/30 dark:border-earth-500 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream font-mono"
                required
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('accountSecurity.recovery.regenerate')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRegenerate(false)}
                  className="px-3 py-1.5 text-sm border border-sage/30 dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream"
                >
                  {t('accountSecurity.twoFactor.cancel')}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowRegenerate(true)}
              className="text-sm text-brand-accent hover:underline mt-1"
            >
              {t('accountSecurity.recovery.regenerate')}
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
      {success && <p className="mt-3 text-sm text-green-600 dark:text-green-400" role="status">{success}</p>}
    </div>
  )
}
