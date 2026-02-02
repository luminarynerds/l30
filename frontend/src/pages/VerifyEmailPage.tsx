import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verifyEmail, resendVerification } from '../services/api'

export default function VerifyEmailPage(): React.ReactElement {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [isVerifying, setIsVerifying] = useState(true)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState('')
  const [resendEmail, setResendEmail] = useState('')
  const [isResending, setIsResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [resendError, setResendError] = useState('')

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resendEmail || isResending) return

    setIsResending(true)
    setResendError('')
    setResendSuccess(false)

    try {
      await resendVerification(resendEmail)
      setResendSuccess(true)
    } catch {
      // API always returns success for security, but handle network errors
      setResendError('Unable to send email. Please try again.')
    } finally {
      setIsResending(false)
    }
  }

  useEffect(() => {
    const doVerify = async () => {
      if (!token) {
        setError("This verification link isn't working")
        setIsVerifying(false)
        return
      }

      try {
        await verifyEmail(token)
        setIsSuccess(true)
      } catch (_err) {
        setError(_err instanceof Error ? _err.message : 'Verification failed')
      } finally {
        setIsVerifying(false)
      }
    }

    doVerify()
  }, [token])

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
        <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 border-4 border-lsc-200 border-t-amber-600 rounded-full motion-safe:animate-spin mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Verifying...</h2>
          <p className="text-stone-600 dark:text-stone-400">
            Please wait while we verify your email address.
          </p>
        </div>
      </div>
    )
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
        <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Email Verified!</h2>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Your email has been successfully verified. You can now access all features.
          </p>
          <Link
            to="/account"
            className="inline-block px-6 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors"
          >
            Go to My Account
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
      <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Verification Failed</h2>
        <p className="text-stone-600 dark:text-stone-400 mb-4">
          {error || "The verification link may have expired or isn't working."}
        </p>

        {/* Resend verification section */}
        <div className="bg-stone-100 dark:bg-stone-700 rounded-xl p-4 mb-6">
          <p className="text-sm text-stone-600 dark:text-stone-300 mb-3">
            Need a new verification link? Enter your email below.
          </p>
          {resendSuccess ? (
            <div className="text-green-600 dark:text-green-400 text-sm">
              <p className="font-medium">Verification email sent!</p>
              <p className="text-xs mt-1 text-stone-500 dark:text-stone-400">
                Check your inbox (and spam folder) for the new link.
              </p>
            </div>
          ) : (
            <form onSubmit={handleResend} className="space-y-3">
              <input
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-2 text-sm border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                required
              />
              {resendError && (
                <p className="text-red-600 dark:text-red-400 text-xs">{resendError}</p>
              )}
              <button
                type="submit"
                disabled={isResending || !resendEmail}
                className="w-full px-4 py-2 text-sm bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-stone-400 text-white rounded-lg transition-colors"
              >
                {isResending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </form>
          )}
        </div>

        <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">
          Tip: Check your spam or junk folder if you don't see the email.
        </p>

        <Link
          to="/login"
          className="inline-block px-6 py-2 bg-stone-200 hover:bg-stone-300 dark:bg-stone-700 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-100 rounded-2xl transition-colors"
        >
          Return to Login
        </Link>
      </div>
    </div>
  )
}
