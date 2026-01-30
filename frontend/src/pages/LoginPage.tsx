import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, CreditCard, Mail } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { validateEmailLogin, validateCardLogin } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'

export default function LoginPage(): React.ReactElement {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [loginMethod, setLoginMethod] = useState<'email' | 'card'>('email')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    card: '',
    pin: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate form before submission
    let validationResult
    if (loginMethod === 'email') {
      validationResult = validateEmailLogin(formData.email, formData.password)
    } else {
      validationResult = validateCardLogin(formData.card, formData.pin)
    }

    if (!validationResult.isValid) {
      setError(Object.values(validationResult.errors)[0] || "We need a bit more information to sign you in")
      return
    }

    setIsLoading(true)

    try {
      if (loginMethod === 'email') {
        await login(formData.email, formData.password)
      } else {
        await login(formData.card, formData.pin)
      }
      navigate('/account')
    } catch (err) {
      const authError = normalizeAuthError(err)
      setError(authError.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            Welcome Back
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-lsc-border">
            Sign in to your Little Schitt Creek Library account
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Login Method Tabs */}
            <div className="flex gap-2 p-1 bg-lsc-cream dark:bg-lsc-dark rounded-lg" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={loginMethod === 'email'}
                onClick={() => setLoginMethod('email')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md font-medium transition-all ${
                  loginMethod === 'email'
                    ? 'bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream shadow-sm'
                    : 'text-lsc-dark/70 dark:text-lsc-border hover:text-lsc-dark dark:hover:text-lsc-cream'
                }`}
              >
                <Mail className="w-4 h-4" />
                Email
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginMethod === 'card'}
                onClick={() => setLoginMethod('card')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md font-medium transition-all ${
                  loginMethod === 'card'
                    ? 'bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream shadow-sm'
                    : 'text-lsc-dark/70 dark:text-lsc-border hover:text-lsc-dark dark:hover:text-lsc-cream'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Library Card
              </button>
            </div>

            {/* Email Login */}
            {loginMethod === 'email' && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Email Address <span className="text-red-600" aria-label="required">*</span>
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
                    className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                    placeholder="your.email@example.com"
                    maxLength={254}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Password <span className="text-red-600" aria-label="required">*</span>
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
                      className="w-full px-4 py-3 pr-12 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-dark/40 dark:hover:text-lsc-dark/50 dark:text-lsc-cream/50"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Library Card Login */}
            {loginMethod === 'card' && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="card" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Library Card Number <span className="text-red-600" aria-label="required">*</span>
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
                    className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream font-mono tracking-wider"
                    placeholder="LSC123456"
                  />
                  <p id="card-hint" className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
                    Your library card number starts with LSC
                  </p>
                </div>

                <div>
                  <label htmlFor="pin" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    PIN <span className="text-red-600" aria-label="required">*</span>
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
                      className="w-full px-4 py-3 pr-12 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                      placeholder="Enter your PIN"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-dark/40 dark:hover:text-lsc-dark/50 dark:text-lsc-cream/50"
                      aria-label={showPassword ? 'Hide PIN' : 'Show PIN'}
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
              className="w-full py-4 px-6 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-border text-white font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  Signing you in...
                </>
              ) : (
                'Sign In'
              )}
            </button>

            {/* Links */}
            <div className="space-y-3 text-center pt-4 border-t border-lsc-border dark:border-earth-700">
              <p className="text-lsc-dark/70 dark:text-lsc-border">
                Don't have an account?{' '}
                <a href="/register" className="text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline">
                  Create one now
                </a>
              </p>
              <a href="/forgot-password" className="block text-sm text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-dark/40 dark:hover:text-lsc-dark/50 hover:underline">
                Forgot your password?
              </a>
            </div>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center mt-6 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
          Need help? <a href="/contact" className="hover:underline text-lsc-orange dark:text-lsc-orange-light">Contact us</a>
        </p>
      </div>
    </div>
  )
}
