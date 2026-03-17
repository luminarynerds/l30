import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { resetPassword } from '../api/api'
import { validatePassword, validatePasswordMatch } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { useTranslation } from '../i18n/I18nContext'

export default function ResetPasswordPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) {
      setError(t('auth.invalidResetLink'))
    }
  }, [token, t])

  // Navigate to login after successful password reset with cleanup
  useEffect(() => {
    if (isSuccess) {
      const timer = setTimeout(() => {
        navigate('/login')
      }, AUTH_CONFIG.TIMEOUTS.PASSWORD_RESET_SUCCESS)
      return () => clearTimeout(timer)
    }
  }, [isSuccess, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate password
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid && passwordValidation.error) {
      setError(passwordValidation.error)
      return
    }

    // Validate password match
    const matchValidation = validatePasswordMatch(password, confirmPassword)
    if (!matchValidation.isValid && matchValidation.error) {
      setError(matchValidation.error)
      return
    }

    if (!token) {
      setError(t('auth.invalidResetLink'))
      return
    }

    setIsSubmitting(true)

    try {
      await resetPassword(token, password)
      setIsSuccess(true)
    } catch (_err) {
      const authError = normalizeAuthError(_err)
      setError(authError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-cream dark:bg-brand-dark px-4">
        <div className="max-w-md w-full bg-white dark:bg-earth-800 rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">{t('auth.passwordResetSuccess')}</h2>
          <p className="text-brand-dark/70 dark:text-earth-300 mb-6">
            {t('auth.passwordResetSuccessMessage')}
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors"
          >
            {t('auth.signInNow')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-cream dark:bg-brand-dark px-4">
      <div className="max-w-md w-full bg-white dark:bg-earth-800 rounded-lg shadow-lg p-8">
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2 text-center">
          {t('auth.resetPassword')}
        </h2>
        <p className="text-brand-dark/70 dark:text-earth-300 mb-6 text-center">
          {t('auth.enterNewPassword')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-500 rounded-lg text-red-800 dark:text-red-200 text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              {t('auth.newPassword')}
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border-2 border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              placeholder={t('auth.newPasswordPlaceholder')}
              required
              minLength={8}
              aria-describedby="password-requirements"
            />
            <p id="password-requirements" className="mt-1.5 text-xs text-brand-dark/70 dark:text-earth-300">
              {t('auth.passwordRequirements')}
            </p>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              {t('auth.confirmPassword')}
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 border-2 border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              placeholder={t('auth.confirmPasswordPlaceholder')}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !token}
            className="w-full py-2 px-4 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-border text-white disabled:text-brand-dark/60 dark:text-brand-cream/60 font-medium rounded-lg transition-colors"
          >
            {isSubmitting ? t('auth.resetting') : t('auth.resetPasswordButton')}
          </button>
        </form>

        <p className="mt-6 text-center text-brand-dark/70 dark:text-earth-300">
          <Link to="/login" className="text-brand-accent hover:text-brand-accent dark:text-brand-accent-light underline decoration-brand-accent/30 hover:decoration-brand-accent transition-colors">
            {t('auth.backToLogin')}
          </Link>
        </p>
      </div>
    </div>
  )
}
