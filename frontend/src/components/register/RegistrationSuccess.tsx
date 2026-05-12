/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { CheckCircle, Mail } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'

interface Props {
  libraryCard: string
  email: string
  resendingEmail: boolean
  resendSuccess: boolean
  showWelcomeWizard: boolean
  onResendVerification: () => void
}

export function RegistrationSuccess({
  libraryCard,
  email,
  resendingEmail,
  resendSuccess,
  showWelcomeWizard,
  onResendVerification,
}: Props): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg p-8 text-center space-y-6">
      <CheckCircle className="w-20 h-20 text-status-success-600 mx-auto" aria-hidden="true" />
      <div className="space-y-3">
        <p className="text-xl text-lsc-dark dark:text-lsc-cream/70">
          {t('auth.youreAllSet')}
        </p>
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 p-6 rounded-lg border-2 border-earth-500">
          <p className="text-sm text-lsc-dark/70 dark:text-earth-300 mb-2">
            {t('auth.yourLibraryCardNumber')}
          </p>
          <p className="text-3xl font-bold text-lsc-rose dark:text-lsc-rose-light font-mono tracking-wider">
            {libraryCard}
          </p>
        </div>

        <div className="bg-earth-50 dark:bg-earth-800/20 p-4 rounded-lg border border-earth-200 dark:border-earth-700">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Mail className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" aria-hidden="true" />
            <p className="text-sm font-medium text-earth-800 dark:text-lsc-rose-light/80">
              Check your email
            </p>
          </div>
          <p className="text-sm text-lsc-rose dark:text-lsc-rose-light mb-2">
            We've sent a verification link to <strong>{email}</strong>
          </p>
          <p className="text-xs text-lsc-rose dark:text-lsc-rose-light mb-3">
            Can't find it? Check your spam or junk folder.
          </p>
          {resendSuccess ? (
            <p className="text-sm text-status-success-600 dark:text-status-success-400">
              Verification email sent!
            </p>
          ) : (
            <button
              type="button"
              onClick={onResendVerification}
              disabled={resendingEmail}
              className="text-sm text-[#9B4B4B] dark:text-lsc-rose-light hover:underline disabled:opacity-50"
            >
              {resendingEmail ? 'Sending...' : "Didn't receive it? Resend verification email"}
            </button>
          )}
        </div>

        <p className="text-sm text-lsc-dark/70 dark:text-earth-300">
          {showWelcomeWizard ? t('auth.startingWelcomeTour') : t('auth.preparingWelcomeTour')}
        </p>
      </div>
    </div>
  )
}
