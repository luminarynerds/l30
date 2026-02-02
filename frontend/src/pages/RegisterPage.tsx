import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { validateRegistration } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { useTranslation } from '../i18n/I18nContext'
import { PatronWelcomeWizard } from '../components/onboarding'

export default function RegisterPage(): React.ReactElement {
  const navigate = useNavigate()
  const { register } = useAuth()
  const { t } = useTranslation()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [libraryCard, setLibraryCard] = useState('')
  const [showWelcomeWizard, setShowWelcomeWizard] = useState(false)

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate form before submission
    const validationResult = validateRegistration(formData)
    if (!validationResult.isValid) {
      setError(Object.values(validationResult.errors)[0] || t('auth.genericRegisterError'))
      return
    }

    setIsLoading(true)

    try {
      await register(formData)
      setLibraryCard('LSC' + Math.floor(100000 + Math.random() * 900000))
      setSuccess(true)
    } catch (err) {
      const authError = normalizeAuthError(err)
      setError(authError.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Show welcome wizard after successful registration
  useEffect(() => {
    if (success && !showWelcomeWizard) {
      const timer = setTimeout(() => {
        setShowWelcomeWizard(true)
      }, AUTH_CONFIG.TIMEOUTS.PAGE_SUCCESS)
      return () => clearTimeout(timer)
    }
  }, [success, showWelcomeWizard])

  // Handle welcome wizard completion
  const handleWelcomeWizardClose = () => {
    setShowWelcomeWizard(false)
    navigate('/account')
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            {success ? t('auth.welcome') : t('auth.joinOurLibrary')}
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-lsc-border">
            {success ? t('auth.accountCreated') : t('auth.createFreeAccount')}
          </p>
        </div>

        {/* Success State */}
        {success ? (
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-lg p-8 text-center space-y-6">
            <CheckCircle className="w-20 h-20 text-green-600 mx-auto" aria-hidden="true" />
            <div className="space-y-3">
              <p className="text-xl text-lsc-dark dark:text-lsc-cream/50">
                {t('auth.youreAllSet')}
              </p>
              <div className="bg-lsc-cream dark:bg-lsc-dark/20 p-6 rounded-lg border-2 border-lsc-500">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-border mb-2">
                  {t('auth.yourLibraryCardNumber')}
                </p>
                <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light font-mono tracking-wider">
                  {libraryCard}
                </p>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-border">
                {showWelcomeWizard ? t('auth.startingWelcomeTour') : t('auth.preparingWelcomeTour')}
              </p>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-lg p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                    {t('auth.firstName')} <span className="text-red-600" aria-label="required">*</span>
                  </label>
                  <input
                    id="first-name"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'register-error' : undefined}
                    autoFocus
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                    placeholder={t('auth.firstNamePlaceholder')}
                    maxLength={100}
                  />
                </div>

                <div>
                  <label htmlFor="last-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                    {t('auth.lastName')} <span className="text-red-600" aria-label="required">*</span>
                  </label>
                  <input
                    id="last-name"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'register-error' : undefined}
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                    placeholder={t('auth.lastNamePlaceholder')}
                    maxLength={100}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                  {t('auth.emailAddress')} <span className="text-red-600" aria-label="required">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'register-error' : 'email-hint'}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                  placeholder={t('auth.emailPlaceholder')}
                  maxLength={254}
                />
                <p id="email-hint" className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
                  {t('auth.emailHint')}
                </p>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                  {t('auth.createPassword')} <span className="text-red-600" aria-label="required">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-required="true"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'register-error' : 'password-hint'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 pr-12 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                    placeholder={t('auth.passwordPlaceholder')}
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-dark/40 dark:hover:text-lsc-dark/50 dark:text-lsc-cream/50"
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>
                <p id="password-hint" className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
                  {t('auth.passwordHint')}
                </p>
              </div>

              {/* Optional Fields */}
              <details className="group">
                <summary className="cursor-pointer text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline list-none">
                  <span className="group-open:hidden">{t('auth.addOptionalFields')}</span>
                  <span className="hidden group-open:inline">{t('auth.hideOptionalFields')}</span>
                </summary>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="phone" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                      {t('auth.phoneNumber')} <span className="text-lsc-dark/70 text-sm">({t('common.optional')})</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                      placeholder={t('auth.phonePlaceholder')}
                    />
                  </div>

                  <div>
                    <label htmlFor="address" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/50 mb-2">
                      {t('auth.address')} <span className="text-lsc-dark/70 text-sm">({t('common.optional')})</span>
                    </label>
                    <input
                      id="address"
                      type="text"
                      autoComplete="street-address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                      placeholder={t('auth.addressPlaceholder')}
                    />
                  </div>
                </div>
              </details>

              {/* Error */}
              {error && (
                <div
                  id="register-error"
                  className="p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg"
                  role="alert"
                  aria-live="polite"
                >
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 px-6 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-border text-white font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                    {t('auth.creatingAccount')}
                  </>
                ) : (
                  t('auth.registerButton')
                )}
              </button>

              {/* Switch to Login */}
              <div className="text-center pt-4 border-t border-lsc-border dark:border-earth-700">
                <p className="text-lsc-dark/70 dark:text-lsc-border">
                  {t('auth.alreadyHaveAccount')}{' '}
                  <a href="/login" className="text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline">
                    {t('auth.login')}
                  </a>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* Footer */}
        <p className="text-center mt-6 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
          {t('auth.byCreatingAccount')}{' '}
          <a href="/privacy" className="hover:underline text-lsc-orange dark:text-lsc-orange-light">{t('auth.privacyPolicy')}</a>
        </p>
      </div>

      {/* Welcome Wizard Modal */}
      <PatronWelcomeWizard
        isOpen={showWelcomeWizard}
        onClose={handleWelcomeWizardClose}
      />
    </div>
  )
}
