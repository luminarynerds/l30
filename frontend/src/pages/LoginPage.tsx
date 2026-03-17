import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Eye, EyeOff, Loader2, CreditCard, Mail, AlertCircle, Shield, BookOpen, Fingerprint } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { browseIndieCatalog } from '@/api/indie-api'
import { useAuth } from '../contexts/AuthContext'
import { requestMagicLink } from '../api/api'
import { validateEmail, validateEmailLogin, validateCardLogin } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { useTranslation } from '../i18n/I18nContext'
import { usePageTitle } from '@/hooks/usePageTitle'

interface LocationState {
  from?: string
  sessionExpired?: boolean
}

export default function LoginPage(): React.ReactElement {
  usePageTitle('Log In')
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated, sessionExpired, clearSessionExpired } = useAuth()
  const { t } = useTranslation()

  // Get the intended destination from location state, default to /account
  const locationState = location.state as LocationState | null
  const from = locationState?.from || '/account'

  // Clear session expired flag when component unmounts or user logs in
  useEffect(() => {
    return () => {
      if (sessionExpired) {
        clearSessionExpired()
      }
    }
  }, [sessionExpired, clearSessionExpired])

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true })
    }
  }, [isAuthenticated, navigate, from])
  const [loginMethod, setLoginMethod] = useState<'email' | 'card' | 'magic'>('email')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [magicLinkSent, setMagicLinkSent] = useState(false)

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    card: '',
    pin: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMagicLinkSent(false)

    if (loginMethod === 'magic') {
      const emailValidation = validateEmail(formData.email)
      if (!emailValidation.isValid && emailValidation.error) {
        setError(emailValidation.error)
        return
      }

      setIsLoading(true)
      try {
        await requestMagicLink(formData.email)
        setMagicLinkSent(true)
      } catch (_err) {
        const authError = normalizeAuthError(_err)
        setError(authError.message)
      } finally {
        setIsLoading(false)
      }
      return
    }

    // Validate form before submission
    let validationResult
    if (loginMethod === 'email') {
      validationResult = validateEmailLogin(formData.email, formData.password)
    } else {
      validationResult = validateCardLogin(formData.card, formData.pin)
    }

    if (!validationResult.isValid) {
      setError(Object.values(validationResult.errors)[0] || t('auth.genericLoginError'))
      return
    }

    setIsLoading(true)

    try {
      let result
      if (loginMethod === 'email') {
        result = await login(formData.email, formData.password)
      } else {
        result = await login(formData.card, formData.pin)
      }

      // Check if 2FA is required
      if (result && result.requires_2fa) {
        navigate('/2fa-verify', {
          state: { pendingToken: result.pending_token, from },
          replace: true,
        })
        return
      }

      // Clear session expired state and navigate to intended destination
      clearSessionExpired()
      navigate(from, { replace: true })
    } catch (_err) {
      const authError = normalizeAuthError(_err)
      setError(authError.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-3">
            {t('auth.welcomeBack')}
          </h1>
          <p className="text-lg text-brand-dark/70 dark:text-earth-300">
            {t('auth.signInToAccount')}
          </p>
        </div>

        {/* Session Expired Banner */}
        {sessionExpired && (
          <div
            className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-400 dark:border-amber-600 rounded-xl flex items-start gap-3"
            role="alert"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200">
                {t('auth.sessionExpired')}
              </p>
              {from !== '/account' && (
                <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                  {t('auth.returnToPreviousPage')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Card */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Login Method Tabs */}
            <div className="flex gap-2 p-1 bg-brand-cream dark:bg-brand-dark rounded-lg" role="tablist" aria-label={t('auth.loginMethods')}>
              <button
                id="email-tab"
                type="button"
                role="tab"
                aria-selected={loginMethod === 'email'}
                onClick={() => setLoginMethod('email')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
                  loginMethod === 'email'
                    ? 'bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream shadow-sm'
                    : 'text-brand-dark/70 dark:text-earth-300 hover:text-brand-dark dark:hover:text-brand-cream'
                }`}
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                {t('auth.email')}
              </button>
              <button
                id="card-tab"
                type="button"
                role="tab"
                aria-selected={loginMethod === 'card'}
                onClick={() => setLoginMethod('card')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
                  loginMethod === 'card'
                    ? 'bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream shadow-sm'
                    : 'text-brand-dark/70 dark:text-earth-300 hover:text-brand-dark dark:hover:text-brand-cream'
                }`}
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                {t('auth.libraryCard')}
              </button>
              <button
                id="magic-tab"
                type="button"
                role="tab"
                aria-selected={loginMethod === 'magic'}
                onClick={() => setLoginMethod('magic')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
                  loginMethod === 'magic'
                    ? 'bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream shadow-sm'
                    : 'text-brand-dark/70 dark:text-earth-300 hover:text-brand-dark dark:hover:text-brand-cream'
                }`}
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                {t('auth.magicLink')}
              </button>
            </div>

            {/* Email Login */}
            {loginMethod === 'email' && (
              <div className="space-y-5" role="tabpanel" aria-labelledby="email-tab">
                <div>
                  <label htmlFor="email" className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2">
                    {t('auth.emailAddress')} <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    aria-required="true"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'login-error' : undefined}
                    autoFocus
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 text-base border-2 border-brand-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream"
                    placeholder={t('auth.emailPlaceholder')}
                    maxLength={254}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2">
                    {t('auth.password')} <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      aria-required="true"
                      aria-invalid={!!error}
                      aria-describedby={error ? 'login-error' : undefined}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-4 py-3 pr-12 text-base border-2 border-brand-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream"
                      placeholder={t('auth.enterPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent touch-manipulation"
                      aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Magic Link */}
            {loginMethod === 'magic' && (
              <div className="space-y-3" role="tabpanel" aria-labelledby="magic-tab">
                <label htmlFor="magic-email" className="block text-base font-medium text-brand-dark dark:text-brand-cream">
                  {t('auth.emailAddress')} <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>
                </label>
                <input
                  id="magic-email"
                  type="email"
                  autoComplete="email"
                  required
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  autoFocus
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 text-base border-2 border-brand-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream"
                  placeholder={t('auth.emailPlaceholder')}
                  maxLength={254}
                />
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {t('auth.magicLinkDescription')}
                </p>
                {magicLinkSent && (
                  <p className="text-sm text-green-700 dark:text-green-400" role="status" aria-live="polite">
                    {t('auth.magicLinkSent')}
                  </p>
                )}
              </div>
            )}

            {/* Library Card Login */}
            {loginMethod === 'card' && (
              <div className="space-y-5" role="tabpanel" aria-labelledby="card-tab">
                <div>
                  <label htmlFor="card" className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2">
                    {t('auth.libraryCardNumber')} <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>
                  </label>
                  <input
                    id="card"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'login-error' : 'card-hint'}
                    autoFocus
                    value={formData.card}
                    onChange={(e) => setFormData({ ...formData, card: e.target.value })}
                    className="w-full px-4 py-3 text-base border-2 border-brand-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream font-mono tracking-wider"
                    placeholder={t('auth.libraryCardPlaceholder')}
                  />
                  <p id="card-hint" className="mt-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    {t('auth.libraryCardHint')}
                  </p>
                </div>

                <div>
                  <label htmlFor="pin" className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2">
                    {t('auth.pin')} <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="pin"
                      type={showPassword ? 'text' : 'password'}
                      required
                      aria-required="true"
                      aria-invalid={!!error}
                      aria-describedby={error ? 'login-error' : undefined}
                      value={formData.pin}
                      onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                      className="w-full px-4 py-3 pr-12 text-base border-2 border-brand-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream"
                      placeholder={t('auth.enterPin')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent touch-manipulation"
                      aria-label={showPassword ? t('auth.hidePin') : t('auth.showPin')}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div
                id="login-error"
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
              className="w-full py-4 px-6 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-border text-white disabled:text-brand-dark/60 dark:text-brand-cream/60 font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-brand-border"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  {loginMethod === 'magic' ? t('auth.sendingLink') : t('auth.signingIn')}
                </>
              ) : (
                loginMethod === 'magic' ? t('auth.sendMagicLink') : t('auth.loginButton')
              )}
            </button>

            {/* Links */}
            <div className="space-y-3 text-center pt-4 border-t border-brand-border dark:border-earth-700">
              <p className="text-brand-dark/70 dark:text-earth-300">
                {t('auth.dontHaveAccount')}{' '}
                <a href="/register" className="text-brand-accent dark:text-brand-accent-light font-medium hover:underline">
                  {t('auth.createAccountNow')}
                </a>
              </p>
              <a href="/forgot-password" className="block text-sm text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream hover:underline focus:underline focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-earth-800 rounded">
                {t('auth.forgotPassword')}
              </a>
            </div>
          </form>
        </div>

        {/* Security trust line */}
        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-brand-dark/50 dark:text-brand-cream/50">
          <Shield className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <p>
            {t('accountSecurity.loginTrustLine')}{' '}
            <a href="/privacy" className="text-brand-accent dark:text-brand-accent-light hover:underline focus:underline focus:outline-none focus:ring-2 focus:ring-brand-accent rounded">
              {t('accountSecurity.learnMore')}
            </a>
          </p>
        </div>

        {/* Footer */}
        <p className="text-center mt-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
          {t('auth.needHelp')} <a href="/contact" className="hover:underline focus:underline text-brand-accent dark:text-brand-accent-light focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark rounded">{t('auth.contactUs')}</a>
        </p>

        {/* Indie Ebook Showcase */}
        <IndieShowcase />
      </div>
    </div>
  )
}

function IndieShowcase(): React.ReactElement | null {
  const { data } = useQuery({
    queryKey: ['login-indie-showcase'],
    queryFn: () => browseIndieCatalog({ per_page: 6 }),
    staleTime: 300_000,
  })

  if (!data?.items?.length) return null

  return (
    <div className="mt-10 pt-8 border-t border-brand-border/50 dark:border-earth-700/50">
      <div className="text-center mb-5">
        <div className="flex items-center justify-center gap-2 mb-2">
          <BookOpen className="w-5 h-5 text-brand-accent" aria-hidden="true" />
          <h2 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream">
            Indie Author Collection
          </h2>
        </div>
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
          Borrow local stories for free. Every checkout supports the author.
        </p>
      </div>

      <div className="grid grid-cols-6 gap-2 mb-4">
        {data.items.slice(0, 6).map((ebook) => (
          <div key={ebook.id} className="group relative">
            {ebook.cover_url ? (
              <img
                src={ebook.cover_url}
                alt={ebook.title}
                className="w-full aspect-[2/3] rounded-lg object-cover shadow-sm group-hover:shadow-md transition-shadow"
              />
            ) : (
              <div className="w-full aspect-[2/3] rounded-lg bg-brand-cream dark:bg-earth-800 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-brand-dark/20" />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 px-4 py-3 bg-earth-50 dark:bg-earth-800/50 rounded-xl">
        <Fingerprint className="w-4 h-4 text-brand-accent flex-shrink-0" aria-hidden="true" />
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">
          Protected by <strong className="font-semibold text-brand-dark/80 dark:text-brand-cream/80">Social DRM</strong> — invisible forensic watermarks trace every download to protect authors while keeping your reading experience friction-free.
        </p>
      </div>

      <div className="text-center mt-3">
        <Link
          to="/indie"
          className="text-sm text-brand-accent hover:underline font-medium"
        >
          Browse the collection →
        </Link>
      </div>
    </div>
  )
}
