import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../services/api'
import { validateEmail } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'

export default function ForgotPasswordPage(): React.ReactElement {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate email before submission
    const emailValidation = validateEmail(email)
    if (!emailValidation.isValid && emailValidation.error) {
      setError(emailValidation.error)
      return
    }

    setIsSubmitting(true)

    try {
      await forgotPassword(email)
      setIsSubmitted(true)
    } catch (err) {
      const authError = normalizeAuthError(err)
      setError(authError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-lsc-cream dark:bg-lsc-dark px-4">
        <div className="max-w-md w-full bg-white dark:bg-earth-800 rounded-2xl shadow-lg p-8 text-center" role="status" aria-live="polite">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">Check Your Email</h2>
          <p className="text-lsc-dark/70 dark:text-lsc-border mb-6">
            If an account exists with that email, we've sent password reset instructions.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors font-medium"
          >
            Return to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-lsc-cream dark:bg-lsc-dark px-4">
      <div className="max-w-md w-full bg-white dark:bg-earth-800 rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2 text-center">
          Forgot Password?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-border mb-6 text-center">
          Enter your email and we'll send you a reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              id="forgot-password-error"
              className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-500 rounded-lg text-red-800 dark:text-red-200 text-sm"
              role="alert"
              aria-live="polite"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Email Address <span className="text-red-600" aria-label="required">*</span>
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              placeholder="your@email.com"
              required
              aria-required="true"
              aria-invalid={!!error}
              aria-describedby={error ? 'forgot-password-error' : undefined}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2 px-4 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-border text-white font-medium rounded-lg transition-colors"
          >
            {isSubmitting ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-6 text-center text-lsc-dark/70 dark:text-lsc-border">
          Remember your password?{' '}
          <Link to="/login" className="text-lsc-orange hover:text-lsc-orange/90 dark:text-lsc-orange-light font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
